export const UNIT_OPTIONS = [
  { value: 'uds', label: 'Unidades (uds)' },
  { value: 'paq', label: 'Paquetes (paq)' },
  { value: 'cajas', label: 'Cajas' },
  { value: 'rollos', label: 'Rollos' },
  { value: 'vueltas', label: 'Vueltas' },
  { value: 'tiras', label: 'Tiras' },
  { value: 'm', label: 'Metros (m)' },
  { value: 'cm', label: 'Centímetros (cm)' },
  { value: 'm²', label: 'Metros cuadrados (m²)' },
  { value: 'kg', label: 'Kilogramos (kg)' },
  { value: 'g', label: 'Gramos (g)' },
  { value: 'L', label: 'Litros (L)' },
  { value: 'ml', label: 'Mililitros (ml)' },
  { value: 'pares', label: 'Pares' },
  { value: 'docenas', label: 'Docenas' },
]

export const DEFAULT_PRODUCTS = {}
export const DEFAULT_MATERIALS = {}

export const DEFAULT_WORK_SCHEDULE = {
  militaryTime: true, // true = 24h (militar), false = 12h (AM/PM)
  startHour: 7,
  breakStartHour: 12,
  breakEndHour: 14,
  endHour: 24,
  workDays: [1, 2, 3, 4, 5, 6], // 0=Dom, 1=Lun ... 6=Sáb
  holidayCountry: 'CO', // País para festivos automáticos
  holidays: [], // ['YYYY-MM-DD'] festivos adicionales manuales
  holidayWorks: false, // false = libre, true = horario reducido en festivos
  holidayStartHour: 9,
  holidayEndHour: 13,
}

export const INITIAL_STATE = {
  orders: [],
  materials: DEFAULT_MATERIALS,
  products: DEFAULT_PRODUCTS,
  transactions: [],
  splitConfig: {
    inversionPct: 40,
    gananciaPct: 60,
  },
  workSchedule: DEFAULT_WORK_SCHEDULE,
  calendarNotes: {},
  clients: {},
  addons: {
    wholesale: false,
  },
  avatar: null,
  theme: {
    mode: 'light',
    customEnabled: false,
    color1: '#f5f6fa',
    color2: '#ffffff',
    color3: '#5b5ce6',
  },
  pendingSync: false,
}
