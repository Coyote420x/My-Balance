import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { memo, useMemo, useRef, useState } from 'react'
import { DEFAULT_WORK_SCHEDULE } from '../lib/defaults'
import { vibrateSoft } from '../lib/haptics'
import { HOLIDAY_COUNTRIES } from '../lib/holidays'
import { getDayScheduleType, getHolidayName } from '../lib/scheduler'
import ProLockedWrap from './ProLockedWrap'

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const ORDER_COLORS = ['#10b981', '#5b5ce6', '#f59e0b', '#0ea5e9', '#ec4899', '#8b5cf6']

function toDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function isoToDateKey(iso) {
  const d = new Date(iso)
  return toDateKey(d.getFullYear(), d.getMonth(), d.getDate())
}

function CalendarNotes({
  notesMap = {},
  activeOrders = [],
  workSchedule = DEFAULT_WORK_SCHEDULE,
  onChangeCountry,
  onAddNote,
  onDeleteNote,
  isPro = true,
  onRequirePro,
}) {
  const [showCountryPicker, setShowCountryPicker] = useState(false)
  const gridRef = useRef(null)
  const slideDirRef = useRef(1)
  const currentCountryCode = workSchedule?.holidayCountry || 'CO'
  const currentCountryName =
    HOLIDAY_COUNTRIES.find((c) => c.code === currentCountryCode)?.name || 'Sin país'
  const today = useMemo(() => new Date(), [])
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedKey, setSelectedKey] = useState(() =>
    toDateKey(today.getFullYear(), today.getMonth(), today.getDate())
  )
  const [noteText, setNoteText] = useState('')

  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate())

  // Mapear cada pedido activo a sus días correspondientes con su color del Gantt
  const coloredOrders = useMemo(
    () =>
      activeOrders.map((o, idx) => ({
        ...o,
        color: ORDER_COLORS[idx % ORDER_COLORS.length],
        startKey: isoToDateKey(o.startAt),
        endKey: isoToDateKey(o.endAt),
      })),
    [activeOrders]
  )

  const getOrdersForDay = (dayKey) => {
    const [y, m, d] = dayKey.split('-').map(Number)
    const dayType = getDayScheduleType(new Date(y, m - 1, d), workSchedule)
    if (dayType === 'off') return []
    if (dayType === 'holiday' && !workSchedule?.holidayWorks) return []
    return coloredOrders.filter((o) => dayKey >= o.startKey && dayKey <= o.endKey)
  }

  const daysGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1)
    const startOffset = (firstDay.getDay() + 6) % 7
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate()
    const cells = []
    for (let i = 0; i < startOffset; i++) cells.push(null)
    for (let d = 1; d <= totalDays; d++) cells.push(d)
    return cells
  }, [viewYear, viewMonth])

  const selectedNotes = notesMap[selectedKey] || []
  const selectedDayOrders = getOrdersForDay(selectedKey)
  const selectedHolidayName = useMemo(() => {
    const [y, m, d] = selectedKey.split('-').map(Number)
    return getHolidayName(new Date(y, m - 1, d), workSchedule)
  }, [selectedKey, workSchedule])

  const changeMonth = (delta) => {
    vibrateSoft(8)
    slideDirRef.current = delta >= 0 ? 1 : -1
    let m = viewMonth + delta
    let y = viewYear
    if (m < 0) {
      m = 11
      y -= 1
    } else if (m > 11) {
      m = 0
      y += 1
    }
    setViewMonth(m)
    setViewYear(y)
  }

  useGSAP(
    () => {
      if (!gridRef.current) return
      gsap.fromTo(
        gridRef.current,
        { x: slideDirRef.current * 22, opacity: 0.25 },
        { x: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }
      )
    },
    { dependencies: [viewMonth, viewYear] }
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!isPro) {
      onRequirePro?.('Las anotaciones diarias')
      return
    }
    if (!noteText.trim()) return
    vibrateSoft(10)
    onAddNote(selectedKey, noteText.trim())
    setNoteText('')
  }

  return (
    <div className="card" data-tour="card-calendario">
      <div className="row-between" style={{ marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h3 className="card-title">Calendario y Anotaciones</h3>
          <div className="card-sub">Festivos de {currentCountryName}, pedidos y notas</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onChangeCountry && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowCountryPicker((s) => !s)}
              title="Seleccionar país para festivos"
            >
              {currentCountryCode === 'NONE' ? 'País' : currentCountryName}
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)}>
            ‹
          </button>
          <strong style={{ fontSize: 13, minWidth: 104, textAlign: 'center' }}>
            {MONTH_NAMES[viewMonth]} {viewYear}
          </strong>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(1)}>
            ›
          </button>
        </div>
      </div>

      {showCountryPicker && onChangeCountry && (
        <div className="chip-box" style={{ marginBottom: 10, marginTop: 0 }}>
          {HOLIDAY_COUNTRIES.map((c) => (
            <button
              key={c.code}
              type="button"
              className={`chip-option ${currentCountryCode === c.code ? 'active' : ''}`}
              style={{ padding: '5px 10px', fontSize: 11 }}
              onClick={() => {
                onChangeCountry(c.code)
                setShowCountryPicker(false)
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      <div className="cal-weekdays">
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-weekday">{w}</div>
        ))}
      </div>

      <div className="cal-grid" ref={gridRef}>
        {daysGrid.map((day, idx) => {
          if (!day) return <div key={`empty_${idx}`} />
          const key = toDateKey(viewYear, viewMonth, day)
          const hasNotes = (notesMap[key] || []).length > 0
          const dayOrders = getOrdersForDay(key)
          const shownColors = dayOrders.slice(0, 4).map((o) => o.color)
          const hasMore = dayOrders.length > 4
          const isSelected = selectedKey === key
          const isToday = todayKey === key
          const dayType = getDayScheduleType(new Date(viewYear, viewMonth, day), workSchedule)

          return (
            <button
              key={key}
              type="button"
              className={`cal-day cal-type-${dayType} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${shownColors.length > 0 ? 'has-orders' : ''}`}
              onClick={() => {
                vibrateSoft(6)
                setSelectedKey(key)
              }}
            >
              <span
                className="cal-day-plate"
                aria-hidden="true"
                style={shownColors.length > 0 ? { background: shownColors[0] } : undefined}
              />
              <span className="cal-day-glass" aria-hidden="true">
                {shownColors.length > 0 && (
                  <div className={`cal-split-bg split-${shownColors.length}`}>
                    {shownColors.map((col, i) => (
                      <span key={i} style={{ background: col }} />
                    ))}
                  </div>
                )}
              </span>
              {hasMore && <span className="cal-plus-badge">+</span>}
              {isToday && <span className="cal-today-tag">Hoy</span>}
              <span className="cal-day-num">{day}</span>
              {hasNotes && <span className="cal-dot" />}
            </button>
          )
        })}
      </div>

      <div className="cal-legend">
        <span className="cal-legend-item">
          <span className="cal-legend-swatch work" />
          Laboral
        </span>
        <span className="cal-legend-item">
          <span className="cal-legend-swatch off" />
          Día libre
        </span>
        <span className="cal-legend-item">
          <span className="cal-legend-swatch holiday" />
          Festivo
        </span>
      </div>

      <div className="receipt-divider" />

      {selectedHolidayName && (
        <div
          className="badge badge-warning"
          style={{ marginBottom: 10, padding: '6px 10px', fontSize: 12, display: 'inline-block' }}
        >
          Festivo: {selectedHolidayName}
        </div>
      )}

      {selectedDayOrders.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
            Pedidos programados el {selectedKey} ({selectedDayOrders.length})
          </div>
          {selectedDayOrders.map((o) => (
            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', fontSize: 12 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: o.color, flexShrink: 0 }} />
              <strong>{o.clientName}</strong>
              <span className="muted">— {o.productName}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
        Anotaciones del {selectedKey}
      </div>

      {selectedNotes.length === 0 ? (
        <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
          No hay anotaciones para este día.
        </div>
      ) : (
        <div style={{ marginBottom: 10 }}>
          {selectedNotes.map((n) => (
            <div key={n.id} className="row-between" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <span>{n.text}</span>
              <button
                type="button"
                className="btn-minus"
                onClick={() => {
                  vibrateSoft(8)
                  onDeleteNote(selectedKey, n.id)
                }}
              >
                −
              </button>
            </div>
          ))}
        </div>
      )}

      <ProLockedWrap
        locked={!isPro}
        onLockedClick={() => onRequirePro?.('Las anotaciones diarias')}
        style={{ borderRadius: 10 }}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 6 }}>
          <input
            className="input"
            style={{ marginTop: 0 }}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }}>
            Agregar
          </button>
        </form>
      </ProLockedWrap>
    </div>
  )
}

export default memo(CalendarNotes)
