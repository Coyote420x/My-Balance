import { useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { findEmailByIdentifier, isUsernameTaken, normalizeUsername } from '../lib/userLog'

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

function PasswordInput({ value, onChange, placeholder = '••••••••', minLength, required = true }) {
  const [show, setShow] = useState(false)
  return (
    <div className="pwd-wrap">
      <input
        className="input"
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        minLength={minLength}
        required={required}
      />
      <button
        type="button"
        className="pwd-eye"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Ocultar contraseña' : 'Ver contraseña'}
      >
        {show ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  )
}

function OtpBoxes({ value, onChange }) {
  const inputsRef = useRef([])
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '')

  const handleInput = (idx, raw) => {
    const num = raw.replace(/\D/g, '')
    if (!num) {
      const next = [...digits]
      next[idx] = ''
      onChange(next.join(''))
      return
    }
    if (num.length > 1) {
      const pasted = num.slice(0, 6)
      onChange(pasted)
      const focusIdx = Math.min(5, pasted.length - 1)
      inputsRef.current[focusIdx]?.focus()
      return
    }
    const next = [...digits]
    next[idx] = num
    onChange(next.join(''))
    if (idx < 5) inputsRef.current[idx + 1]?.focus()
  }

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus()
    }
  }

  return (
    <div className="otp-row">
      {digits.map((d, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el
          }}
          className="otp-box"
          type="text"
          inputMode="numeric"
          maxLength={6}
          autoFocus={idx === 0}
          value={d}
          onChange={(e) => handleInput(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
        />
      ))}
    </div>
  )
}

export default function AuthScreen() {
  const [mode, setMode] = useState('login') // 'login' | 'register' | 'forgot'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  // Login
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  // Register
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')

  // Forgot password flow: 'request' -> 'verify' -> 'reset'
  const [forgotStep, setForgotStep] = useState('request')
  const [forgotIdentifier, setForgotIdentifier] = useState('')
  const [forgotEmail, setForgotEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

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

    const resolvedEmail = await findEmailByIdentifier(identifier)
    if (!resolvedEmail) {
      setError('No encontramos ninguna cuenta con ese correo, usuario o teléfono.')
      setLoading(false)
      return
    }

    const { error: err } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password,
    })

    if (err) {
      if (err.message?.toLowerCase().includes('email not confirmed')) {
        setError('Falta confirmar tu correo (revisa tu bandeja o Spam) o desactiva "Confirm email" en Supabase.')
      } else {
        setError('Contraseña incorrecta.')
      }
    }
    setLoading(false)
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    const cleanUser = normalizeUsername(username)
    if (cleanUser.length < 3) {
      setError('El nombre de usuario debe tener al menos 3 caracteres (sin espacios).')
      return
    }

    const age = calculateAge(Number(birthYear), Number(birthMonth), Number(birthDay))
    if (age < 15) {
      setError('Debes tener mínimo 15 años cumplidos para crear una cuenta.')
      return
    }

    setLoading(true)
    const taken = await isUsernameTaken(cleanUser)
    if (taken) {
      setError('Ese nombre de usuario ya está en uso. Elige otro.')
      setLoading(false)
      return
    }

    const birthDate = `${birthYear}-${String(Number(birthMonth) + 1).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          username: cleanUser,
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
      setInfo('¡Cuenta creada! Revisa tu correo para confirmar y luego inicia sesión.')
      setMode('login')
    }
    setLoading(false)
  }

  const handleSendResetCode = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    const resolvedEmail = await findEmailByIdentifier(forgotIdentifier)
    if (!resolvedEmail) {
      setError('No encontramos ninguna cuenta con ese dato.')
      setLoading(false)
      return
    }

    const { error: err } = await supabase.auth.signInWithOtp({
      email: resolvedEmail,
      options: { shouldCreateUser: false },
    })

    if (err) {
      setError(err.message)
    } else {
      setForgotEmail(resolvedEmail)
      setForgotStep('verify')
      setInfo(`Enviamos un código de 6 dígitos a ${resolvedEmail}.`)
    }
    setLoading(false)
  }

  const handleVerifyResetCode = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: err } = await supabase.auth.verifyOtp({
      email: forgotEmail,
      token: otpCode.trim(),
      type: 'email',
    })
    if (err) {
      setError('Código inválido o expirado. Verifica e intenta de nuevo.')
    } else {
      setForgotStep('reset')
      setInfo('Código verificado. Ahora escribe tu nueva contraseña.')
    }
    setLoading(false)
  }

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setError('')
    if (newPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    const { error: err } = await supabase.auth.updateUser({ password: newPassword })
    if (err) {
      setError(err.message)
    } else {
      setInfo('¡Tu contraseña ha sido restablecida con éxito!')
      setForgotStep('request')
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

        {mode !== 'forgot' && (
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
        )}

        {error && <div className="badge badge-danger" style={{ width: '100%', padding: '8px 12px', marginBottom: 10, borderRadius: 10, whiteSpace: 'normal' }}>{error}</div>}
        {info && <div className="badge badge-success" style={{ width: '100%', padding: '8px 12px', marginBottom: 10, borderRadius: 10, whiteSpace: 'normal' }}>{info}</div>}

        {mode === 'login' && (
          <form onSubmit={handleEmailLogin}>
            <label className="label">Correo, teléfono o nombre de usuario</label>
            <input
              className="input"
              placeholder="Ej: natally_p o tu@correo.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />

            <label className="label">Contraseña</label>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} />

            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setMode('forgot')
                setForgotStep('request')
                setError('')
                setInfo('')
              }}
            >
              ¿Olvidaste tu contraseña?
            </button>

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

            <label className="label">Nombre de usuario (único)</label>
            <input
              className="input"
              placeholder="Ej: natally_p (sin espacios)"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
              required
            />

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
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} placeholder="Mínimo 6 caracteres" />

            <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={loading} type="submit">
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <div>
            <h3 className="card-title" style={{ marginBottom: 6 }}>Restablecer contraseña</h3>
            {forgotStep === 'request' && (
              <form onSubmit={handleSendResetCode}>
                <label className="label">Correo, usuario o teléfono de tu cuenta</label>
                <input
                  className="input"
                  placeholder="Ej: natally_p o tu@correo.com"
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  required
                />
                <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={loading} type="submit">
                  {loading ? 'Enviando código...' : 'Enviar código de 6 dígitos'}
                </button>
              </form>
            )}

            {forgotStep === 'verify' && (
              <form onSubmit={handleVerifyResetCode}>
                <label className="label" style={{ textAlign: 'center' }}>
                  Código de 6 dígitos enviado a tu correo
                </label>
                <OtpBoxes value={otpCode} onChange={setOtpCode} />
                <button
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  disabled={loading || otpCode.length < 6}
                  type="submit"
                >
                  {loading ? 'Verificando...' : 'Verificar código'}
                </button>
              </form>
            )}

            {forgotStep === 'reset' && (
              <form onSubmit={handleUpdatePassword}>
                <label className="label">Nueva contraseña</label>
                <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} placeholder="Mínimo 6 caracteres" />

                <label className="label">Confirmar contraseña</label>
                <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={6} placeholder="Repite tu contraseña" />

                <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={loading} type="submit">
                  {loading ? 'Actualizando...' : 'Guardar nueva contraseña'}
                </button>
              </form>
            )}

            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => { setMode('login'); setError(''); setInfo('') }}
            >
              Volver a iniciar sesión
            </button>
          </div>
        )}

        {mode !== 'forgot' && (
          <>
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
          </>
        )}
      </div>
    </div>
  )
}
