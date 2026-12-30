import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  loginOffline,
  registerOffline,
  saveOfflineAccount,
} from '../lib/offlineAuth'
import {
  evaluatePasswordStrength,
  getRateLimitRemainingSeconds,
  recordFailedAttempt,
  resetRateLimit,
} from '../lib/security'
import { supabase } from '../lib/supabase'
import {
  checkCredentialsAvailability,
  findEmailByIdentifier,
  logUserRegistration,
  normalizeUsername,
} from '../lib/userLog'
import AppLoadingOverlay from './AppLoadingOverlay'
import MagicRings from './MagicRings'
import PhoneInput, { validatePhone } from './PhoneInput'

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
          pattern="[0-9]*"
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

export default function AuthScreen({ onOfflineAuth, initialMode = 'login', onBackToLanding }) {
  const authCardRef = useRef(null)
  const [mode, setMode] = useState(initialMode || 'login') // 'login' | 'register' | 'forgot'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  // Login
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [lockSeconds, setLockSeconds] = useState(() => getRateLimitRemainingSeconds('auth_login'))

  useEffect(() => {
    if (lockSeconds <= 0) return
    const id = setInterval(() => {
      setLockSeconds(getRateLimitRemainingSeconds('auth_login'))
    }, 1000)
    return () => clearInterval(id)
  }, [lockSeconds])

  // Register
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [countryCode, setCountryCode] = useState('+57')
  const [phoneDigits, setPhoneDigits] = useState('')

  // Forgot password flow: 'request' -> 'verify' -> 'reset'
  const [forgotStep, setForgotStep] = useState('request')
  const [forgotIdentifier, setForgotIdentifier] = useState('')
  const [forgotEmail, setForgotEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [expireSeconds, setExpireSeconds] = useState(300)
  const [resendSeconds, setResendSeconds] = useState(0)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    const card = authCardRef.current
    if (!card) return
    const entrance = gsap.fromTo(
      card,
      { opacity: 0, y: 14, scale: 0.99 },
      { opacity: 1, y: 0, scale: 1, duration: 0.68, ease: 'power3.out', clearProps: 'transform' }
    )
    return () => entrance.kill()
  }, [])

  useEffect(() => {
    if (mode !== 'forgot' || forgotStep !== 'verify') return
    const timer = setInterval(() => {
      setExpireSeconds((s) => (s > 0 ? s - 1 : 0))
      setResendSeconds((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [mode, forgotStep])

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
    if (honeypot) return
    const rem = getRateLimitRemainingSeconds('auth_login')
    if (rem > 0) {
      setLockSeconds(rem)
      setError(`Demasiados intentos fallidos. Espera ${rem} segundos para reintentar.`)
      return
    }
    setError('')
    setInfo('')
    setLoading(true)

    if (!navigator.onLine) {
      const res = await loginOffline(identifier, password)
      if (res.error) {
        const rl = recordFailedAttempt('auth_login', { maxBeforeLock: 5 })
        if (rl.lockedSeconds > 0) setLockSeconds(rl.lockedSeconds)
        setError(res.error)
      } else {
        resetRateLimit('auth_login')
        onOfflineAuth?.(res.user)
      }
      setLoading(false)
      return
    }

    try {
      const resolvedEmail = await findEmailByIdentifier(identifier)
      if (!resolvedEmail) {
        const res = await loginOffline(identifier, password)
        if (res.user) {
          resetRateLimit('auth_login')
          onOfflineAuth?.(res.user)
          setLoading(false)
          return
        }
        const rl = recordFailedAttempt('auth_login', { maxBeforeLock: 5 })
        if (rl.lockedSeconds > 0) setLockSeconds(rl.lockedSeconds)
        setError('Credenciales incorrectas. Verifica tu correo, usuario, teléfono y contraseña.')
        setLoading(false)
        return
      }

      const { data: signInData, error: err } = await supabase.auth.signInWithPassword({
        email: resolvedEmail,
        password,
      })

      if (err) {
        if (err.message?.toLowerCase().includes('fetch') || err.name === 'AuthRetryableFetchError') {
          const res = await loginOffline(identifier, password)
          if (res.error) {
            const rl = recordFailedAttempt('auth_login', { maxBeforeLock: 5 })
            if (rl.lockedSeconds > 0) setLockSeconds(rl.lockedSeconds)
            setError(res.error)
          } else {
            resetRateLimit('auth_login')
            onOfflineAuth?.(res.user)
          }
        } else if (err.message?.toLowerCase().includes('email not confirmed')) {
          setError('Falta confirmar tu correo (revisa tu bandeja o Spam) o desactiva "Confirm email" en Supabase.')
        } else {
          const rl = recordFailedAttempt('auth_login', { maxBeforeLock: 5 })
          if (rl.lockedSeconds > 0) setLockSeconds(rl.lockedSeconds)
          setError('Credenciales incorrectas. Verifica tus datos e intenta de nuevo.')
        }
      } else if (signInData?.user) {
        resetRateLimit('auth_login')
        await saveOfflineAccount({
          id: signInData.user.id,
          email: signInData.user.email,
          password,
          metadata: signInData.user.user_metadata,
        })
      }
    } catch {
      const res = await loginOffline(identifier, password)
      if (res.error) {
        const rl = recordFailedAttempt('auth_login', { maxBeforeLock: 5 })
        if (rl.lockedSeconds > 0) setLockSeconds(rl.lockedSeconds)
        setError(res.error)
      } else {
        resetRateLimit('auth_login')
        onOfflineAuth?.(res.user)
      }
    }
    setLoading(false)
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (honeypot) return
    setError('')
    setInfo('')

    const pwdCheck = evaluatePasswordStrength(password)
    if (!pwdCheck.valid) {
      setError(`Contraseña insegura: ${pwdCheck.label}.`)
      return
    }

    const cleanUser = normalizeUsername(username)
    if (cleanUser.length < 3) {
      setError('El nombre de usuario debe tener al menos 3 caracteres (sin espacios).')
      return
    }

    const phoneCheck = validatePhone(countryCode, phoneDigits)
    if (!phoneCheck.valid) {
      setError(phoneCheck.error)
      return
    }

    const age = calculateAge(Number(birthYear), Number(birthMonth), Number(birthDay))
    if (age < 15) {
      setError('Debes tener mínimo 15 años cumplidos para crear una cuenta.')
      return
    }

    const birthDate = `${birthYear}-${String(Number(birthMonth) + 1).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`
    const metadata = {
      username: cleanUser,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      company_name: companyName.trim() || 'Mi Negocio',
      phone_number: phoneCheck.fullPhone,
      birth_date: birthDate,
    }

    setLoading(true)

    if (!navigator.onLine) {
      const res = await registerOffline({ email: email.trim(), password, metadata })
      if (res.error) setError(res.error)
      else onOfflineAuth?.(res.user)
      setLoading(false)
      return
    }

    try {
      const conflictError = await checkCredentialsAvailability({
        email: email.trim().toLowerCase(),
        phone: phoneCheck.fullPhone,
        username: cleanUser,
      })
      if (conflictError) {
        setError(conflictError)
        setLoading(false)
        return
      }

      const { data, error: err } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: metadata },
      })

      if (err) {
        if (err.message?.toLowerCase().includes('fetch') || err.name === 'AuthRetryableFetchError') {
          const res = await registerOffline({ email: email.trim(), password, metadata })
          if (res.error) setError(res.error)
          else onOfflineAuth?.(res.user)
        } else {
          setError(err.message)
        }
      } else {
        if (data?.user) {
          await saveOfflineAccount({
            id: data.user.id,
            email: email.trim(),
            password,
            metadata,
          })
          await logUserRegistration(data.user, 'app')
        }
        if (!data.session) {
          setInfo('¡Cuenta creada! Revisa tu correo para confirmar y luego inicia sesión.')
          setMode('login')
        }
      }
    } catch {
      const res = await registerOffline({ email: email.trim(), password, metadata })
      if (res.error) setError(res.error)
      else onOfflineAuth?.(res.user)
    }
    setLoading(false)
  }

  const sendOtpToEmail = async (targetEmail) => {
    const { error: err } = await supabase.auth.signInWithOtp({
      email: targetEmail,
      options: { shouldCreateUser: false },
    })
    if (err) {
      setError(err.message)
      return false
    }
    setExpireSeconds(300)
    setResendSeconds(30)
    setOtpCode('')
    return true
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

    const ok = await sendOtpToEmail(resolvedEmail)
    if (ok) {
      setForgotEmail(resolvedEmail)
      setForgotStep('verify')
      setInfo(`Enviamos un código de 6 dígitos a ${resolvedEmail}.`)
    }
    setLoading(false)
  }

  const handleResendResetCode = async () => {
    if (resendSeconds > 0 || !forgotEmail) return
    setError('')
    setInfo('')
    setLoading(true)
    const ok = await sendOtpToEmail(forgotEmail)
    if (ok) {
      setInfo(`Enviamos un nuevo código a ${forgotEmail}.`)
    }
    setLoading(false)
  }

  const handleVerifyResetCode = async (e) => {
    e.preventDefault()
    if (expireSeconds <= 0) {
      setError('El código expiró. Solicita uno nuevo.')
      return
    }
    setError('')
    setLoading(true)
    try {
      localStorage.setItem('mybalance_must_reset_pwd', '1')
    } catch {}
    const { error: err } = await supabase.auth.verifyOtp({
      email: forgotEmail,
      token: otpCode.trim(),
      type: 'email',
    })
    if (err) {
      try {
        localStorage.removeItem('mybalance_must_reset_pwd')
      } catch {}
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
    const pwdCheck = evaluatePasswordStrength(newPassword)
    if (!pwdCheck.valid) {
      setError(`Contraseña insegura: ${pwdCheck.label}.`)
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

  const loadingMessage =
    mode === 'register'
      ? 'Creando tu cuenta empresarial...'
      : mode === 'forgot'
      ? forgotStep === 'verify'
        ? 'Verificando código de 6 dígitos...'
        : forgotStep === 'reset'
        ? 'Actualizando tu contraseña...'
        : 'Enviando código de recuperación...'
      : 'Iniciando sesión en My Balance...'

  return (
    <div className="auth-wrap" style={{ background: '#0b0d09', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'auto' }}>
        <MagicRings
          style={{ width: '100%', height: '100%', position: 'relative' }}
          color="#1ab178"
          colorTwo="#a7f3d0"
          motion="pulse"
          ringCount={6}
          speed={1}
          lineThickness={2}
          glow={1}
          hoverScale={1.2}
          clickBurst={true}
        />
      </div>
      <AppLoadingOverlay visible={loading} message={loadingMessage} />
      <div ref={authCardRef} className="auth-card" style={{ position: 'relative', zIndex: 1 }}>
        {onBackToLanding && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ marginBottom: 12 }}
            onClick={onBackToLanding}
          >
            ← Volver a la página
          </button>
        )}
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
            <input
              type="text"
              name="website_hp"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
              aria-hidden="true"
            />
            <label className="label">Correo, teléfono o nombre de usuario</label>
            <input
              className="input"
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

            <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={loading || lockSeconds > 0} type="submit">
              {lockSeconds > 0 ? `Bloqueado (${lockSeconds}s)` : loading ? 'Entrando...' : 'Entrar a My Balance'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister}>
            <div className="grid-2">
              <div>
                <label className="label">Nombre</label>
                <input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div>
                <label className="label">Apellido</label>
                <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>

            <label className="label">Nombre de usuario (único)</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
              required
            />

            <label className="label">Nombre de la empresa / negocio</label>
            <input className="input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />

            <label className="label">Número de teléfono</label>
            <PhoneInput
              countryCode={countryCode}
              onCountryChange={setCountryCode}
              digits={phoneDigits}
              onDigitsChange={setPhoneDigits}
            />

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
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

            <label className="label">Contraseña (mín. 8 caracteres)</label>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} />
            {password && (() => {
              const st = evaluatePasswordStrength(password)
              return (
                <div style={{ fontSize: 11, fontWeight: 700, color: st.color, marginTop: 4 }}>
                  Seguridad: {st.label}
                </div>
              )
            })()}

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
                <div style={{ textAlign: 'center', fontSize: 12, marginTop: 6, color: expireSeconds > 0 ? 'var(--muted)' : 'var(--danger)' }}>
                  {expireSeconds > 0
                    ? `El código expira en ${String(Math.floor(expireSeconds / 60)).padStart(2, '0')}:${String(expireSeconds % 60).padStart(2, '0')}`
                    : 'El código ha expirado. Solicita uno nuevo.'}
                </div>
                <button
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  disabled={loading || otpCode.length < 6 || expireSeconds <= 0}
                  type="submit"
                >
                  {loading ? 'Verificando...' : 'Verificar código'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: '100%', marginTop: 8 }}
                  disabled={loading || resendSeconds > 0}
                  onClick={handleResendResetCode}
                >
                  {resendSeconds > 0 ? `Volver a enviar en ${resendSeconds}s` : 'Volver a enviar código'}
                </button>
              </form>
            )}

            {forgotStep === 'reset' && (
              <form onSubmit={handleUpdatePassword}>
                <label className="label">Nueva contraseña</label>
                <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} />

                <label className="label">Confirmar contraseña</label>
                <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={6} />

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
