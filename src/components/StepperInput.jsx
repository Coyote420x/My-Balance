import { useEffect, useRef } from 'react'
import { vibrateSoft } from '../lib/haptics'
import NumericInput from './NumericInput'

export default function StepperInput({
  value,
  onChange,
  min = 0,
  max = 999999,
  step = 1,
  prefix = '',
  suffix = '',
  useThousands = false,
}) {
  const holdTimeoutRef = useRef(null)
  const holdIntervalRef = useRef(null)
  const latestValRef = useRef(value)

  useEffect(() => {
    latestValRef.current = value
  }, [value])

  const stopHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current)
      holdTimeoutRef.current = null
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current)
      holdIntervalRef.current = null
    }
  }

  useEffect(() => () => stopHold(), [])

  const applyDelta = (delta) => {
    const curr = Number(latestValRef.current) || 0
    const next = Math.min(max, Math.max(min, curr + delta))
    latestValRef.current = String(next)
    onChange(String(next))
  }

  const startHold = (delta) => (e) => {
    e.preventDefault()
    vibrateSoft(6)
    applyDelta(delta)
    stopHold()
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        applyDelta(delta)
      }, 75)
    }, 340)
  }

  return (
    <div className="stepper-wrap">
      <button
        type="button"
        className="stepper-btn"
        aria-label="Restar"
        onPointerDown={startHold(-step)}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
      >
        −
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <NumericInput
          value={value}
          onChange={onChange}
          prefix={prefix}
          suffix={suffix}
          useThousands={useThousands}
        />
      </div>
      <button
        type="button"
        className="stepper-btn"
        aria-label="Sumar"
        onPointerDown={startHold(step)}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
      >
        +
      </button>
    </div>
  )
}
