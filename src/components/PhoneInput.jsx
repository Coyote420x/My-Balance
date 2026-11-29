export const COUNTRIES = [
  { code: '+57', flag: '🇨🇴', name: 'Colombia', digits: 10, groups: [3, 3, 2, 2], placeholder: '000 000 00 00' },
  { code: '+1', flag: '🇺🇸', name: 'EE.UU. / Canadá', digits: 10, groups: [3, 3, 4], placeholder: '000 000 0000' },
  { code: '+52', flag: '🇲🇽', name: 'México', digits: 10, groups: [3, 3, 4], placeholder: '000 000 0000' },
  { code: '+34', flag: '🇪🇸', name: 'España', digits: 9, groups: [3, 2, 2, 2], placeholder: '000 00 00 00' },
  { code: '+54', flag: '🇦🇷', name: 'Argentina', digits: 10, groups: [3, 3, 4], placeholder: '000 000 0000' },
  { code: '+56', flag: '🇨🇱', name: 'Chile', digits: 9, groups: [1, 4, 4], placeholder: '0 0000 0000' },
  { code: '+51', flag: '🇵🇪', name: 'Perú', digits: 9, groups: [3, 3, 3], placeholder: '000 000 000' },
  { code: '+593', flag: '🇪🇨', name: 'Ecuador', digits: 9, groups: [2, 3, 4], placeholder: '00 000 0000' },
  { code: '+58', flag: '🇻🇪', name: 'Venezuela', digits: 10, groups: [3, 3, 4], placeholder: '000 000 0000' },
  { code: '+507', flag: '🇵🇦', name: 'Panamá', digits: 8, groups: [4, 4], placeholder: '0000 0000' },
]

export function formatPhoneByGroups(rawDigits, groups) {
  const digits = rawDigits.replace(/\D/g, '')
  const parts = []
  let idx = 0
  for (const size of groups) {
    if (idx >= digits.length) break
    parts.push(digits.slice(idx, idx + size))
    idx += size
  }
  return parts.join(' ')
}

export function validatePhone(countryCode, rawDigits) {
  const country = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0]
  const clean = rawDigits.replace(/\D/g, '')
  if (clean.length !== country.digits) {
    return {
      valid: false,
      error: `El número para ${country.flag} ${country.code} debe tener exactamente ${country.digits} dígitos.`,
    }
  }
  return {
    valid: true,
    fullPhone: `${country.code}${clean}`,
  }
}

export default function PhoneInput({ countryCode, onCountryChange, digits, onDigitsChange, required = true }) {
  const country = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0]
  const formatted = formatPhoneByGroups(digits, country.groups)

  const handleInput = (e) => {
    const onlyNums = e.target.value.replace(/\D/g, '').slice(0, country.digits)
    onDigitsChange(onlyNums)
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '112px 1fr', gap: 6 }}>
      <select
        className="select"
        value={countryCode}
        onChange={(e) => {
          onCountryChange(e.target.value)
          onDigitsChange('')
        }}
      >
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} {c.code}
          </option>
        ))}
      </select>
      <input
        className="input"
        type="tel"
        inputMode="numeric"
        placeholder={country.placeholder}
        value={formatted}
        onChange={handleInput}
        required={required}
      />
    </div>
  )
}
