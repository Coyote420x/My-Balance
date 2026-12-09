import { useMemo, useState } from 'react'
import { suctionClose } from '../lib/modalSuction'
import { recalculateQueue } from '../lib/scheduler'
import { formatCOP } from '../lib/storage'
import { formatDurationHours } from './DurationPicker'
import NumericInput from './NumericInput'
import OptionWheel from './OptionWheel'
import StepperInput from './StepperInput'

export default function QuoteModal({
  companyName,
  productsList = [],
  productsMap = {},
  activeOrders = [],
  workSchedule,
  getEffectiveUnitPrice,
  onOpenCatalog,
  onClose,
  notify,
}) {
  const brandTitle = String(companyName || '').trim() || 'My Balance'
  const [clientName, setClientName] = useState('')
  const [selectedProdId, setSelectedProdId] = useState(productsList[0]?.id || '')
  const [qty, setQty] = useState('1')
  const [cart, setCart] = useState([])
  const [estimatedDate, setEstimatedDate] = useState('')
  const [depositMode, setDepositMode] = useState('inversion') // 'inversion' | 'otro'
  const [customDeposit, setCustomDeposit] = useState('')

  const sortedProducts = useMemo(
    () => [...productsList].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es', { sensitivity: 'base' })),
    [productsList]
  )
  const selProd = sortedProducts.find((p) => p.id === (selectedProdId || sortedProducts[0]?.id))
  const qtyNum = Math.max(1, Math.floor(Number(qty) || 1))

  const itemsToQuote =
    cart.length > 0
      ? cart
      : selProd
      ? [{ productId: selProd.id, quantity: qtyNum }]
      : []

  const detailed = itemsToQuote
    .map((entry) => {
      const p = productsList.find((x) => x.id === entry.productId)
      if (!p) return null
      const q = Math.max(1, Math.floor(Number(entry.quantity) || 1))
      const { unitPrice, priceMode } = getEffectiveUnitPrice(p, q)
      const sub = unitPrice * q
      const inv = (Number(p.investmentCost) || 0) * q
      const unitHours = Number(p.durationHours) || 5
      const hours = unitHours * q
      return { productId: p.id, name: p.name, qty: q, unitPrice, sub, inv, unitHours, hours, priceMode }
    })
    .filter(Boolean)

  const total = detailed.reduce((sum, item) => sum + item.sub, 0)
  const totalInv = detailed.reduce((sum, item) => sum + item.inv, 0)
  const totalHours = detailed.reduce((sum, item) => sum + item.hours, 0)
  const rawDeposit = depositMode === 'inversion' ? totalInv : Math.max(0, Number(customDeposit) || 0)
  const requiredDeposit = Math.min(total, rawDeposit)
  const remainingBalance = Math.max(0, total - requiredDeposit)

  // Simular este pedido al final de la cola real de pedidos pendientes (respetando horario, descansos y festivos)
  const autoEstimatedIso = useMemo(() => {
    if (detailed.length === 0) return ''
    const maxQueue = activeOrders.reduce((m, o) => Math.max(m, o.queueIndex || 0), 0)
    const virtualOrder = {
      id: '__quote_sim__',
      productId: detailed[0].productId,
      quantity: detailed[0].qty,
      items: detailed.map((d) => ({
        productId: d.productId,
        quantity: d.qty,
        unitHours: d.unitHours,
      })),
      status: 'pendiente',
      queueIndex: maxQueue + 1,
      priority: false,
      createdAt: new Date().toISOString(),
    }
    const simulated = recalculateQueue([...activeOrders, virtualOrder], productsMap, workSchedule)
    const simResult = simulated.find((o) => o.id === '__quote_sim__')
    if (!simResult?.endAt) return ''
    const d = new Date(simResult.endAt)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }, [activeOrders, detailed, productsMap, workSchedule])

  const effectiveDateIso = estimatedDate || autoEstimatedIso
  const formattedEstimatedDate = effectiveDateIso
    ? new Date(`${effectiveDateIso}T12:00:00`).toLocaleDateString('es-CO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : ''

  const buildQuoteText = () => {
    const lines = [
      `Cotización · ${brandTitle}`,
      clientName.trim() ? `Cliente: ${clientName.trim()}` : null,
      '',
      ...detailed.map(
        (d) =>
          `• ${d.name} ×${d.qty}: ${formatCOP(d.sub)}${d.priceMode === 'wholesale' ? ' (al por mayor)' : d.priceMode === 'discount' ? ' (descuento)' : ''}`
      ),
      '',
      `Total estimado: ${formatCOP(total)}`,
      requiredDeposit > 0 ? `Abono para asegurar el pedido: ${formatCOP(requiredDeposit)}` : null,
      requiredDeposit > 0 && remainingBalance > 0 ? `Saldo restante: ${formatCOP(remainingBalance)}` : null,
      formattedEstimatedDate ? `Fecha estimada de entrega: ${formattedEstimatedDate}` : null,
    ].filter((l) => l !== null)
    return lines.join('\n')
  }

  const handleCopyQuote = async () => {
    const text = buildQuoteText()
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    notify('Cotización copiada para enviar al cliente')
  }

  const handleShareQuote = async () => {
    const text = buildQuoteText()
    if (navigator.share) {
      try {
        await navigator.share({ title: `Cotización ${brandTitle}`, text })
        return
      } catch {
        // cancelado
      }
    }
    handleCopyQuote()
  }

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        data-tour="modal-quote"
        style={{ maxWidth: 440, maxHeight: '88vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="card-title" style={{ marginBottom: 4 }}>Cotización rápida</h3>
        <div className="card-sub" style={{ marginBottom: 12 }}>
          Calcula y comparte precios sin descontar insumos ni agendar
        </div>

        {onOpenCatalog && (
          <button
            type="button"
            className="btn btn-outline"
            style={{
              width: '100%',
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
            onClick={onOpenCatalog}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Catálogo</span>
          </button>
        )}

        {productsList.length === 0 ? (
          <div className="muted" style={{ padding: '16px 0', textAlign: 'center' }}>
            Primero agrega productos en la sección <strong>Productos</strong>.
          </div>
        ) : (
          <>
            <label className="label" style={{ marginTop: 0 }}>Cliente (opcional)</label>
            <input
              className="input"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />

            <label className="label">Producto (A–Z)</label>
            <div className="option-wheel-box">
              <div className="option-wheel-box__bar" aria-hidden="true" />
              <OptionWheel
                items={sortedProducts.map((p) => `${p.name} · ${formatCOP(p.price)}`)}
                defaultSelected={Math.max(
                  0,
                  sortedProducts.findIndex((p) => p.id === (selectedProdId || sortedProducts[0]?.id))
                )}
                onChange={(_label, idx) => {
                  const chosen = sortedProducts[idx]
                  if (chosen) setSelectedProdId(chosen.id)
                }}
                fontSize={0.98}
                spacing={2.1}
                inset={18}
                textColor="var(--muted)"
                activeColor="var(--primary)"
              />
            </div>

            <label className="label">Cantidad</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <StepperInput value={qty} onChange={setQty} min={1} max={9999} />
              </div>
              {selProd && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ height: 38, marginTop: 4, whiteSpace: 'nowrap' }}
                  onClick={() => {
                    setCart((prev) => {
                      const idx = prev.findIndex((x) => x.productId === selProd.id)
                      if (idx >= 0) {
                        return prev.map((x, i) => (i === idx ? { ...x, quantity: x.quantity + qtyNum } : x))
                      }
                      return [...prev, { productId: selProd.id, quantity: qtyNum }]
                    })
                    setQty('1')
                  }}
                >
                  + Agregar otro
                </button>
              )}
            </div>

            {cart.length > 0 && (
              <div className="chip-box" style={{ marginTop: 8 }}>
                {cart.map((it, idx) => {
                  const p = productsList.find((x) => x.id === it.productId)
                  return (
                    <button
                      key={`${it.productId}_${idx}`}
                      type="button"
                      className="chip-option active"
                      style={{ padding: '4px 9px', fontSize: 11 }}
                      onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      {p?.name || 'Producto'} ×{it.quantity} ×
                    </button>
                  )
                })}
              </div>
            )}

            <label className="label">Abono para asegurar el pedido</label>
            <div className="chip-box">
              <button
                type="button"
                className={`chip-option ${depositMode === 'inversion' ? 'active' : ''}`}
                onClick={() => setDepositMode('inversion')}
              >
                Inversión ({formatCOP(totalInv)})
              </button>
              <button
                type="button"
                className={`chip-option ${depositMode === 'otro' ? 'active' : ''}`}
                onClick={() => setDepositMode('otro')}
              >
                Otro monto
              </button>
            </div>
            {depositMode === 'otro' && (
              <div style={{ marginTop: 6 }}>
                <NumericInput
                  prefix="$"
                  value={customDeposit}
                  onChange={setCustomDeposit}
                />
              </div>
            )}

            <label className="label">
              Fecha estimada de entrega ({estimatedDate ? 'personalizada' : `calculada con ${activeOrders.length} ${activeOrders.length === 1 ? 'pedido pendiente' : 'pedidos pendientes'}`})
            </label>
            <input
              type="date"
              className="input"
              value={effectiveDateIso}
              onChange={(e) => setEstimatedDate(e.target.value)}
            />

            <div className="color-row" style={{ marginTop: 12 }}>
              <div className="row-between" style={{ fontSize: 13 }}>
                <span className="muted">Total cotizado</span>
                <strong style={{ fontSize: 17, color: 'var(--primary)' }}>{formatCOP(total)}</strong>
              </div>
              {requiredDeposit > 0 && (
                <div className="row-between" style={{ fontSize: 12, marginTop: 4 }}>
                  <span className="muted">Abono para asegurar</span>
                  <strong style={{ color: 'var(--success-text)' }}>{formatCOP(requiredDeposit)}</strong>
                </div>
              )}
              {requiredDeposit > 0 && remainingBalance > 0 && (
                <div className="row-between" style={{ fontSize: 12, marginTop: 4 }}>
                  <span className="muted">Saldo restante</span>
                  <strong>{formatCOP(remainingBalance)}</strong>
                </div>
              )}
              {formattedEstimatedDate && (
                <div className="row-between" style={{ fontSize: 12, marginTop: 4 }}>
                  <span className="muted">Entrega estimada</span>
                  <strong style={{ textTransform: 'capitalize' }}>{formattedEstimatedDate}</strong>
                </div>
              )}
              <div className="row-between" style={{ fontSize: 11.5, marginTop: 4 }}>
                <span className="muted">Referencia interna</span>
                <span className="muted">{formatDurationHours(totalHours)} laborales</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={handleCopyQuote}>
                Copiar
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleShareQuote}>
                Compartir
              </button>
              <button type="button" className="btn btn-outline" onClick={(e) => suctionClose(e, onClose)}>
                Cerrar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
