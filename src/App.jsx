import { useEffect, useMemo, useState } from 'react'
import { formatDateTime, recalculateQueue } from './lib/scheduler'
import { formatCOP, loadLocalState, saveLocalState, syncStateToCloud } from './lib/storage'

export default function App() {
  const [state, setState] = useState(() => loadLocalState())
  const [tab, setTab] = useState('pedidos')
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [rescheduleId, setRescheduleId] = useState(null)
  const [rescheduleValue, setRescheduleValue] = useState('')
  const [toast, setToast] = useState('')

  // Form nuevo pedido
  const [clientName, setClientName] = useState('')
  const [productId, setProductId] = useState('strap')
  const [deposit, setDeposit] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cuenta')
  const [notes, setNotes] = useState('')

  // Form movimiento financiero manual
  const [txType, setTxType] = useState('egreso')
  const [txBucket, setTxBucket] = useState('inversion')
  const [txMethod, setTxMethod] = useState('cuenta')
  const [txAmount, setTxAmount] = useState('')
  const [txDesc, setTxDesc] = useState('')

  const notify = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  // Guardar local + intentar sincronizar en la nube
  useEffect(() => {
    saveLocalState(state)
    if (state.pendingSync && navigator.onLine) {
      syncStateToCloud(state).then((ok) => {
        if (ok) {
          setState((prev) => ({ ...prev, pendingSync: false }))
        }
      })
    }
  }, [state])

  useEffect(() => {
    const onOnline = () => {
      setState((prev) => {
        if (!prev.pendingSync) return prev
        syncStateToCloud(prev).then((ok) => {
          if (ok) setState((p) => ({ ...p, pendingSync: false }))
        })
        return prev
      })
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  // Alertas de inventario
  const lowMaterials = useMemo(() => {
    return Object.values(state.materials).filter((m) => m.stock <= m.minAlert)
  }, [state.materials])

  // Cálculo de saldos financieros
  const balances = useMemo(() => {
    const res = {
      inversionCuenta: 0,
      inversionEfectivo: 0,
      gananciaCuenta: 0,
      gananciaEfectivo: 0,
    }
    for (const tx of state.transactions) {
      const sign = tx.type === 'ingreso' ? 1 : -1
      if (tx.bucket === 'inversion') {
        if (tx.method === 'cuenta') res.inversionCuenta += sign * tx.amount
        else res.inversionEfectivo += sign * tx.amount
      } else {
        if (tx.method === 'cuenta') res.gananciaCuenta += sign * tx.amount
        else res.gananciaEfectivo += sign * tx.amount
      }
    }
    return res
  }, [state.transactions])

  // Crear pedido nuevo
  const handleCreateOrder = (e) => {
    e.preventDefault()
    const product = state.products[productId]
    if (!clientName.trim() || !product) return

    const total = Number(product.price)
    const paid = Math.min(total, Math.max(0, Number(deposit) || 0))
    const invTarget = Number(product.investmentCost)

    // Separar pago inicial en Inversión primero, luego Ganancia
    const newTxs = []
    if (paid > 0) {
      const toInv = Math.min(paid, invTarget)
      const toGain = paid - toInv
      const nowIso = new Date().toISOString()
      if (toInv > 0) {
        newTxs.push({
          id: `tx_${Date.now()}_inv`,
          date: nowIso,
          type: 'ingreso',
          bucket: 'inversion',
          method: paymentMethod,
          amount: toInv,
          desc: `Abono inversión: ${product.name} (${clientName.trim()})`,
        })
      }
      if (toGain > 0) {
        newTxs.push({
          id: `tx_${Date.now()}_gan`,
          date: nowIso,
          type: 'ingreso',
          bucket: 'ganancia',
          method: paymentMethod,
          amount: toGain,
          desc: `Abono ganancia: ${product.name} (${clientName.trim()})`,
        })
      }
    }

    // Descontar materiales según receta
    const updatedMaterials = { ...state.materials }
    for (const [matId, qty] of Object.entries(product.recipe || {})) {
      if (updatedMaterials[matId]) {
        updatedMaterials[matId] = {
          ...updatedMaterials[matId],
          stock: Math.max(0, updatedMaterials[matId].stock - qty),
        }
      }
    }

    const maxQueue = state.orders.reduce((m, o) => Math.max(m, o.queueIndex || 0), 0)
    const newOrder = {
      id: `ord_${Date.now()}`,
      clientName: clientName.trim(),
      productId,
      productName: product.name,
      totalPrice: total,
      investmentCost: invTarget,
      paidAmount: paid,
      status: 'pendiente',
      queueIndex: maxQueue + 1,
      manualStartAt: null,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    }

    const nextOrders = recalculateQueue([...state.orders, newOrder], state.products)
    setState((prev) => ({
      ...prev,
      orders: nextOrders,
      materials: updatedMaterials,
      transactions: [...newTxs, ...prev.transactions],
      pendingSync: true,
    }))

    setClientName('')
    setDeposit('')
    setNotes('')
    setShowNewOrder(false)
    notify('Pedido agendado y materiales descontados')
  }

  // Reprogramar fecha/hora de inicio
  const handleSaveReschedule = (orderId) => {
    if (!rescheduleValue) return
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, manualStartAt: new Date(rescheduleValue).toISOString() } : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products),
      pendingSync: true,
    }))
    setRescheduleId(null)
    notify('Cola recalculada desde la nueva fecha')
  }

  // Completar pago pendiente y/o marcar entregado
  const handleCompletePayment = (order, method = 'cuenta') => {
    const remaining = order.totalPrice - order.paidAmount
    if (remaining <= 0) return

    const invAlreadyCovered = Math.min(order.paidAmount, order.investmentCost)
    const invRemaining = Math.max(0, order.investmentCost - invAlreadyCovered)
    const toInv = Math.min(remaining, invRemaining)
    const toGain = remaining - toInv
    const nowIso = new Date().toISOString()

    const newTxs = []
    if (toInv > 0) {
      newTxs.push({
        id: `tx_${Date.now()}_inv2`,
        date: nowIso,
        type: 'ingreso',
        bucket: 'inversion',
        method,
        amount: toInv,
        desc: `Saldo inversión: ${order.productName} (${order.clientName})`,
      })
    }
    if (toGain > 0) {
      newTxs.push({
        id: `tx_${Date.now()}_gan2`,
        date: nowIso,
        type: 'ingreso',
        bucket: 'ganancia',
        method,
        amount: toGain,
        desc: `Saldo ganancia: ${order.productName} (${order.clientName})`,
      })
    }

    const updatedOrders = state.orders.map((o) =>
      o.id === order.id ? { ...o, paidAmount: o.totalPrice } : o
    )

    setState((prev) => ({
      ...prev,
      orders: updatedOrders,
      transactions: [...newTxs, ...prev.transactions],
      pendingSync: true,
    }))
    notify('Pago completado y separado en Inversión/Ganancia')
  }

  const handleMarkDelivered = (orderId) => {
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, status: 'entregado' } : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products),
      pendingSync: true,
    }))
    notify('Pedido marcado como entregado')
  }

  const handleRestock = (matId) => {
    const mat = state.materials[matId]
    if (!mat) return
    setState((prev) => ({
      ...prev,
      materials: {
        ...prev.materials,
        [matId]: { ...mat, stock: mat.stock + mat.restockAmount },
      },
      pendingSync: true,
    }))
    notify(`+${mat.restockAmount} ${mat.unit} agregados a ${mat.name}`)
  }

  const handleAddTransaction = (e) => {
    e.preventDefault()
    const amount = Number(txAmount)
    if (!amount || !txDesc.trim()) return
    const newTx = {
      id: `tx_${Date.now()}`,
      date: new Date().toISOString(),
      type: txType,
      bucket: txBucket,
      method: txMethod,
      amount,
      desc: txDesc.trim(),
    }
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      pendingSync: true,
    }))
    setTxAmount('')
    setTxDesc('')
    notify('Movimiento registrado')
  }

  const activeOrders = state.orders.filter((o) => o.status !== 'entregado')
  const deliveredOrders = state.orders.filter((o) => o.status === 'entregado')

  return (
    <>
      <header className="app-header">
        <h1 className="app-title">Perlado</h1>
        <span className={`sync-pill ${state.pendingSync ? 'pending' : 'ok'}`}>
          {state.pendingSync ? 'Guardado en teléfono' : 'Sincronizado'}
        </span>
      </header>

      <main className="container">
        {toast && (
          <div className="card" style={{ background: '#1f1a1c', color: '#fff', padding: '10px 14px' }}>
            {toast}
          </div>
        )}

        {lowMaterials.length > 0 && tab !== 'materiales' && (
          <div
            className="card"
            style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)' }}
            onClick={() => setTab('materiales')}
          >
            <strong style={{ color: 'var(--danger)', fontSize: 13 }}>
              ⚠️ Materiales por acabarse ({lowMaterials.length}):
            </strong>
            <div className="muted" style={{ color: '#7a202b', marginTop: 2 }}>
              {lowMaterials.map((m) => `${m.name}: ${m.stock} ${m.unit}`).join(' · ')}
            </div>
          </div>
        )}

        {tab === 'pedidos' && (
          <>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <span className="muted">
                Cola activa: <strong>{activeOrders.length}</strong> pedidos
              </span>
              <button className="btn btn-primary" style={{ width: 'auto' }} onClick={() => setShowNewOrder(!showNewOrder)}>
                {showNewOrder ? 'Cerrar' : '+ Nuevo pedido'}
              </button>
            </div>

            {showNewOrder && (
              <form className="card" onSubmit={handleCreateOrder}>
                <strong>Nuevo Pedido</strong>
                <label className="label">Cliente</label>
                <input
                  className="input"
                  placeholder="Ej: Karla"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  required
                />

                <label className="label">Producto</label>
                <select className="select" value={productId} onChange={(e) => setProductId(e.target.value)}>
                  {Object.values(state.products).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatCOP(p.price)} ({p.durationHours}h prod.)
                    </option>
                  ))}
                </select>

                <div className="grid-2">
                  <div>
                    <label className="label">Abono recibido</label>
                    <input
                      className="input"
                      type="number"
                      placeholder="Ej: 22500"
                      value={deposit}
                      onChange={(e) => setDeposit(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">¿Dónde entró?</label>
                    <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                      <option value="cuenta">Cuenta</option>
                      <option value="efectivo">Efectivo</option>
                    </select>
                  </div>
                </div>

                <label className="label">Notas (opcional)</label>
                <input
                  className="input"
                  placeholder="Color, detalles..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />

                <button className="btn btn-primary" style={{ marginTop: 14 }} type="submit">
                  Agendar en cola automática
                </button>
              </form>
            )}

            {activeOrders.length === 0 ? (
              <div className="card muted" style={{ textAlign: 'center', padding: 28 }}>
                No hay pedidos pendientes. Toca <strong>+ Nuevo pedido</strong> para agendar el primero.
              </div>
            ) : (
              activeOrders.map((order, idx) => {
                const pendingPay = order.totalPrice - order.paidAmount
                return (
                  <div className="card" key={order.id}>
                    <div className="row-between">
                      <div>
                        <span className="badge badge-primary" style={{ marginRight: 6 }}>
                          #{idx + 1} en cola
                        </span>
                        <strong>{order.clientName}</strong> — {order.productName}
                      </div>
                      <span className={`badge ${pendingPay > 0 ? 'badge-warning' : 'badge-success'}`}>
                        {pendingPay > 0 ? `Debe ${formatCOP(pendingPay)}` : 'Pagado'}
                      </span>
                    </div>

                    <div className="muted" style={{ marginTop: 8, fontSize: 12 }}>
                      <div>🟢 <strong>Inicio:</strong> {formatDateTime(order.startAt)}</div>
                      <div>🏁 <strong>Fin est.:</strong> {formatDateTime(order.endAt)}</div>
                      {order.notes && <div>📝 {order.notes}</div>}
                    </div>

                    {rescheduleId === order.id ? (
                      <div style={{ marginTop: 10 }}>
                        <input
                          type="datetime-local"
                          className="input"
                          value={rescheduleValue}
                          onChange={(e) => setRescheduleValue(e.target.value)}
                        />
                        <div className="row-between" style={{ marginTop: 8 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => setRescheduleId(null)}>
                            Cancelar
                          </button>
                          <button className="btn btn-primary btn-sm" style={{ width: 'auto' }} onClick={() => handleSaveReschedule(order.id)}>
                            Guardar y recalcular cola
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setRescheduleId(order.id)
                            setRescheduleValue(order.startAt.slice(0, 16))
                          }}
                        >
                          Reprogramar
                        </button>
                        {pendingPay > 0 && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleCompletePayment(order, 'cuenta')}
                          >
                            Cobrar {formatCOP(pendingPay)}
                          </button>
                        )}
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ width: 'auto' }}
                          onClick={() => handleMarkDelivered(order.id)}
                        >
                          Entregado ✓
                        </button>
                      </div>
                    )}
                  </div>
                )
              })
            )}

            {deliveredOrders.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <div className="muted" style={{ marginBottom: 8 }}>Entregados ({deliveredOrders.length})</div>
                {deliveredOrders.slice(0, 5).map((o) => (
                  <div className="card" key={o.id} style={{ opacity: 0.75 }}>
                    <div className="row-between">
                      <span><strong>{o.clientName}</strong> — {o.productName}</span>
                      <span className="badge badge-success">Entregado</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'materiales' && (
          <>
            <div className="muted" style={{ marginBottom: 10 }}>
              Se descuentan automáticamente al agendar cada pedido.
            </div>
            {Object.values(state.materials).map((m) => {
              const isLow = m.stock <= m.minAlert
              return (
                <div className="card" key={m.id}>
                  <div className="row-between">
                    <div>
                      <strong>{m.name}</strong>
                      <div className="muted" style={{ fontSize: 12 }}>
                        Alerta cuando queden ≤ {m.minAlert} {m.unit}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                        {m.stock} {m.unit}
                      </span>
                    </div>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleRestock(m.id)}>
                      + Reponer {m.restockAmount} {m.unit}
                    </button>
                  </div>
                </div>
              )
            })}
          </>
        )}

        {tab === 'finanzas' && (
          <>
            <div className="grid-2" style={{ marginBottom: 12 }}>
              <div className="card" style={{ margin: 0 }}>
                <div className="stat-label">INVERSIÓN TOTAL</div>
                <div className="stat-value" style={{ color: 'var(--primary)' }}>
                  {formatCOP(balances.inversionCuenta + balances.inversionEfectivo)}
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                  Cuenta: {formatCOP(balances.inversionCuenta)}<br />
                  Efectivo: {formatCOP(balances.inversionEfectivo)}
                </div>
              </div>
              <div className="card" style={{ margin: 0 }}>
                <div className="stat-label">GANANCIA TOTAL</div>
                <div className="stat-value" style={{ color: 'var(--success)' }}>
                  {formatCOP(balances.gananciaCuenta + balances.gananciaEfectivo)}
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                  Cuenta: {formatCOP(balances.gananciaCuenta)}<br />
                  Efectivo: {formatCOP(balances.gananciaEfectivo)}
                </div>
              </div>
            </div>

            <form className="card" onSubmit={handleAddTransaction}>
              <strong>Registrar ingreso o egreso</strong>
              <div className="grid-2">
                <div>
                  <label className="label">Tipo</label>
                  <select className="select" value={txType} onChange={(e) => setTxType(e.target.value)}>
                    <option value="egreso">Egreso (gasto)</option>
                    <option value="ingreso">Ingreso extra</option>
                  </select>
                </div>
                <div>
                  <label className="label">Bolsa</label>
                  <select className="select" value={txBucket} onChange={(e) => setTxBucket(e.target.value)}>
                    <option value="inversion">Inversión</option>
                    <option value="ganancia">Ganancia</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Monto</label>
                  <input
                    className="input"
                    type="number"
                    placeholder="Ej: 18000"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="label">Medio</label>
                  <select className="select" value={txMethod} onChange={(e) => setTxMethod(e.target.value)}>
                    <option value="cuenta">Cuenta</option>
                    <option value="efectivo">Efectivo</option>
                  </select>
                </div>
              </div>
              <label className="label">Descripción</label>
              <input
                className="input"
                placeholder="Ej: Compra de nylon y mosquetones"
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
                required
              />
              <button className="btn btn-primary" style={{ marginTop: 12 }} type="submit">
                Guardar movimiento
              </button>
            </form>

            <div className="muted" style={{ marginBottom: 8 }}>Historial reciente</div>
            {state.transactions.slice(0, 15).map((tx) => (
              <div className="card" key={tx.id}>
                <div className="row-between">
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{tx.desc}</div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {tx.bucket.toUpperCase()} · {tx.method}
                    </div>
                  </div>
                  <strong style={{ color: tx.type === 'ingreso' ? 'var(--success)' : 'var(--danger)' }}>
                    {tx.type === 'ingreso' ? '+' : '-'}{formatCOP(tx.amount)}
                  </strong>
                </div>
              </div>
            ))}
          </>
        )}

        {tab === 'productos' && (
          <>
            <div className="muted" style={{ marginBottom: 10 }}>
              Horario productivo configurado: <strong>07:00–12:00</strong> y <strong>14:00–24:00</strong> (15h/día).
            </div>
            {Object.values(state.products).map((p) => (
              <div className="card" key={p.id}>
                <div className="row-between">
                  <strong>{p.name}</strong>
                  <span className="badge badge-primary">{p.durationHours}h productivas</span>
                </div>
                <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>
                  Precio: <strong>{formatCOP(p.price)}</strong> · Inversión: <strong>{formatCOP(p.investmentCost)}</strong> · Ganancia: <strong>{formatCOP(p.price - p.investmentCost)}</strong>
                </div>
                <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
                  Materiales: {Object.entries(p.recipe).map(([k, v]) => `${v} ${k}`).join(', ')}
                </div>
              </div>
            ))}
          </>
        )}
      </main>

      <nav className="bottom-nav">
        <button className={`nav-btn ${tab === 'pedidos' ? 'active' : ''}`} onClick={() => setTab('pedidos')}>
          <span>📋</span>
          <span>Pedidos</span>
        </button>
        <button className={`nav-btn ${tab === 'materiales' ? 'active' : ''}`} onClick={() => setTab('materiales')}>
          {lowMaterials.length > 0 && <span className="nav-dot" />}
          <span>🧶</span>
          <span>Materiales</span>
        </button>
        <button className={`nav-btn ${tab === 'finanzas' ? 'active' : ''}`} onClick={() => setTab('finanzas')}>
          <span>💰</span>
          <span>Finanzas</span>
        </button>
        <button className={`nav-btn ${tab === 'productos' ? 'active' : ''}`} onClick={() => setTab('productos')}>
          <span>✨</span>
          <span>Productos</span>
        </button>
      </nav>
    </>
  )
}
