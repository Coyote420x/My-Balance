import { useMemo, useState } from 'react'
import Carousel from './Carousel'
import Dock from './Dock'
import './LandingProductPreview.css'

const sections = [
  { id: 'panel', label: 'Panel', icon: 'panel' },
  { id: 'produccion', label: 'Producción', icon: 'prod' },
  { id: 'finanzas', label: 'Finanzas', icon: 'fin' },
  { id: 'inventario', label: 'Inventario', icon: 'inv' },
  { id: 'productos', label: 'Productos', icon: 'prod2' },
]
const products = [
  { name: 'Bolso Aurora', price: 120000, investment: 42000, labor: 28000, profit: 50000, hours: 2, recipe: '2 m Hilo de algodón, 1 Broche magnético, 1 Correa de cuero' },
  { name: 'Bolso Luna', price: 95000, investment: 35000, labor: 20000, profit: 40000, hours: 1.5, recipe: '1 m Hilo de algodón, 1 Broche magnético' },
  { name: 'Bolso Siena', price: 150000, investment: 55000, labor: 35000, profit: 60000, hours: 3, recipe: '3 m Hilo de algodón, 1 Correa de cuero' },
]
const stock = [
  { name: 'Hilo de algodón', current: 40, sufficient: 40, unit: 'm', pct: 100, restock: '+10 m' },
  { name: 'Broche magnético', current: 6, sufficient: 10, unit: 'uds', pct: 60, restock: '+5 uds' },
  { name: 'Correa de cuero', current: 2, sufficient: 10, unit: 'uds', pct: 20, restock: '+5 uds' },
]
const money = value => `$ ${new Intl.NumberFormat('es-CO').format(value)}`

