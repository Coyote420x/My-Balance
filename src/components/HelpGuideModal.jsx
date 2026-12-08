import { useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'

const GUIDE_ITEMS = [
  {
    id: 'nav',
    title: '1. Menú flotante y Accesos rápidos',
    body: 'En el celular, La Casita (abajo a la derecha) despliega todas tus secciones ordenadas cerca de tu pulgar: Panel, Producción, Finanzas, Inventario, Productos, Configuración y Perfil. Encima tienes accesos directos a Nuevo Pedido y Cotización.',
  },
  {
    id: 'inv',
    title: '2. Inventario e Insumos',
    body: 'Crea aquí tus materiales con su stock actual, cantidad suficiente y paquete estándar de reposición. Al agendar pedidos los insumos se descuentan automáticamente y, si alguno baja del 30%, recibirás una alerta roja en pantalla, notificación y contador en el menú.',
  },
  {
    id: 'prod',
    title: '3. Productos, Mano de obra y Duplicado',
    body: 'Configura precio, valor de inversión, costo opcional de mano de obra, horas con minutos exactos (15/30/45m), descuentos, precio al por mayor y los insumos que consume cada producto. Puedes duplicar un producto con 1 toque para crear variantes rápidamente.',
  },
  {
    id: 'quote',
    title: '4. Cotización rápida, Catálogo PDF y QR',
    body: 'Arma cotizaciones con uno o varios productos para WhatsApp sin descontar insumos. Arriba dentro de Cotización tienes el botón Catálogo de productos para subir fotos, generar tu catálogo en PDF y compartir tu código QR público.',
  },
  {
    id: 'orders',
    title: '5. Agendar Pedidos y Clientes Recurrentes',
    body: 'Agrega varios productos en un mismo pedido, selecciona clientes frecuentes desde el directorio automático (con WhatsApp y código de país), registra el abono recibido y marca prioridad o fecha de inicio opcional.',
  },
  {
    id: 'schedule',
    title: '6. Cronograma Automático y Calendario',
    body: 'Visualiza tu cola de producción en Lista o diagrama Gantt respetando tu horario laboral y descansos (editables con el lápiz). En el Calendario ves festivos oficiales de tu país, entregas programadas y puedes guardar anotaciones diarias.',
  },
  {
    id: 'analytics',
    title: '7. Rendimiento Financiero y Rankings',
    body: 'Analiza tus ingresos acumulados por semana, mes o año. Toca la gráfica de Rendimiento Financiero, Productos más vendidos o Mejores clientes para ampliarlos a pantalla completa.',
  },
  {
    id: 'finance',
    title: '8. Finanzas, Mano de obra y Balance',
    body: 'Tu dinero se divide automáticamente entre Inversión Disponible, Mano de Obra y Ganancias Netas. Toca cualquier movimiento del historial para descargar o compartir su comprobante oficial, y en Producción exporta tu Balance completo en imagen ejecutiva o Excel (.csv).',
  },
  {
    id: 'config',
    title: '9. Temas, Complementos y Seguridad',
    body: 'Personaliza My Balance con temas Básicos, Premium o colores Custom, activa el complemento Al por mayor, gestiona notificaciones y protege el acceso con PIN de 4 dígitos o huella táctil.',
  },
]

const FAQ_ITEMS = [
  {
    id: 'faq-product-first',
    title: '¿Por qué no puedo crear un producto todavía?',
    body: 'Para que el inventario funcione automáticamente, primero debes agregar al menos un insumo en la sección Inventario. Luego podrás crear todos tus productos y asociar sus recetas.',
  },
  {
    id: 'faq-quote-stock',
    title: '¿Cotizar un pedido descuenta insumos o dinero?',
    body: 'No. La ventana de Cotización es solo informativa para calcular totales, abono sugerido y fecha estimada de entrega y enviarlos al cliente por WhatsApp sin tocar tu inventario ni tu caja.',
  },
  {
    id: 'faq-delete-order',
    title: '¿Qué pasa si elimino un pedido por error?',
    body: 'Al confirmar la eliminación, el pedido sale del cronograma/historial, se borran los pagos asociados a ese pedido y los insumos que se habían descontado se devuelven automáticamente a tu inventario.',
  },
  {
    id: 'faq-split',
    title: '¿Cómo se reparte el dinero entre Inversión, Mano de obra y Ganancias?',
    body: 'Cada abono o pago de pedido cubre primero el costo de inversión del producto, luego separa el valor de mano de obra (si lo configuraste) y el excedente suma a Ganancias Netas. En Finanzas puedes registrar egresos o ingresos manuales en cualquiera de las 3 cajas.',
  },
  {
    id: 'faq-offline',
    title: '¿Funciona sin internet? ¿Se pierden mis datos?',
    body: 'Sí, puedes usar My Balance sin conexión. Verás la etiqueta "En teléfono" arriba mientras trabajas offline, y apenas vuelva el internet se sincronizará automáticamente con tu cuenta en la nube ("Sincronizado").',
  },
  {
    id: 'faq-perms',
    title: '¿Por qué en Ajustes del celular solo sale el permiso de Notificaciones?',
    body: 'Porque My Balance funciona como aplicación web instalada (PWA). Android gestiona el almacenamiento interno y la galería de forma segura sin requerir permisos globales, mientras que las notificaciones sí crean su canal propio en el sistema.',
  },
  {
    id: 'faq-reset',
    title: '¿Qué hace la opción "Restablecer cuenta" en Configuración?',
    body: 'Borra todos los pedidos, movimientos financieros, insumos y productos para dejar tu cuenta completamente en cero. Es útil si hiciste pruebas y quieres empezar desde limpio, pero no se puede deshacer.',
  },
]

export default function HelpGuideModal({ onClose, onStartTutorial }) {
  const [section, setSection] = useState('guide') // 'guide' | 'faq'
  const [openId, setOpenId] = useState('nav')

  const list = section === 'guide' ? GUIDE_ITEMS : FAQ_ITEMS

  const handleToggle = (id) => {
    vibrateSoft(6)
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        style={{ maxWidth: 450, maxHeight: '88vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="card-title" style={{ marginBottom: 4 }}>Centro de Ayuda · My Balance</h3>
        <div className="card-sub" style={{ marginBottom: 12 }}>
          Toca cualquier tarjeta para desplegar su explicación
        </div>

        <div className="help-tabs" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`help-tab ${section === 'guide' ? 'active' : ''}`}
            onClick={() => {
              vibrateSoft(6)
              setSection('guide')
              setOpenId(null)
            }}
          >
            Guía ({GUIDE_ITEMS.length})
          </button>
          <button
            type="button"
            className={`help-tab ${section === 'faq' ? 'active' : ''}`}
            onClick={() => {
              vibrateSoft(6)
              setSection('faq')
              setOpenId(null)
            }}
          >
            Dudas frecuentes ({FAQ_ITEMS.length})
          </button>
        </div>

        <div className="help-accordion-list">
          {list.map((item) => {
            const isOpen = openId === item.id
            return (
              <div key={item.id} className={`help-acc-item ${isOpen ? 'open' : ''}`}>
                <button
                  type="button"
                  className="help-acc-trigger"
                  aria-expanded={isOpen}
                  onClick={() => handleToggle(item.id)}
                >
                  <span className="help-acc-title">{item.title}</span>
                  <svg
                    className="help-acc-chevron"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <div className="help-acc-panel">
                  <div className="help-acc-inner">
                    <p className="help-acc-body">{item.body}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={(e) =>
              suctionClose(e, () => {
                onClose()
                onStartTutorial()
              })
            }
          >
            Repetir tutorial guiado
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%' }}
            onClick={(e) => suctionClose(e, onClose)}
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  )
}
