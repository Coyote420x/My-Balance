import StepperInput from './StepperInput'

const MINUTE_OPTIONS = [
  { mins: 0, label: '00m' },
  { mins: 15, label: '15m' },
  { mins: 30, label: '30m' },
  { mins: 45, label: '45m' },
]

export function formatDurationHours(decimalHours) {
  const totalMins = Math.round((Number(decimalHours) || 0) * 60)
  const h = Math.floor(totalMins / 60)
  const m = totalMins % 60
  if (m === 0) return `${h}h`
  if (h === 0) return `${m}m`
  return `${h}h ${m}m`
}

export default function DurationPicker({ value, onChange }) {
  const num = Math.max(0, Number(value) || 0)
  const wholeHours = Math.floor(num)
  const rawMins = Math.round((num - wholeHours) * 60)
  const snappedMins = MINUTE_OPTIONS.reduce((best, opt) =>
    Math.abs(opt.mins - rawMins) < Math.abs(best - rawMins) ? opt.mins : best,
    0
  )

  const update = (nextHours, nextMins) => {
    const h = Math.max(0, Math.floor(Number(nextHours) || 0))
    const total = h + nextMins / 60
    onChange(String(total))
  }

  return (
    <div style={{ marginTop: 4 }}>
      <StepperInput
        value={String(wholeHours)}
        onChange={(v) => update(v, snappedMins)}
        min={0}
        max={500}
        suffix="h"
      />
      <div className="chip-box" style={{ marginTop: 6, padding: 6 }}>
        {MINUTE_OPTIONS.map((opt) => (
          <button
            key={opt.mins}
            type="button"
            className={`chip-option ${snappedMins === opt.mins ? 'active' : ''}`}
            style={{ padding: '5px 10px', fontSize: 11, flex: 1 }}
            onClick={() => update(wholeHours, opt.mins)}
          >
            +{opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}
