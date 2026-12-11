import { useMemo, useState } from 'react'
import Carousel from './Carousel'
import Dock from './Dock'
import './LandingProductPreview.css'

const sections = [
  { id: 'panel', label: 'Panel', glyph: 'panel' },
  { id: 'produccion', label: 'Producción', glyph: 'prod' },
  { id: 'finanzas', label: 'Finanzas', glyph: 'fin' },
  { id: 'inventario', label: 'Inventario', glyph: 'inv' },
  { id: 'productos', label: 'Productos', glyph: 'prod2' },
]

function SectionIcon({ name }) {
  const common = { viewBox:'0 0 24 24', width:24, height:24, fill:'none', stroke:'currentColor', strokeWidth:2, strokeLinecap:'round', strokeLinejoin:'round' }
  if (name === 'panel') return <svg {...common}><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>
  if (name === 'prod') return <svg {...common}><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
  if (name === 'fin') return <svg {...common}><line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
  if (name === 'inv') return <svg {...common}><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.73Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>
  return <svg {...common}><path d="M12 3l1.9 3.9L18 8.8l-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.1-1.9z"/></svg>
}

function Screen({ section }) {
  const headings = {
    panel: ['Panel', 'Empresa · My Balance'],
    produccion: ['Producción', 'Pedidos Entregados · Historial de entregas y balance de la empresa'],
    finanzas: ['Finanzas', 'Tus cajas financieras y movimientos'],
    inventario: ['Inventario', 'Inventario de Productos · Inventario de Insumos'],
    productos: ['Productos', 'Catálogo de Productos · Toca un producto para editarlo'],
  }
  return <div className="mb-screen">
    <header className="mb-screen__top"><div><b>{headings[section][0]}</b><small>{headings[section][1]}</small></div><span className="mb-screen__sync">● Sincronizado</span></header>
    {section === 'panel' && <><div className="kpi-grid mb-screen__kpis">{[['Inversión Disponible','Capital','$ 420.500'],['Mano de Obra','Equipo','$ 185.000'],['Ganancias Netas','Utilidad','$ 1.480.000'],['Por Cobrar','Pendiente','$ 98.000'],['Pedidos en Cola','Activos','5 Pedidos']].map(([a,b,c])=><div className="kpi-card" key={a}><div className="kpi-top"><span>{a}</span><span className="badge badge-neutral">{b}</span></div><div className="kpi-val">{c}</div></div>)}</div><div className="card"><h3 className="card-title">Cronograma de Producción</h3><div className="card-sub">Pedidos activos organizados por fecha de entrega</div><div className="mb-screen__rows">{[['Bolso tejido Aurora','María Fernanda','En producción'],['Set de caminos de mesa','Laura Gómez','Pendiente'],['Torta personalizada','Diana Rojas','En producción']].map(([a,b,c])=><div className="mb-screen__row" key={a}><b>{a}</b><span>{b}</span><i>{c}</i></div>)}</div></div></>}
    {section === 'produccion' && <div className="card"><div className="row-between"><div><h3 className="card-title">Pedidos Entregados (3)</h3><div className="card-sub">Historial de entregas y balance de la empresa</div></div><button className="btn btn-primary btn-sm">Exportar balance</button></div><div className="mb-screen__rows">{[['Camila Torres','Bolso tejido · 2 uds','$ 240.000'],['Laura Gómez','Camino de mesa','$ 86.000'],['Diana Rojas','Torta personalizada','$ 95.000']].map(([a,b,c])=><div className="mb-screen__row" key={a}><b>{a} — {b}</b><span>{c}</span><i className="badge badge-success">Entregado</i></div>)}</div></div>}
    {section === 'finanzas' && <><div className="kpi-grid mb-screen__kpis">{[['Inversión Disponible','$ 420.500'],['Mano de Obra','$ 185.000'],['Ganancias Netas','$ 1.480.000']].map(([a,b])=><div className="kpi-card" key={a}><div className="kpi-top"><span>{a}</span></div><div className="kpi-val">{b}</div><div className="muted">Transferencia · Efectivo</div></div>)}</div><div className="finanzas-desktop-split"><div className="card"><h3 className="card-title">Registrar Ingreso o Egreso</h3><label className="label">Tipo</label><div className="chip-box"><button className="chip-option">Egreso</button><button className="chip-option active">Ingreso</button><button className="chip-option">Abono</button></div><label className="label">Caja</label><div className="chip-box"><button className="chip-option active">Inversión</button><button className="chip-option">Mano de obra</button><button className="chip-option">Ganancia</button></div><label className="label">Medio</label><div className="chip-box"><button className="chip-option active">Transferencia</button><button className="chip-option">Efectivo</button></div></div><div className="card"><h3 className="card-title">Historial de Movimientos</h3><div className="mb-screen__rows"><div className="mb-screen__row"><b>Abono · Bolso tejido</b><i>+ $ 60.000</i></div><div className="mb-screen__row"><b>Compra de materiales</b><i>− $ 38.500</i></div></div></div></div></>}
    {section === 'inventario' && <div className="card"><h3 className="card-title">Inventario de Productos</h3><div className="card-sub">Control de existencias y materiales</div><div className="mb-screen__rows">{[['Hilo algodón crudo','Insumos · 18 m','Disponible'],['Broche dorado','Insumos · 4 unidades','Stock bajo'],['Bolso tejido Aurora','Producto · 7 unidades','Disponible']].map(([a,b,c])=><div className="mb-screen__row" key={a}><b>{a}</b><span>{b}</span><i>{c}</i></div>)}</div></div>}
    {section === 'productos' && <div className="card"><div className="row-between"><div><h3 className="card-title">Catálogo de Productos</h3><div className="card-sub">Toca un producto para editarlo</div></div><button className="btn btn-primary btn-sm">＋ Agregar producto</button></div><div className="mb-screen__products">{[['Bolso tejido Aurora','$ 120.000'],['Torta personalizada','$ 95.000'],['Set de caminos de mesa','$ 86.000']].map(([a,b],i)=><div className="card mb-screen__product" key={a}><span className="mb-screen__product-art">{['◈','✿','▧'][i]}</span><b>{a}</b><strong>{b}</strong><small>Precio de venta</small></div>)}</div></div>}
  </div>
}

export default function LandingProductPreview() {
  const [active, setActive] = useState(0)
  const slides = useMemo(() => sections.map((section) => <Screen key={section.id} section={section.id} />), [])
  const dockItems = sections.map((section,index) => ({ icon: <span className="mb-dock-icon"><SectionIcon name={section.glyph} /></span>, label: section.label, active: active === index, onClick: () => setActive(index) }))
  return <div className="lp-preview lp-preview--real">
    <div className="lp-preview__brandbar"><img src="/logo.png" alt=""/><b>My Balance</b><span>Finanzas y Negocios</span></div>
    <Carousel items={slides} activeIndex={active} clickToNavigate={false} draggable={false} baseWidth={900} aspectRatio={1.42} effect="tilt" indicator="none" frame arrows={false} loop={false} autoplay={false} pauseOnHover={false} theme="light" style={{ width:'100%' }} />
    <div className="lp-preview__dock"><Dock items={dockItems} baseItemSize={48} magnification={64} panelHeight={68} theme="dark" showLabels /></div>
  </div>
}
