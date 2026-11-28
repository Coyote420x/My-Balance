import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ibqneadqyfukaybfkhwi.supabase.co'
const supabaseKey = 'sb_publishable_jyIDbfAdKMg-sLXNIqKvXQ_n8_yDO0H'
const supabase = createClient(supabaseUrl, supabaseKey)

const { data, error } = await supabase
  .from('usuarios_registrados')
  .select('*')
  .order('updated_at', { ascending: false })

if (error) {
  console.error('Error consultando Supabase:', error.message)
  process.exit(1)
}

const lines = [
  '# Registro de Usuarios — My Balance',
  `# Actualizado: ${new Date().toLocaleString('es-CO')}`,
  '',
]

for (const u of data || []) {
  const contacto = u.metodo === 'telefono' ? u.telefono : u.correo || u.telefono || '-'
  lines.push(
    `[${u.updated_at}] | Método: ${u.metodo} | Nombre: ${u.nombre} | Usuario: ${u.nombre_usuario} | Contacto: ${contacto}`
  )
}

const outPath = path.resolve('usuario/usuarios.txt')
fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8')
console.log(`Exportados ${(data || []).length} usuarios a ${outPath}`)
