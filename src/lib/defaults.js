export const DEFAULT_PRODUCTS = {
  strap: {
    id: 'strap',
    name: 'Strap',
    price: 45000,
    investmentCost: 15000,
    durationHours: 5,
    recipe: {
      tiras: 8,
      nylon: 3,
      mosqueton: 1,
      colgante: 1,
    },
  },
  bolso: {
    id: 'bolso',
    name: 'Bolso',
    price: 140000,
    investmentCost: 50000,
    durationHours: 60, // 4 días * 15h productivas
    recipe: {
      tiras: 20,
      nylon: 10,
      mosqueton: 2,
      cadena: 1,
      cierre_iman: 1,
      tela: 1,
    },
  },
}

export const DEFAULT_MATERIALS = {
  tiras: {
    id: 'tiras',
    name: 'Tiras',
    stock: 100,
    unit: 'tiras',
    minAlert: 20,
    restockAmount: 100,
  },
  nylon: {
    id: 'nylon',
    name: 'Nylon (1 rollo = 50 vueltas)',
    stock: 50,
    unit: 'vueltas',
    minAlert: 10,
    restockAmount: 50,
  },
  mosqueton: {
    id: 'mosqueton',
    name: 'Mosquetones (paq. 100 SHEIN)',
    stock: 100,
    unit: 'uds',
    minAlert: 10,
    restockAmount: 100,
  },
  colgante: {
    id: 'colgante',
    name: 'Colgantes (paq. 100 SHEIN)',
    stock: 100,
    unit: 'uds',
    minAlert: 10,
    restockAmount: 100,
  },
  cadena: {
    id: 'cadena',
    name: 'Cadenas',
    stock: 15,
    unit: 'uds',
    minAlert: 3,
    restockAmount: 10,
  },
  cierre_iman: {
    id: 'cierre_iman',
    name: 'Cierres de imán',
    stock: 15,
    unit: 'uds',
    minAlert: 3,
    restockAmount: 10,
  },
  tela: {
    id: 'tela',
    name: 'Tela (cortes)',
    stock: 15,
    unit: 'cortes',
    minAlert: 3,
    restockAmount: 10,
  },
}

export const INITIAL_STATE = {
  orders: [],
  materials: DEFAULT_MATERIALS,
  products: DEFAULT_PRODUCTS,
  transactions: [],
  avatar: null,
  theme: {
    mode: 'auto',
    customEnabled: false,
    color1: '#f5f6fa',
    color2: '#ffffff',
    color3: '#5b5ce6',
  },
  pendingSync: false,
}
