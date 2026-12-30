function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function buildWelcomeHtml(name) {
  const cleanName = String(name || '').trim()
  const firstName = cleanName && cleanName !== 'Sin nombre' ? cleanName.split(/\s+/)[0] : ''
  const greeting = firstName
    ? `¡Hola ${escapeHtml(firstName)}, bienvenido a MyBalance!`
    : '¡Hola, bienvenido a MyBalance!'

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:32px 16px;background:#f3f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e5e7eb;padding:32px 28px;">
      <tr>
        <td align="center" style="padding-bottom:18px;border-bottom:1px solid #e5e7eb;">
          <img src="https://raw.githubusercontent.com/Coyote420x/My-Balance/master/public/logo.png" alt="MyBalance" width="34" height="34" style="border-radius:8px;vertical-align:middle;margin-right:8px;" />
          <span style="font-size:22px;font-weight:800;color:#0f172a;vertical-align:middle;">MyBalance<span style="color:#10b981;">.</span></span>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:24px 0 12px;">
          <h1 style="margin:0;font-size:24px;font-weight:800;color:#111827;">${greeting}</h1>
          <p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:#4b5563;">
            Tu cuenta ha sido creada con éxito. Ahora tienes el control automático de tus pedidos, finanzas, abonos e inventario en un solo lugar.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 18px;background:#f4f8f7;border-radius:12px;font-size:13px;line-height:1.8;color:#374151;">
          <div><span style="color:#10b981;font-weight:700;">✓</span> Agenda tus pedidos con cálculo automático en cascada</div>
          <div><span style="color:#10b981;font-weight:700;">✓</span> Separa tu inversión y tus ganancias al instante</div>
          <div><span style="color:#10b981;font-weight:700;">✓</span> Recibe alertas inteligentes antes de quedarte sin materiales</div>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:24px 0 14px;">
          <a href="https://my-balance-finanzas-y-negocios.pages.dev" style="display:inline-block;background:#10b981;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:10px;">
            Ir a mi Panel
          </a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top:16px;border-top:1px solid #e5e7eb;font-size:11px;color:#9ca3af;line-height:1.6;">
          <div>¿Tienes dudas? Escríbenos a mybalanceservices@gmail.com</div>
          <div style="margin-top:6px;">© 2026 MyBalance · Finanzas &amp; Negocios</div>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
}

const ALLOWED_ORIGINS = [
  'https://my-balance-finanzas-y-negocios.pages.dev',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]

export async function onRequestPost(context) {
  const { request, env } = context

  const origin = request.headers.get('Origin') || ''
  if (origin && !ALLOWED_ORIGINS.includes(origin) && !origin.endsWith('.my-balance-finanzas-y-negocios.pages.dev')) {
    return jsonResponse({ ok: false, error: 'Forbidden origin' }, 403)
  }

  const authHeader = request.headers.get('Authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401)
  }

  if (!env.BREVO_API_KEY) {
    return jsonResponse({ ok: false, error: 'Missing BREVO_API_KEY' }, 500)
  }

  const supabaseUrl = env.VITE_SUPABASE_URL || 'https://ibqneadqyfukaybfkhwi.supabase.co'
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_jyIDbfAdKMg-sLXNIqKvXQ_n8_yDO0H'

  let authUser = null
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
    })
    if (!userRes.ok) {
      return jsonResponse({ ok: false, error: 'Invalid session token' }, 401)
    }
    authUser = await userRes.json()
  } catch {
    return jsonResponse({ ok: false, error: 'Auth verification failed' }, 401)
  }

  let body
  try {
    const rawText = await request.text()
    if (rawText.length > 4096) {
      return jsonResponse({ ok: false, error: 'Payload too large' }, 413)
    }
    body = JSON.parse(rawText)
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400)
  }

  const email = String(body?.email || '').trim().toLowerCase()
  const name = String(body?.name || '').trim().slice(0, 80)
  const verifiedEmail = String(authUser?.email || '').trim().toLowerCase()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ ok: false, error: 'Invalid email address' }, 400)
  }
  if (!verifiedEmail || verifiedEmail !== email) {
    return jsonResponse({ ok: false, error: 'Email mismatch with authenticated user' }, 403)
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: {
          name: env.BREVO_SENDER_NAME || 'MyBalance',
          email: env.BREVO_SENDER_EMAIL || 'mybalanceservices@gmail.com',
        },
        to: [{ email, ...(name && name !== 'Sin nombre' ? { name } : {}) }],
        subject: '¡Bienvenido a MyBalance!',
        htmlContent: buildWelcomeHtml(name),
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      return jsonResponse({ ok: false, error: errText || 'Brevo API error' }, res.status)
    }

    const data = await res.json().catch(() => ({}))
    return jsonResponse({ ok: true, messageId: data?.messageId || null })
  } catch (err) {
    return jsonResponse({ ok: false, error: err?.message || 'Network error' }, 500)
  }
}
