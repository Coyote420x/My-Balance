// Horario productivo: 07:00-12:00 (5h) y 14:00-24:00 (10h)
// No produce de 00:00 a 07:00 ni de 12:00 a 14:00

export function snapToWorkTime(dateInput) {
  const d = new Date(dateInput)
  d.setSeconds(0, 0)
  const minutes = d.getHours() * 60 + d.getMinutes()

  if (minutes < 7 * 60) {
    d.setHours(7, 0, 0, 0)
  } else if (minutes >= 12 * 60 && minutes < 14 * 60) {
    d.setHours(14, 0, 0, 0)
  }
  return d
}

export function addWorkHours(startInput, hoursNeeded) {
  let current = snapToWorkTime(startInput)
  let remainingMinutes = Math.round(hoursNeeded * 60)

  while (remainingMinutes > 0) {
    current = snapToWorkTime(current)
    const minsNow = current.getHours() * 60 + current.getMinutes()

    let blockEndMins
    if (minsNow < 12 * 60) {
      blockEndMins = 12 * 60
    } else {
      blockEndMins = 24 * 60
    }

    const availableInBlock = blockEndMins - minsNow
    if (remainingMinutes <= availableInBlock) {
      current = new Date(current.getTime() + remainingMinutes * 60000)
      remainingMinutes = 0
    } else {
      remainingMinutes -= availableInBlock
      if (blockEndMins === 12 * 60) {
        current.setHours(14, 0, 0, 0)
      } else {
        current.setDate(current.getDate() + 1)
        current.setHours(7, 0, 0, 0)
      }
    }
  }

  return current
}

export function recalculateQueue(orders, productsMap) {
  const active = orders
    .filter((o) => o.status !== 'entregado')
    .sort((a, b) => a.queueIndex - b.queueIndex)

  const delivered = orders.filter((o) => o.status === 'entregado')

  let cursor = snapToWorkTime(new Date())
  const updatedActive = active.map((order, idx) => {
    const product = productsMap[order.productId]
    const durationHours = order.customDurationHours || product?.durationHours || 5

    let startAt
    if (order.manualStartAt) {
      const manual = snapToWorkTime(new Date(order.manualStartAt))
      startAt = idx === 0 ? manual : new Date(Math.max(manual.getTime(), cursor.getTime()))
    } else {
      startAt = idx === 0 ? snapToWorkTime(new Date(order.startAt || cursor)) : new Date(cursor)
      if (idx > 0 && startAt < cursor) startAt = new Date(cursor)
    }

    const endAt = addWorkHours(startAt, durationHours)
    cursor = endAt

    return {
      ...order,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
    }
  })

  return [...updatedActive, ...delivered]
}

export function formatDateTime(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  return d.toLocaleString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}
