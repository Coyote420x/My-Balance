// Notificaciones reales del sistema (OS / PWA) + control anti-spam
export function isAppNotificationEnabled(userId) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false
  try {
    const saved = JSON.parse(localStorage.getItem(`my_balance_perms_state_${userId}`) || '{}')
    if (saved.notif === 'off') return false
  } catch {
    // ignore
  }
  return true
}

export function sendSystemNotification(userId, title, body, tag = 'mybalance') {
  if (!isAppNotificationEnabled(userId)) return false
  try {
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg?.showNotification) {
            reg.showNotification(title, {
              body,
              icon: '/logo.png',
              badge: '/logo.png',
              tag,
              vibrate: [80, 40, 80],
            })
          }
        })
        .catch(() => {})
      return true
    }
    new Notification(title, {
      body,
      icon: '/logo.png',
      tag,
    })
    return true
  } catch {
    return false
  }
}

export function checkTodayDeliveryAlerts(userId, activeOrders = []) {
  if (!userId || !activeOrders.length) return []
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const dueToday = activeOrders.filter((o) => {
    if (!o.endAt) return false
    const d = new Date(o.endAt)
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return k === todayKey
  })
  if (dueToday.length === 0) return []

  const storageKey = `mybalance_due_notified_${userId}_${todayKey}`
  try {
    if (!localStorage.getItem(storageKey)) {
      localStorage.setItem(storageKey, '1')
      const names = dueToday.slice(0, 3).map((o) => o.clientName).join(', ')
      sendSystemNotification(
        userId,
        dueToday.length === 1 ? 'Entrega programada para hoy' : `${dueToday.length} entregas programadas hoy`,
        `Pedidos de: ${names}${dueToday.length > 3 ? '...' : ''}`,
        `due_${todayKey}`
      )
    }
  } catch {
    // ignore
  }
  return dueToday
}
