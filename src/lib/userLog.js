import { supabase } from './supabase'

export function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
}

export async function isUsernameTaken(username) {
  const clean = normalizeUsername(username)
  if (!clean) return false
  const { data } = await supabase
    .from('usuarios_registrados')
    .select('id')
    .eq('nombre_usuario', clean)
    .maybeSingle()
  return Boolean(data)
}

export async function checkCredentialsAvailability({ email, phone, username }) {
  const cleanUser = normalizeUsername(username)
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanPhone = String(phone || '').trim()

  // Preferir RPC segura (cuando RLS cierra SELECT público de usuarios_registrados)
  try {
    const { data: rpcMsg, error: rpcErr } = await supabase.rpc('check_credentials_availability', {
      p_email: cleanEmail || null,
      p_phone: cleanPhone || null,
      p_username: cleanUser || null,
    })
    if (!rpcErr) return rpcMsg || null
  } catch {
    // fallback si la RPC aún no ha sido creada en Supabase
  }

  if (cleanUser) {
    const { data: u } = await supabase
      .from('usuarios_registrados')
      .select('id')
      .eq('nombre_usuario', cleanUser)
      .maybeSingle()
    if (u) return 'Ese nombre de usuario ya está en uso. Elige otro.'
  }

  if (cleanPhone) {
    const { data: p } = await supabase
      .from('usuarios_registrados')
      .select('id')
      .eq('telefono', cleanPhone)
      .maybeSingle()
    if (p) return 'Ese número de teléfono ya está registrado en otra cuenta.'
  }

  if (cleanEmail) {
    const { data: e } = await supabase
      .from('usuarios_registrados')
      .select('id')
      .eq('correo', cleanEmail)
      .maybeSingle()
    if (e) return 'Ese correo electrónico ya está registrado.'
  }

  return null
}

export async function findEmailByIdentifier(identifier) {
  const raw = String(identifier || '').trim()
  if (!raw) return null
  if (raw.includes('@')) return raw

  // Preferir RPC segura (sin exponer la tabla usuarios_registrados al público)
  try {
    const { data: rpcEmail, error: rpcErr } = await supabase.rpc('resolve_login_identifier', {
      p_identifier: raw,
    })
    if (!rpcErr && rpcEmail) return rpcEmail
    if (!rpcErr && rpcEmail === null) return null
  } catch {
    // fallback si la RPC aún no ha sido creada en Supabase
  }

  const cleanUser = normalizeUsername(raw)
  const { data: byUser } = await supabase
    .from('usuarios_registrados')
    .select('correo')
    .eq('nombre_usuario', cleanUser)
    .maybeSingle()
  if (byUser?.correo) return byUser.correo

  const { data: byPhone } = await supabase
    .from('usuarios_registrados')
    .select('correo')
    .eq('telefono', raw)
    .maybeSingle()
  if (byPhone?.correo) return byPhone.correo

  const digitsOnly = raw.replace(/\D/g, '')
  if (digitsOnly.length >= 7) {
    const { data: byDigits } = await supabase
      .from('usuarios_registrados')
      .select('correo, telefono')
      .ilike('telefono', `%${digitsOnly}`)
      .limit(1)
      .maybeSingle()
    if (byDigits?.correo) return byDigits.correo
  }
  return null
}

const welcomeTriggeredFor = new Set()

async function sendWelcomeEmail({ email, name }) {
  if (!email) return
  try {
    const { data: sessData } = await supabase.auth.getSession()
    const token = sessData?.session?.access_token
    if (!token) return
    await fetch('/api/send-welcome', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ email, name }),
    })
  } catch {
    // Silencioso si no hay conexión o el endpoint aún no está desplegado
  }
}

export async function logUserRegistration(user, methodOverride) {
  if (!user || !navigator.onLine) return
  try {
    const meta = user.user_metadata || {}
    const provider =
      methodOverride ||
      user.app_metadata?.provider ||
      (user.phone ? 'telefono' : 'app')

    const fullName =
      [meta.first_name, meta.last_name].filter(Boolean).join(' ') ||
      meta.full_name ||
      meta.name ||
      'Sin nombre'

    const username =
      normalizeUsername(meta.username) ||
      normalizeUsername(meta.company_name) ||
      (user.email ? normalizeUsername(user.email.split('@')[0]) : null) ||
      user.phone ||
      'usuario'

    const welcomeKey = `mb_welcome_sent_${user.id}`
    const alreadyTriggeredLocally =
      welcomeTriggeredFor.has(user.id) || Boolean(localStorage.getItem(welcomeKey))

    let isNewUser = false
    if (user.email && !alreadyTriggeredLocally) {
      welcomeTriggeredFor.add(user.id)
      const { data: existing } = await supabase
        .from('usuarios_registrados')
        .select('id')
        .eq('id', user.id)
        .maybeSingle()
      isNewUser = !existing
    }

    await supabase.from('usuarios_registrados').upsert({
      id: user.id,
      metodo: provider,
      correo: user.email || null,
      telefono: meta.phone_number || user.phone || null,
      nombre: fullName,
      nombre_usuario: username,
      updated_at: new Date().toISOString(),
    })

    if (isNewUser && user.email) {
      localStorage.setItem(welcomeKey, '1')
      sendWelcomeEmail({ email: user.email, name: fullName })
    }
  } catch {
    // Silencioso si no hay red o tabla aún
  }
}
