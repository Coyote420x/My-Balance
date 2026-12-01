import { useState } from 'react'
import { suctionClose } from '../lib/modalSuction'
import { formatCOP } from '../lib/storage'
import { formatDurationHours } from './DurationPicker'
import NumericInput from './NumericInput'
import StepperInput from './StepperInput'

export default function QuoteModal({
  companyName,
  productsList = [],
  getEffectiveUnitPrice,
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

  const formattedEstimatedDate = estimatedDate
    ? new Date(`${estimatedDate}T12:00:00`).toLocaleDateString('es-CO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : ''

  const selProd = productsList.find((p) => p.id === (selectedProdId || productsList[0]?.id))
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
      const hours = (Number(p.durationHours) || 5) * q
      return { name: p.name, qty: q, unitPrice, sub, inv, hours, priceMode }
    })
    .filter(Boolean)

  const total = detailed.reduce((sum, item) => sum + item.sub, 0)
  const totalInv = detailed.reduce((sum, item) => sum + item.inv, 0)
  const totalHours = detailed.reduce((sum, item) => sum + item.hours, 0)
  const rawDeposit = depositMode === 'inversion' ? totalInv : Math.max(0, Number(customDeposit) || 0)
  const requiredDeposit = Math.min(total, rawDeposit)
  const remainingBalance = Math.max(0, total - requiredDeposit)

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

            <label className="label">Producto</label>
            <div className="chip-box">
              {productsList.map((p) => {
                const isActive = (selectedProdId || productsList[0]?.id) === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`chip-option ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedProdId(p.id)}
                  >
                    {p.name} · {formatCOP(p.price)}
                  </button>
                )
              })}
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

            <label className="label">Fecha estimada de entrega (opcional)</label>
            <input
              type="date"
              className="input"
              value={estimatedDate}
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
