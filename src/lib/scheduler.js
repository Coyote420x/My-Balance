import { DEFAULT_WORK_SCHEDULE } from './defaults'
import { getCountryHolidaysMap } from './holidays'

export function toLocalDateKey(dateInput) {
  const d = new Date(dateInput)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getHolidayName(dateInput, schedule = DEFAULT_WORK_SCHEDULE) {
  const cfg = { ...DEFAULT_WORK_SCHEDULE, ...(schedule || {}) }
  const d = new Date(dateInput)
  const key = toLocalDateKey(d)
  const manual = Array.isArray(cfg.holidays) ? cfg.holidays : []
  if (manual.includes(key)) return 'Festivo personalizado'
  if (cfg.holidayCountry && cfg.holidayCountry !== 'NONE') {
    const map = getCountryHolidaysMap(cfg.holidayCountry, d.getFullYear())
    if (map[key]) return map[key]
  }
  return null
}

export function getDayScheduleType(dateInput, schedule = DEFAULT_WORK_SCHEDULE) {
  const cfg = { ...DEFAULT_WORK_SCHEDULE, ...(schedule || {}) }
  const workDays = Array.isArray(cfg.workDays) && cfg.workDays.length > 0 ? cfg.workDays : [1, 2, 3, 4, 5, 6]
  if (getHolidayName(dateInput, cfg)) return 'holiday'
  const dow = new Date(dateInput).getDay()
  if (!workDays.includes(dow)) return 'off'
  return 'work'
}

function getDayWorkWindow(dateInput, cfg) {
  const type = getDayScheduleType(dateInput, cfg)
  if (type === 'off') return null
  if (type === 'holiday') {
    if (!cfg.holidayWorks) return null
    const hs = Number(cfg.holidayStartHour ?? 9)
    const he = Math.max(hs + 1, Number(cfg.holidayEndHour ?? 13))
    return {
      startHour: hs,
      endHour: he,
      breakStartHour: 0,
      breakEndHour: 0,
    }
  }
  return {
    startHour: Number(cfg.startHour ?? 7),
    endHour: Number(cfg.endHour ?? 24),
    breakStartHour: Number(cfg.breakStartHour ?? 12),
    breakEndHour: Number(cfg.breakEndHour ?? 14),
  }
}

export function snapToWorkTime(dateInput, schedule = DEFAULT_WORK_SCHEDULE) {
  const cfg = { ...DEFAULT_WORK_SCHEDULE, ...(schedule || {}) }
  const d = new Date(dateInput)
  d.setSeconds(0, 0)

  for (let guard = 0; guard < 60; guard++) {
    const win = getDayWorkWindow(d, cfg)
    if (!win) {
      d.setDate(d.getDate() + 1)
      d.setHours(0, 0, 0, 0)
      continue
    }
    const startMins = win.startHour * 60
    const bStartMins = win.breakStartHour * 60
    const bEndMins = win.breakEndHour * 60
    const endMins = win.endHour * 60
    const minutes = d.getHours() * 60 + d.getMinutes()

    if (minutes < startMins) {
      d.setHours(Math.floor(startMins / 60), startMins % 60, 0, 0)
      return d
    }
    if (bEndMins > bStartMins && bStartMins > startMins && bEndMins < endMins && minutes >= bStartMins && minutes < bEndMins) {
      d.setHours(Math.floor(bEndMins / 60), bEndMins % 60, 0, 0)
      return d
    }
    if (minutes >= endMins) {
      d.setDate(d.getDate() + 1)
      d.setHours(0, 0, 0, 0)
      continue
    }
    return d
  }
  return d
}

export function addWorkHours(startInput, hoursNeeded, schedule = DEFAULT_WORK_SCHEDULE) {
  const cfg = { ...DEFAULT_WORK_SCHEDULE, ...(schedule || {}) }
  let current = snapToWorkTime(startInput, cfg)
  let remainingMinutes = Math.round(hoursNeeded * 60)
  let safety = 0

  while (remainingMinutes > 0 && safety < 10000) {
    safety += 1
    current = snapToWorkTime(current, cfg)
    const win = getDayWorkWindow(current, cfg)
    if (!win) {
      current.setDate(current.getDate() + 1)
      current.setHours(0, 0, 0, 0)
      continue
    }
    const startMins = win.startHour * 60
    const bStartMins = win.breakStartHour * 60
    const bEndMins = win.breakEndHour * 60
    const endMins = win.endHour * 60
    const hasBreak = bEndMins > bStartMins && bStartMins > startMins && bEndMins < endMins
    const minsNow = current.getHours() * 60 + current.getMinutes()

    let blockEndMins
    if (hasBreak && minsNow < bStartMins) {
      blockEndMins = bStartMins
    } else {
      blockEndMins = endMins
    }

    const availableInBlock = Math.max(1, blockEndMins - minsNow)
    if (remainingMinutes <= availableInBlock) {
      current = new Date(current.getTime() + remainingMinutes * 60000)
      remainingMinutes = 0
    } else {
      remainingMinutes -= availableInBlock
      if (hasBreak && blockEndMins === bStartMins) {
        current.setHours(Math.floor(bEndMins / 60), bEndMins % 60, 0, 0)
      } else {
        current.setDate(current.getDate() + 1)
        current.setHours(0, 0, 0, 0)
      }
    }
  }

  return current
}

export function recalculateQueue(orders, productsMap, schedule = DEFAULT_WORK_SCHEDULE) {
  const active = orders
    .filter((o) => o.status !== 'entregado')
    .sort((a, b) => {
      if (Boolean(a.priority) !== Boolean(b.priority)) return a.priority ? -1 : 1
      return (a.queueIndex || 0) - (b.queueIndex || 0)
    })

  const delivered = orders.filter((o) => o.status === 'entregado')

  let cursor = snapToWorkTime(new Date(), schedule)
  const updatedActive = active.map((order, idx) => {
    let durationHours = 5
    let totalQty = Math.max(1, Number(order.quantity) || 1)
    if (Array.isArray(order.items) && order.items.length > 0) {
      totalQty = order.items.reduce((sum, it) => sum + Math.max(1, Number(it.quantity) || 1), 0)
      durationHours = order.items.reduce((sum, it) => {
        const prod = productsMap[it.productId]
        const uHrs = Number(prod?.durationHours ?? it.unitHours ?? 5)
        const q = Math.max(1, Number(it.quantity) || 1)
        return sum + uHrs * q
      }, 0)
    } else {
      const product = productsMap[order.productId]
      const unitHours = order.customDurationHours || product?.durationHours || 5
      durationHours = unitHours * totalQty
    }

    let startAt
    if (order.manualStartAt) {
      const manual = snapToWorkTime(new Date(order.manualStartAt), schedule)
      startAt = idx === 0 ? manual : new Date(Math.max(manual.getTime(), cursor.getTime()))
    } else {
      startAt = idx === 0 ? snapToWorkTime(new Date(order.startAt || cursor), schedule) : new Date(cursor)
      if (idx > 0 && startAt < cursor) startAt = new Date(cursor)
    }

    const endAt = addWorkHours(startAt, durationHours, schedule)
    cursor = endAt

    return {
      ...order,
      quantity: totalQty,
      totalDurationHours: durationHours,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
    }
  })

  return [...updatedActive, ...delivered]
}

export function formatHourLabel(hour24, military = true) {
  const totalMins = Math.round(Number(hour24) * 60)
  const h = Math.floor(totalMins / 60)
  const m = totalMins % 60
  const mm = String(m).padStart(2, '0')
  if (h === 0 || h === 24) return military ? `00:${mm}` : `0:${mm} a. m.`
  if (military) {
    return `${String(h).padStart(2, '0')}:${mm}`
  }
  if (h === 12) return `12:${mm} p. m.`
  if (h < 12) return `${h}:${mm} a. m.`
  return `${h - 12}:${mm} p. m.`
}

export function formatDateTime(isoString, military = true) {
  if (!isoString) return ''
  const d = new Date(isoString)
  return d.toLocaleString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: military ? 'h23' : 'h11',
  })
}