// The same SVG paths used by the app's navigation in App.jsx.
function SectionIcon({ name }) {
  const props = { viewBox: '0 0 24 24', width: 23, height: 23, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
  if (name === 'panel') return <svg {...props}><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>
  if (name === 'prod') return <svg {...props}><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
  if (name === 'fin') return <svg {...props}><line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
  if (name === 'inv') return <svg {...props}><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.73Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>
  return <svg {...props}><path d="M12 3l1.9 3.9L18 8.8l-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.1-1.9z"/></svg>
}

function CrownIcon() {
  return <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>
}
function HelpIcon() {
  return <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
}
function PencilIcon() {
  return <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
}
function BoltIcon() {
  return <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
}
function CopyIcon() {
  return <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
}
function CheckIcon() {
  return <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
}

function VisualButton({ children, green = false }) { return <span className={`mbd-button${green ? ' green' : ''}`}>{children}</span> }
function Heading({ title }) { return <header className="mbd-top"><div><b>{title}</b><small>Empresa · Atelier Aurora</small></div><div className="mbd-actions"><span className="mbd-pro"><CrownIcon/>Pro</span><VisualButton>Cotizar</VisualButton><VisualButton green>Nuevo Pedido</VisualButton><span className="mbd-help"><HelpIcon/></span></div></header> }
function CardTitle({ title, sub, action }) { return <div className="mbd-card-title"><div><h3>{title}</h3>{sub && <small>{sub}</small>}</div>{action}</div> }
function Kpi({ label, value, badge, variant = '' }) { return <div className="mbd-kpi"><div><span>{label}</span>{badge && <em className={`mbd-tag ${variant}`}>{badge}</em>}</div><strong className={variant === 'success' ? 'success' : ''}>{value}</strong></div> }

function Panel() {
  return <><div className="mbd-kpis five"><Kpi label="Inversión Disponible" value={money(132000)} badge="Capital" variant="success"/><Kpi label="Mano de Obra" value={money(83000)} badge="Equipo"/><Kpi label="Ganancias Netas" value={money(150000)} badge="Utilidad" variant="success"/><Kpi label="Por Cobrar" value={money(60000)} badge="Pendiente" variant="warning"/><Kpi label="Pedidos en Cola" value="1 Pedido" badge="Activos"/></div>
    <section className="mbd-card mbd-timeline"><CardTitle title="Cronograma Automático de Producción" sub="Horario 8:30 a. m.–12:30 p. m. y 2:00 p. m.–5:00 p. m." action={<div className="mbd-controls"><span className="chosen">Lista</span><span>Gantt</span><span className="mbd-icon-btn"><PencilIcon/></span></div>}/><div className="mbd-order"><div className="mbd-order-dot"/><div><strong>Sara — Bolso Aurora</strong><p><b>Duración</b> 2 h</p><p><b>Insumos</b> 2 m Hilo de algodón, 1 Broche magnético, 1 Correa de cuero</p><p><b>Fecha de inicio</b> lun, 14 de dic, 8:30 a. m.</p><p><b>Fecha de entrega</b> lun, 14 de dic, 10:30 a. m.</p><div className="mbd-actions"><VisualButton>Reprogramar inicio</VisualButton><VisualButton>Cobrar {money(60000)}</VisualButton><VisualButton green>Entregado <CheckIcon/></VisualButton></div></div><div className="mbd-order-status"><span className="mbd-icon-btn"><BoltIcon/></span><em className="mbd-tag success">En proceso</em><span className="mbd-delete">−</span></div></div></section>
    <div className="mbd-panel-grid"><section className="mbd-card mbd-calendar"><CardTitle title="Calendario y Anotaciones" sub="Festivos de Colombia, pedidos y notas"/><div className="mbd-month"><span>Colombia</span><span>‹</span><b>Diciembre 2026</b><span>›</span></div><div className="mbd-days">{['Lu','Ma','Mi','Ju','Vi','Sá','Do'].map(day=><b key={day}>{day}</b>)}<i aria-hidden="true"/>{Array.from({length:31},(_,i)=>i+1).map(day=><span key={day} className={day === 14 ? 'selected' : [1,8,25].includes(day) ? 'holiday' : [5,6,12,13,19,20,26,27].includes(day) ? 'off' : ''}>{day}</span>)}</div><small className="mbd-legend">▢ Laboral　▢ Día libre　▢ Festivo</small><div className="mbd-note"><b>Anotaciones del 2026-12-14</b><small>Preparar entrega del Bolso Aurora.</small></div></section><section className="mbd-card mbd-analytics"><CardTitle title="Rendimiento Financiero" sub={`Ingresos acumulados ${money(365000)} · tendencia positiva`} action={<span className="mbd-choice selected">Semanal</span>}/><div className="mbd-chart"><svg viewBox="0 0 500 165" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mbd-chart-fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#39cb8f" stopOpacity=".35"/><stop offset="1" stopColor="#39cb8f" stopOpacity="0"/></linearGradient></defs><path d="M20 145 L110 145 L200 115 L290 62 L380 94 L480 32 L480 165 L20 165Z" fill="url(#mbd-chart-fill)"/><path d="M20 145 L110 145 L200 115 L290 62 L380 94 L480 32" fill="none" stroke="#20a57c" strokeWidth="3"/>{[[20,145],[110,145],[200,115],[290,62],[380,94],[480,32]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="5" fill="#f1fbf7" stroke="#20a57c" strokeWidth="3"/>)}</svg></div><div className="mbd-analytics-bottom"><div><b>Productos más vendidos</b>{products.map(p=><p key={p.name}>{p.name}<span>{money(p.price)}</span></p>)}</div><div><b>Mejores clientes</b><p>Valentina<span>2 pedidos</span></p><p>Lucía<span>1 pedido</span></p></div></div></section></div></>
}

function Production() { return <section className="mbd-card mbd-list-card"><CardTitle title="Pedidos Entregados (3)" sub="Historial de entregas y balance de la empresa" action={<VisualButton green>Exportar balance</VisualButton>}/>{[['Valentina',products[1],'vie, 11 de dic, 6:30 p. m.'],['Lucía',products[2],'mié, 9 de dic, 10:45 a. m.'],['Valentina',products[1],'mar, 8 de dic, 3:20 p. m.']].map(([name,p,date],i)=><div className="mbd-list-row" key={i}><div><strong>{name}</strong> — {p.name}<small>Entregado: {date} · {money(p.price)}</small></div><em className="mbd-tag success">Entregado</em><span className="mbd-delete">−</span></div>)}</section> }
function Choice({ label, options, selected = 0 }) { return <div className="mbd-choice-block"><small>{label}</small><div>{options.map((option,i)=><span className={i === selected ? 'selected' : ''} key={option}>{option}</span>)}</div></div> }
function Finance() { return <><div className="mbd-kpis three"><Kpi label="Inversión Disponible" value={money(132000)}/><Kpi label="Mano de Obra" value={money(83000)}/><Kpi label="Ganancias Netas" value={money(150000)} variant="success"/></div><div className="mbd-finance-grid"><section className="mbd-card"><CardTitle title="Registrar Ingreso o Egreso"/><Choice label="Tipo" options={['Egreso','Ingreso','Abono']} selected={1}/><Choice label="Caja" options={['Inversión','Mano de obra','Ganancia']}/><Choice label="Medio" options={['Transferencia','Efectivo']}/><small className="mbd-field-label">Monto</small><div className="mbd-field">$</div><small className="mbd-field-label">Concepto</small><div className="mbd-field"/><div className="mbd-save">Guardar movimiento</div></section><section className="mbd-card"><CardTitle title="Historial de Movimientos" sub="Toca uno para ver comprobante"/><div className="mbd-field">Buscar por referencia...</div>{[['Pago · Bolso Luna — Valentina',95000],['Pago · Bolso Siena — Lucía',150000],['Abono · Bolso Aurora — Sara',60000]].map(([label,amount])=><div className="mbd-transaction" key={label}><strong>{label}</strong><b>+ {money(amount)}</b></div>)}</section></div></> }
function Inventory() { return <section className="mbd-card mbd-list-card"><CardTitle title="Inventario de Insumos" sub="Toca un insumo para editarlo o reponer stock" action={<VisualButton green>+ Agregar insumo</VisualButton>}/>{stock.map(item=><div className="mbd-stock" key={item.name}><div className="mbd-stock-top"><strong>{item.name}</strong><div><em className={`mbd-tag ${item.pct === 100 ? 'success' : item.pct === 60 ? 'warning' : 'danger'}`}>{item.pct === 100 ? 'Stock óptimo' : item.pct === 60 ? 'Stock medio' : 'Stock bajo'} ({item.pct}%)</em><span className="mbd-delete">−</span></div></div><div className="mbd-progress"><span style={{width:`${item.pct}%`,background:item.pct === 100 ? '#08765a' : item.pct === 60 ? '#f4a62b' : '#e45050'}}/></div><div className="mbd-stock-bottom"><small>Actual <b>{item.current} {item.unit}</b> / Suficiente {item.sufficient} {item.unit}</small><div><VisualButton>Reponer {item.restock}</VisualButton><VisualButton green>+</VisualButton></div></div></div>)}</section> }
function Products() { return <section className="mbd-card mbd-list-card"><CardTitle title="Catálogo de Productos" sub="Toca un producto para editarlo" action={<VisualButton green>+ Agregar producto</VisualButton>}/>{products.map(p=><div className="mbd-product" key={p.name}><div className="mbd-product-top"><strong>{p.name}</strong><div><em className="mbd-tag success">{p.hours}h productivas</em><span className="mbd-icon-btn"><CopyIcon/></span><span className="mbd-delete">−</span></div></div><p>Precio <b>{money(p.price)}</b> · Inversión <b>{money(p.investment)}</b> · Mano de obra <b>{money(p.labor)}</b> · Ganancia <b>{money(p.profit)}</b></p><p>Insumos {p.recipe}</p></div>)}</section> }
function DemoScreen({ section }) { return <div className="mbd-screen" aria-label={`Vista de demostración de ${section.label}`}><Heading title={section.label}/><div className="mbd-content">{section.id === 'panel' && <Panel/>}{section.id === 'produccion' && <Production/>}{section.id === 'finanzas' && <Finance/>}{section.id === 'inventario' && <Inventory/>}{section.id === 'productos' && <Products/>}</div></div> }

export default function LandingProductPreview({ onSectionChange }) {
  const [active, setActive] = useState(0)
  const slides = useMemo(() => sections.map(section => <DemoScreen key={section.id} section={section}/>), [])
  const dockItems = sections.map((section,index) => ({ icon: <SectionIcon name={section.icon}/>, label: section.label, active: active === index, onClick: () => { setActive(index); onSectionChange?.(index) } }))
  return <div className="mbd"><div className="mbd-carousel"><Carousel items={slides} activeIndex={active} clickToNavigate={false} draggable={false} baseWidth={1160} aspectRatio={1.62} effect="tilt" indicator="none" frame theme="light" arrows={false} loop={false} autoplay={false} pauseOnHover={false} edgeFade={false} style={{width:'100%'}}/></div><div className="mbd-dock"><Dock items={dockItems} baseItemSize={48} magnification={66} panelHeight={68} theme="dark" showLabels/></div></div>
}
