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
  if (cleanUser) {
    const { data: u } = await supabase
      .from('usuarios_registrados')
      .select('id')
      .eq('nombre_usuario', cleanUser)
      .maybeSingle()
    if (u) return 'Ese nombre de usuario ya está en uso. Elige otro.'
  }

  if (phone) {
    const { data: p } = await supabase
      .from('usuarios_registrados')
      .select('id')
      .eq('telefono', phone.trim())
      .maybeSingle()
    if (p) return 'Ese número de teléfono ya está registrado en otra cuenta.'
  }

  if (email) {
    const { data: e } = await supabase
      .from('usuarios_registrados')
      .select('id')
      .eq('correo', email.trim().toLowerCase())
      .maybeSingle()
    if (e) return 'Ese correo electrónico ya está registrado.'
  }

  return null
}

export async function findEmailByIdentifier(identifier) {
  const raw = String(identifier || '').trim()
  if (!raw) return null
  if (raw.includes('@')) return raw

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

    await supabase.from('usuarios_registrados').upsert({
      id: user.id,
      metodo: provider,
      correo: user.email || null,
      telefono: meta.phone_number || user.phone || null,
      nombre: fullName,
      nombre_usuario: username,
      updated_at: new Date().toISOString(),
    })
  } catch {
    // Silencioso si no hay red o tabla aún
  }
}
