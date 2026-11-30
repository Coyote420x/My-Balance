// Festivos oficiales por país (América y Europa) calculados dinámicamente por año
export const HOLIDAY_COUNTRIES = [
  { code: 'CO', name: 'Colombia' },
  { code: 'MX', name: 'México' },
  { code: 'US', name: 'Estados Unidos' },
  { code: 'AR', name: 'Argentina' },
  { code: 'CL', name: 'Chile' },
  { code: 'PE', name: 'Perú' },
  { code: 'EC', name: 'Ecuador' },
  { code: 'VE', name: 'Venezuela' },
  { code: 'BR', name: 'Brasil' },
  { code: 'PA', name: 'Panamá' },
  { code: 'CR', name: 'Costa Rica' },
  { code: 'DO', name: 'Rep. Dominicana' },
  { code: 'ES', name: 'España' },
  { code: 'FR', name: 'Francia' },
  { code: 'IT', name: 'Italia' },
  { code: 'DE', name: 'Alemania' },
  { code: 'GB', name: 'Reino Unido' },
  { code: 'PT', name: 'Portugal' },
]

function pad2(n) {
  return String(n).padStart(2, '0')
}

function fmtKey(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function addDays(date, days) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + days)
  return d
}

// Algoritmo de Pascua (Meeus/Jones/Butcher)
function getEasterSunday(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

// Ley Emiliani (Colombia): traslada al siguiente lunes si no cae lunes
function nextMonday(year, month1, day) {
  const d = new Date(year, month1 - 1, day)
  const dow = d.getDay()
  if (dow === 1) return d
  const offset = dow === 0 ? 1 : 8 - dow
  return addDays(d, offset)
}

function nthWeekday(year, month1, weekday, n) {
  const first = new Date(year, month1 - 1, 1)
  const diff = (weekday - first.getDay() + 7) % 7
  return new Date(year, month1 - 1, 1 + diff + (n - 1) * 7)
}

function lastWeekday(year, month1, weekday) {
  const last = new Date(year, month1, 0)
  const diff = (last.getDay() - weekday + 7) % 7
  return new Date(year, month1 - 1, last.getDate() - diff)
}

export function getCountryHolidaysMap(countryCode, year) {
  const map = {}
  const add = (d, name) => {
    map[fmtKey(d)] = name
  }
  const fixed = (m, d, name) => add(new Date(year, m - 1, d), name)
  const easter = getEasterSunday(year)

  switch (countryCode) {
    case 'CO':
      // Festivos oficiales de Colombia (fijos + Ley Emiliani + Semana Santa)
      fixed(1, 1, 'Año Nuevo')
      add(nextMonday(year, 1, 6), 'Día de los Reyes Magos')
      add(nextMonday(year, 3, 19), 'Día de San José')
      add(addDays(easter, -3), 'Jueves Santo')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajo')
      add(addDays(easter, 43), 'Ascensión del Señor')
      add(addDays(easter, 64), 'Corpus Christi')
      add(addDays(easter, 71), 'Sagrado Corazón de Jesús')
      add(nextMonday(year, 6, 29), 'San Pedro y San Pablo')
      fixed(7, 20, 'Día de la Independencia')
      fixed(8, 7, 'Batalla de Boyacá')
      add(nextMonday(year, 8, 15), 'La Asunción de la Virgen')
      add(nextMonday(year, 10, 12), 'Día de la Raza')
      add(nextMonday(year, 11, 1), 'Todos los Santos')
      add(nextMonday(year, 11, 11), 'Independencia de Cartagena')
      fixed(12, 8, 'Inmaculada Concepción')
      fixed(12, 25, 'Navidad')
      break
    case 'MX':
      fixed(1, 1, 'Año Nuevo')
      add(nthWeekday(year, 2, 1, 1), 'Día de la Constitución')
      add(nthWeekday(year, 3, 1, 3), 'Natalicio de Benito Juárez')
      fixed(5, 1, 'Día del Trabajo')
      fixed(9, 16, 'Día de la Independencia')
      add(nthWeekday(year, 11, 1, 3), 'Revolución Mexicana')
      fixed(12, 25, 'Navidad')
      break
    case 'US':
      fixed(1, 1, 'New Year’s Day')
      add(nthWeekday(year, 1, 1, 3), 'Martin Luther King Jr. Day')
      add(nthWeekday(year, 2, 1, 3), 'Presidents’ Day')
      add(lastWeekday(year, 5, 1), 'Memorial Day')
      fixed(6, 19, 'Juneteenth')
      fixed(7, 4, 'Independence Day')
      add(nthWeekday(year, 9, 1, 1), 'Labor Day')
      fixed(11, 11, 'Veterans Day')
      add(nthWeekday(year, 11, 4, 4), 'Thanksgiving')
      fixed(12, 25, 'Christmas Day')
      break
    case 'AR':
      fixed(1, 1, 'Año Nuevo')
      add(addDays(easter, -48), 'Carnaval')
      add(addDays(easter, -47), 'Carnaval')
      fixed(3, 24, 'Día de la Memoria')
      fixed(4, 2, 'Día de Malvinas')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajador')
      fixed(5, 25, 'Revolución de Mayo')
      fixed(6, 20, 'Día de la Bandera')
      fixed(7, 9, 'Día de la Independencia')
      fixed(12, 8, 'Inmaculada Concepción')
      fixed(12, 25, 'Navidad')
      break
    case 'CL':
      fixed(1, 1, 'Año Nuevo')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajo')
      fixed(5, 21, 'Glorias Navales')
      fixed(7, 16, 'Virgen del Carmen')
      fixed(8, 15, 'Asunción de la Virgen')
      fixed(9, 18, 'Fiestas Patrias')
      fixed(9, 19, 'Glorias del Ejército')
      fixed(11, 1, 'Todos los Santos')
      fixed(12, 8, 'Inmaculada Concepción')
      fixed(12, 25, 'Navidad')
      break
    case 'PE':
      fixed(1, 1, 'Año Nuevo')
      add(addDays(easter, -3), 'Jueves Santo')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajo')
      fixed(6, 29, 'San Pedro y San Pablo')
      fixed(7, 28, 'Fiestas Patrias')
      fixed(7, 29, 'Fiestas Patrias')
      fixed(8, 30, 'Santa Rosa de Lima')
      fixed(10, 8, 'Combate de Angamos')
      fixed(11, 1, 'Todos los Santos')
      fixed(12, 8, 'Inmaculada Concepción')
      fixed(12, 25, 'Navidad')
      break
    case 'EC':
      fixed(1, 1, 'Año Nuevo')
      add(addDays(easter, -48), 'Carnaval')
      add(addDays(easter, -47), 'Carnaval')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajo')
      fixed(5, 24, 'Batalla de Pichincha')
      fixed(8, 10, 'Primer Grito de Independencia')
      fixed(10, 9, 'Independencia de Guayaquil')
      fixed(11, 2, 'Día de los Difuntos')
      fixed(11, 3, 'Independencia de Cuenca')
      fixed(12, 25, 'Navidad')
      break
    case 'VE':
      fixed(1, 1, 'Año Nuevo')
      add(addDays(easter, -48), 'Carnaval')
      add(addDays(easter, -47), 'Carnaval')
      add(addDays(easter, -3), 'Jueves Santo')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(4, 19, 'Declaración de Independencia')
      fixed(5, 1, 'Día del Trabajador')
      fixed(6, 24, 'Batalla de Carabobo')
      fixed(7, 5, 'Día de la Independencia')
      fixed(7, 24, 'Natalicio de Bolívar')
      fixed(10, 12, 'Resistencia Indígena')
      fixed(12, 25, 'Navidad')
      break
    case 'BR':
      fixed(1, 1, 'Ano Novo')
      add(addDays(easter, -47), 'Carnaval')
      add(addDays(easter, -2), 'Sexta-feira Santa')
      fixed(4, 21, 'Tiradentes')
      fixed(5, 1, 'Dia do Trabalho')
      add(addDays(easter, 60), 'Corpus Christi')
      fixed(9, 7, 'Independência do Brasil')
      fixed(10, 12, 'Nossa Senhora Aparecida')
      fixed(11, 2, 'Finados')
      fixed(11, 15, 'Proclamação da República')
      fixed(12, 25, 'Natal')
      break
    case 'PA':
      fixed(1, 1, 'Año Nuevo')
      fixed(1, 9, 'Día de los Mártires')
      add(addDays(easter, -47), 'Martes de Carnaval')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajo')
      fixed(11, 3, 'Separación de Colombia')
      fixed(11, 10, 'Grito de Independencia')
      fixed(11, 28, 'Independencia de España')
      fixed(12, 8, 'Día de la Madre')
      fixed(12, 25, 'Navidad')
      break
    case 'CR':
      fixed(1, 1, 'Año Nuevo')
      add(addDays(easter, -3), 'Jueves Santo')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(4, 11, 'Día de Juan Santamaría')
      fixed(5, 1, 'Día del Trabajo')
      fixed(7, 25, 'Anexión de Guanacaste')
      fixed(8, 2, 'Virgen de los Ángeles')
      fixed(8, 15, 'Día de la Madre')
      fixed(9, 15, 'Día de la Independencia')
      fixed(12, 25, 'Navidad')
      break
    case 'DO':
      fixed(1, 1, 'Año Nuevo')
      fixed(1, 6, 'Día de Reyes')
      fixed(1, 21, 'Día de la Altagracia')
      fixed(2, 27, 'Día de la Independencia')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Día del Trabajo')
      add(addDays(easter, 60), 'Corpus Christi')
      fixed(8, 16, 'Día de la Restauración')
      fixed(9, 24, 'Día de las Mercedes')
      fixed(11, 6, 'Día de la Constitución')
      fixed(12, 25, 'Navidad')
      break
    case 'ES':
      fixed(1, 1, 'Año Nuevo')
      fixed(1, 6, 'Epifanía del Señor')
      add(addDays(easter, -2), 'Viernes Santo')
      fixed(5, 1, 'Fiesta del Trabajo')
      fixed(8, 15, 'Asunción de la Virgen')
      fixed(10, 12, 'Fiesta Nacional de España')
      fixed(11, 1, 'Todos los Santos')
      fixed(12, 6, 'Día de la Constitución')
      fixed(12, 8, 'Inmaculada Concepción')
      fixed(12, 25, 'Navidad')
      break
    case 'FR':
      fixed(1, 1, 'Jour de l’an')
      add(addDays(easter, 1), 'Lundi de Pâques')
      fixed(5, 1, 'Fête du Travail')
      fixed(5, 8, 'Victoire 1945')
      add(addDays(easter, 39), 'Ascension')
      add(addDays(easter, 50), 'Lundi de Pentecôte')
      fixed(7, 14, 'Fête nationale')
      fixed(8, 15, 'Assomption')
      fixed(11, 1, 'Toussaint')
      fixed(11, 11, 'Armistice')
      fixed(12, 25, 'Noël')
      break
    case 'IT':
      fixed(1, 1, 'Capodanno')
      fixed(1, 6, 'Epifania')
      add(addDays(easter, 1), 'Lunedì dell’Angelo')
      fixed(4, 25, 'Festa della Liberazione')
      fixed(5, 1, 'Festa dei Lavoratori')
      fixed(6, 2, 'Festa della Repubblica')
      fixed(8, 15, 'Ferragosto')
      fixed(11, 1, 'Ognissanti')
      fixed(12, 8, 'Immacolata Concezione')
      fixed(12, 25, 'Natale')
      fixed(12, 26, 'Santo Stefano')
      break
    case 'DE':
      fixed(1, 1, 'Neujahr')
      add(addDays(easter, -2), 'Karfreitag')
      add(addDays(easter, 1), 'Ostermontag')
      fixed(5, 1, 'Tag der Arbeit')
      add(addDays(easter, 39), 'Christi Himmelfahrt')
      add(addDays(easter, 50), 'Pfingstmontag')
      fixed(10, 3, 'Tag der Deutschen Einheit')
      fixed(12, 25, 'Weihnachten')
      fixed(12, 26, 'Zweiter Weihnachtstag')
      break
    case 'GB':
      fixed(1, 1, 'New Year’s Day')
      add(addDays(easter, -2), 'Good Friday')
      add(addDays(easter, 1), 'Easter Monday')
      add(nthWeekday(year, 5, 1, 1), 'Early May Bank Holiday')
      add(lastWeekday(year, 5, 1), 'Spring Bank Holiday')
      add(lastWeekday(year, 8, 1), 'Summer Bank Holiday')
      fixed(12, 25, 'Christmas Day')
      fixed(12, 26, 'Boxing Day')
      break
    case 'PT':
      fixed(1, 1, 'Ano Novo')
      add(addDays(easter, -2), 'Sexta-feira Santa')
      fixed(4, 25, 'Dia da Liberdade')
      fixed(5, 1, 'Dia do Trabalhador')
      add(addDays(easter, 60), 'Corpo de Deus')
      fixed(6, 10, 'Dia de Portugal')
      fixed(8, 15, 'Assunção de Nossa Senhora')
      fixed(10, 5, 'Implantação da República')
      fixed(11, 1, 'Todos os Santos')
      fixed(12, 1, 'Restauração da Independência')
      fixed(12, 8, 'Imaculada Conceição')
      fixed(12, 25, 'Natal')
      break
    default:
      break
  }

  return map
}
