import { useState } from 'react'
import './LandingProductPreview.css'

const VIEWS = [
  { id: 'pedidos', label: 'Pedidos', icon: '▤' },
  { id: 'finanzas', label: 'Finanzas', icon: '◉' },
  { id: 'inventario', label: 'Inventario', icon: '▦' },
  { id: 'agenda', label: 'Agenda', icon: '▣' },
]

const INITIAL_ORDERS = [
  { name: 'Bolso tejido Aurora', client: 'María Fernanda', date: 'Entrega · 18 jun', status: 'En producción', amount: 120000, paid: 60000 },
  { name: 'Set de 2 caminos de mesa', client: 'Laura Gómez', date: 'Entrega · 20 jun', status: 'Pendiente', amount: 86000, paid: 20000 },
]

const INITIAL_STOCK = [
  { name: 'Hilo algodón · crudo', detail: 'Insumo · por metros', qty: 18, unit: 'm', level: 'ok' },
  { name: 'Broche dorado', detail: 'Herraje · unidad', qty: 4, unit: 'u', level: 'low' },
  { name: 'Bolso tejido Aurora', detail: 'Producto terminado', qty: 7, unit: 'u', level: 'ok' },
]

const money = (value) => `$ ${new Intl.NumberFormat('es-CO').format(value)}`

