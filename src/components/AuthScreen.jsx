import { useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

function calculateAge(year, monthIndex, day) {
  const today = new Date()
  let age = today.getFullYear() - year
  const mDiff = today.getMonth() - monthIndex
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
    age -= 1
  }
  return age
}

export default function AuthScreen() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')

  const today = useMemo(() => new Date(), [])
  const maxBirthYear = today.getFullYear() - 15
  const years = useMemo(() => {
    const arr = []
    for (let y = maxBirthYear; y >= 1940; y--) arr.push(y)
    return arr
  }, [maxBirthYear])
  const days = useMemo(() => Array.from({ length: 31 }, (_, i) => i + 1), [])

  const [birthDay, setBirthDay] = useState(1)
  const [birthMonth, setBirthMonth] = useState(0)
  const [birthYear, setBirthYear] = useState(maxBirthYear - 3)

  const handleGoogleLogin = async () => {
    setError('')
    setLoading(true)
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (err) setError(err.message)
    setLoading(false)
  }

  const handleEmailLogin = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (err) {
      if (err.message?.toLowerCase().includes('email not confirmed')) {
        setError('Falta confirmar tu correo (revisa tu bandeja o Spam) o desactiva "Confirm email" en Supabase.')
      } else {
        setError('Correo o contraseña incorrectos (si acabas de registrarte, revisa si debes confirmar tu correo).')
      }
    }
    setLoading(false)
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    const age = calculateAge(Number(birthYear), Number(birthMonth), Number(birthDay))
    if (age < 15) {
      setError('Debes tener mínimo 15 años cumplidos para crear una cuenta.')
      return
    }

    setLoading(true)
    const birthDate = `${birthYear}-${String(Number(birthMonth) + 1).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          company_name: companyName.trim() || 'Mi Negocio',
          phone_number: phoneNumber.trim(),
          birth_date: birthDate,
        },
      },
    })

    if (err) {
      setError(err.message)
    } else if (!data.session) {
      setInfo('Cuenta creada. Revisa tu correo para confirmar y luego inicia sesión.')
      setMode('login')
    }
    setLoading(false)
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-header">
          <img src="/logo.png" alt="My Balance" className="auth-logo" />
          <h1 className="auth-title">My Balance</h1>
          <div className="muted" style={{ fontSize: 13 }}>Finanzas y Negocios</div>
        </div>

        <div className="auth-tabs">
          <button
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setError(''); setInfo('') }}
          >
            Iniciar sesión
          </button>
          <button
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => { setMode('register'); setError(''); setInfo('') }}
          >
            Crear cuenta
          </button>
        </div>

        {error && <div className="badge badge-danger" style={{ width: '100%', padding: '8px 12px', marginBottom: 10, borderRadius: 10 }}>{error}</div>}
        {info && <div className="badge badge-success" style={{ width: '100%', padding: '8px 12px', marginBottom: 10, borderRadius: 10 }}>{info}</div>}

        {mode === 'login' && (
          <form onSubmit={handleEmailLogin}>
            <label className="label">Correo electrónico</label>
            <input className="input" type="email" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} required />

            <label className="label">Contraseña</label>
            <input className="input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />

            <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={loading} type="submit">
              {loading ? 'Entrando...' : 'Entrar a My Balance'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister}>
            <div className="grid-2">
              <div>
                <label className="label">Nombre</label>
                <input className="input" placeholder="Ej: Natally" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div>
                <label className="label">Apellido</label>
                <input className="input" placeholder="Ej: Pérez" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>

            <label className="label">Nombre de la empresa / negocio</label>
            <input className="input" placeholder="Ej: Perlado" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />

            <label className="label">Número de teléfono</label>
            <input className="input" type="tel" placeholder="Ej: +57 300 123 4567" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required />

            <label className="label">Fecha de nacimiento (mínimo 15 años)</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr 1fr', gap: 6 }}>
              <select className="select" value={birthDay} onChange={(e) => setBirthDay(Number(e.target.value))}>
                {days.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select className="select" value={birthMonth} onChange={(e) => setBirthMonth(Number(e.target.value))}>
                {MONTHS.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
              </select>
              <select className="select" value={birthYear} onChange={(e) => setBirthYear(Number(e.target.value))}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            <label className="label">Correo electrónico</label>
            <input className="input" type="email" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} required />

            <label className="label">Contraseña</label>
            <input className="input" type="password" minLength={6} placeholder="Mínimo 6 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} required />

            <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={loading} type="submit">
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>
        )}

        <div className="receipt-divider" />

        <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleGoogleLogin} disabled={loading}>
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24z" />
            <path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
          </svg>
          Continuar con Google / Gmail
        </button>
      </div>
    </div>
  )
}
