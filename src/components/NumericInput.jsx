import { formatThousands } from '../lib/haptics'

export default function NumericInput({
  value,
  onChange,
  prefix,
  suffix,
  useThousands = true,
  required = false,
  max,
  min,
  className = 'input',
  style,
}) {
  const rawDigits = String(value ?? '').replace(/\D/g, '')
  const displayValue = useThousands ? formatThousands(rawDigits) : rawDigits

  const handleChange = (e) => {
    let digits = e.target.value.replace(/\D/g, '')
    if (digits.length > 1) {
      digits = digits.replace(/^0+/, '') || '0'
    }
    if (max !== undefined && digits !== '' && Number(digits) > max) {
      digits = String(max)
    }
    if (min !== undefined && digits !== '' && Number(digits) < min) {
      digits = String(min)
    }
    onChange(digits)
  }

  if (!prefix && !suffix) {
    return (
      <input
        className={className}
        style={style}
        type="text"
        inputMode="numeric"
        pattern="[0-9.]*"
        value={displayValue}
        onChange={handleChange}
        required={required}
      />
    )
  }

  return (
    <div className="num-input-wrap" style={style}>
      {prefix && <span className="num-affix prefix">{prefix}</span>}
      <input
        className={`${className} ${prefix ? 'has-prefix' : ''} ${suffix ? 'has-suffix' : ''}`}
        type="text"
        inputMode="numeric"
        pattern="[0-9.]*"
        value={displayValue}
        onChange={handleChange}
        required={required}
      />
      {suffix && <span className="num-affix suffix">{suffix}</span>}
    </div>
  )
}
