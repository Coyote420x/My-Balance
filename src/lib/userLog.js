import { supabase } from './supabase'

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
      meta.company_name ||
      (user.email ? user.email.split('@')[0] : null) ||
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