export default function LandingProductPreview() {
  const [view, setView] = useState('pedidos')
  const [orders, setOrders] = useState(INITIAL_ORDERS)
  const [stock, setStock] = useState(INITIAL_STOCK)
  const [period, setPeriod] = useState('Esta semana')
  const [selectedDay, setSelectedDay] = useState(18)
  const [notice, setNotice] = useState('')

  const announce = (message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2200)
  }

  const nextOrderStatus = (index) => {
    setOrders((current) => current.map((order, i) => i === index
      ? { ...order, status: order.status === 'Pendiente' ? 'En producción' : 'Listo para entregar' }
      : order))
  }

  const changeStock = (index, amount) => {
    setStock((current) => current.map((item, i) => i === index
      ? { ...item, qty: Math.max(0, item.qty + amount), level: item.qty + amount <= 5 ? 'low' : 'ok' }
      : item))
  }

  return (
    <div className="lp-preview" aria-label="Vista interactiva de My Balance">
      <div className="lp-preview__topbar">
        <div className="lp-preview__brand"><span className="lp-preview__brand-mark">MB</span><span>My Balance</span></div>
        <div className="lp-preview__shop"><span className="lp-preview__online-dot" /> Mi emprendimiento <span aria-hidden="true">⌄</span></div>
        <button className="lp-preview__avatar" type="button" aria-label="Perfil de Natally" onClick={() => announce('Perfil de tu emprendimiento')}>N</button>
      </div>

      <div className="lp-preview__body">
        <aside className="lp-preview__sidebar" aria-label="Secciones de la app">
          <div className="lp-preview__side-label">TU NEGOCIO</div>
          {VIEWS.map((item) => (
            <button key={item.id} type="button" className={`lp-preview__nav ${view === item.id ? 'is-active' : ''}`} onClick={() => { setView(item.id); setNotice('') }}>
              <span className="lp-preview__nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
              {item.id === 'pedidos' && <span className="lp-preview__nav-count">2</span>}
            </button>
          ))}
          <div className="lp-preview__sidebar-note"><span>✦</span><div><strong>Todo en orden</strong><small>Tus datos están guardados</small></div></div>
        </aside>

        <main className="lp-preview__screen" key={view}>
          {view === 'pedidos' && (
            <>
              <div className="lp-preview__heading-row"><div><div className="lp-preview__eyebrow">JUEVES, 18 DE JUNIO</div><h3>Hola, Natally <span>✦</span></h3><p>Esto pasa hoy en tu negocio.</p></div><button type="button" className="lp-preview__primary" onClick={() => { setOrders((current) => [{ name: 'Nuevo pedido personalizado', client: 'Cliente nuevo', date: 'Entrega · 24 jun', status: 'Pendiente', amount: 95000, paid: 0 }, ...current]); announce('Pedido de ejemplo creado') }}>＋ Nuevo pedido</button></div>
              <div className="lp-preview__summary-row">
                <div className="lp-preview__summary"><span>Por cobrar</span><strong>{money(126000)}</strong><small className="lp-preview__positive">2 pedidos activos</small></div>
                <div className="lp-preview__summary"><span>Entregas próximas</span><strong>3 <small>esta semana</small></strong><small>Tu agenda está al día</small></div>
                <div className="lp-preview__summary"><span>Ganancia del mes</span><strong>{money(684000)}</strong><small className="lp-preview__positive">↗ Vas creciendo</small></div>
              </div>
              <div className="lp-preview__section-head"><div><h4>Pedidos recientes</h4><span>Da seguimiento sin perder ningún abono</span></div><button type="button" className="lp-preview__text-button" onClick={() => announce('Mostrando todos tus pedidos')}>Ver todos <span>→</span></button></div>
              <div className="lp-preview__order-list">{orders.slice(0, 3).map((order, index) => <article className="lp-preview__order" key={`${order.name}-${index}`}><div className="lp-preview__order-icon">{index === 0 ? '✳' : '◈'}</div><div className="lp-preview__order-main"><strong>{order.name}</strong><span>{order.client} · {order.date}</span></div><div className="lp-preview__order-money"><strong>{money(order.amount)}</strong><span>Abonado {money(order.paid)}</span></div><button type="button" className={`lp-preview__status ${order.status === 'Pendiente' ? 'is-pending' : ''}`} onClick={() => nextOrderStatus(index)}>{order.status}<span>⌄</span></button></article>)}</div>
            </>
          )}

          {view === 'finanzas' && (
            <>
              <div className="lp-preview__heading-row"><div><div className="lp-preview__eyebrow">TUS NÚMEROS, CLAROS</div><h3>Balance del negocio</h3><p>Cada peso tiene un destino.</p></div><div className="lp-preview__periods">{['Esta semana', 'Este mes'].map((item) => <button type="button" key={item} className={period === item ? 'is-selected' : ''} onClick={() => setPeriod(item)}>{item}</button>)}</div></div>
              <div className="lp-preview__finance-total"><div><span>Ingresos registrados</span><strong>{period === 'Este mes' ? money(2480000) : money(680000)}</strong></div><div className="lp-preview__finance-chart" aria-label="Gráfica de ingresos"><i style={{ height: '40%' }} /><i style={{ height: '62%' }} /><i style={{ height: '48%' }} /><i style={{ height: '80%' }} /><i style={{ height: '56%' }} /><i style={{ height: '100%' }} /><i style={{ height: '72%' }} /></div></div>
              <div className="lp-preview__section-head"><div><h4>Repartido en tus 3 cajas</h4><span>La ganancia queda separada del dinero para producir</span></div></div>
              <div className="lp-preview__money-cards"><div><span className="lp-preview__money-icon is-blue">↻</span><small>Inversión</small><strong>{money(840000)}</strong><em>Capital para materiales</em></div><div><span className="lp-preview__money-icon is-amber">⌁</span><small>Mano de obra</small><strong>{money(520000)}</strong><em>Pago por tu trabajo</em></div><div><span className="lp-preview__money-icon is-green">↗</span><small>Ganancia</small><strong>{money(1120000)}</strong><em>Utilidad para ti</em></div></div>
            </>
          )}

          {view === 'inventario' && (
            <>
              <div className="lp-preview__heading-row"><div><div className="lp-preview__eyebrow">STOCK BAJO CONTROL</div><h3>Inventario</h3><p>Actualiza tus existencias al momento.</p></div><button type="button" className="lp-preview__primary" onClick={() => { setStock((current) => [{ name: 'Nuevo material', detail: 'Insumo · unidad', qty: 1, unit: 'u', level: 'low' }, ...current]); announce('Material agregado al inventario') }}>＋ Agregar ítem</button></div>
              <div className="lp-preview__stock-alert"><span>!</span><div><strong>Un material necesita atención</strong><small>Recibirás una alerta cuando un insumo llegue al 30%.</small></div><button type="button" onClick={() => announce('Alerta de stock revisada')}>Revisar</button></div>
              <div className="lp-preview__section-head"><div><h4>Productos y materiales</h4><span>Controla lo que tienes antes de aceptar otro pedido</span></div><button type="button" className="lp-preview__text-button" onClick={() => announce('Inventario actualizado')}>Actualizar ↻</button></div>
              <div className="lp-preview__stock-list">{stock.slice(0, 4).map((item, index) => <div className="lp-preview__stock" key={`${item.name}-${index}`}><span className="lp-preview__stock-art">{index % 2 === 0 ? '▧' : '◇'}</span><div className="lp-preview__stock-name"><strong>{item.name}</strong><small>{item.detail}</small></div><span className={`lp-preview__stock-level ${item.level === 'low' ? 'is-low' : ''}`}><i />{item.level === 'low' ? 'Stock bajo' : 'Disponible'}</span><div className="lp-preview__stock-adjust"><button type="button" aria-label={`Restar ${item.name}`} onClick={() => changeStock(index, -1)}>−</button><strong>{item.qty} <small>{item.unit}</small></strong><button type="button" aria-label={`Sumar ${item.name}`} onClick={() => changeStock(index, 1)}>＋</button></div></div>)}</div>
            </>
          )}

          {view === 'agenda' && (
            <>
              <div className="lp-preview__heading-row"><div><div className="lp-preview__eyebrow">PLANIFICA SIN PROMETER DE MÁS</div><h3>Agenda de producción</h3><p>Fechas calculadas según tus tiempos de trabajo.</p></div><button type="button" className="lp-preview__primary" onClick={() => announce('Puedes organizar un nuevo pedido desde Pedidos')}>＋ Agendar pedido</button></div>
              <div className="lp-preview__calendar"><div className="lp-preview__calendar-head"><div><strong>Junio 2026</strong><small>3 entregas programadas</small></div><div><button type="button" aria-label="Semana anterior" onClick={() => setSelectedDay((day) => Math.max(16, day - 1))}>‹</button><button type="button" aria-label="Semana siguiente" onClick={() => setSelectedDay((day) => Math.min(23, day + 1))}>›</button></div></div><div className="lp-preview__days">{['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((day, i) => <button type="button" key={day} onClick={() => setSelectedDay(16 + i)} className={selectedDay === 16 + i ? 'is-selected' : ''}><small>{day}</small><strong>{16 + i}</strong>{[18, 20, 22].includes(16 + i) && <i />}</button>)}</div></div>
              <div className="lp-preview__section-head"><div><h4>Entregas de la semana</h4><span>Jueves 19 de junio · 5 horas productivas disponibles</span></div></div>
              <div className="lp-preview__agenda-item"><span className="lp-preview__agenda-time">9:00</span><span className="lp-preview__agenda-bar" /><div><strong>Terminar bolso Aurora</strong><small>María Fernanda · 2 h de trabajo</small></div><span className="lp-preview__agenda-tag">En proceso</span></div>
              <div className="lp-preview__agenda-item"><span className="lp-preview__agenda-time">13:30</span><span className="lp-preview__agenda-bar is-lilac" /><div><strong>Preparar set de mesa</strong><small>Laura Gómez · 1.5 h de trabajo</small></div><span className="lp-preview__agenda-tag is-lilac">Pendiente</span></div>
            </>
          )}
          {notice && <div className="lp-preview__toast" role="status">✓ {notice}</div>}
        </main>
      </div>
      <div className="lp-preview__footer"><span><i /> Vista de demostración</span><span>Diseñada para llevar tus cuentas con claridad <b>✦</b></span></div>
    </div>
  )
}
