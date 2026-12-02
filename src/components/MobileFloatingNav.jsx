import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'

export default function MobileFloatingNav({
  items,
  activeTab,
  onSelectTab,
  avatarSrc,
  onNewOrder,
  onOpenQuote,
  onMenuOpenChange,
  forceCloseSignal,
  forceOpenSignal,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [hoveredId, setHoveredId] = useState(null)

  const rootRef = useRef(null)
  const pillRef = useRef(null)
  const homeBtnRef = useRef(null)
  const newOrderWrapRef = useRef(null)
  const quoteWrapRef = useRef(null)
  const newOrderLabelRef = useRef(null)
  const quoteLabelRef = useRef(null)
  const itemRefs = useRef({})
  const labelRefs = useRef({})
  const iconWrapRefs = useRef({})
  const hasMountedNavRef = useRef(false)

  // Animación inicial al abrir la app: "Cotización" y "Nuevo pedido" salen desde sus íconos hacia la izquierda y regresan
  useGSAP(() => {
    const labels = [quoteLabelRef.current, newOrderLabelRef.current].filter(Boolean)
    if (labels.length === 0) return
    const tl = gsap.timeline({ delay: 0.45 })
    tl.fromTo(
      labels,
      { x: 34, opacity: 0, scaleX: 0.35, transformOrigin: 'right center' },
      { x: 0, opacity: 1, scaleX: 1, duration: 0.55, stagger: 0.08, ease: 'power3.out' }
    )
      .to(labels, { duration: 2.3 })
      .to(labels, {
        x: 34,
        opacity: 0,
        scaleX: 0.35,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power2.in',
      })
  }, [])

  const gestureRef = useRef({
    active: false,
    wasOpenOnDown: false,
    startX: 0,
    startY: 0,
    dragged: false,
    hovered: null,
  })
  const suppressNewOrderUntilRef = useRef(0)

  const closeMenu = () => {
    suppressNewOrderUntilRef.current = Date.now() + 400
    setIsOpen(false)
    setHoveredId(null)
  }

  useEffect(() => {
    onMenuOpenChange?.(isOpen)
  }, [isOpen, onMenuOpenChange])

  useEffect(() => {
    if (forceCloseSignal) {
      closeMenu()
    }
  }, [forceCloseSignal])

  useEffect(() => {
    if (forceOpenSignal) {
      setIsOpen(true)
    }
  }, [forceOpenSignal])

  // Orden ergonómico de abajo hacia arriba (más cerca del pulgar: Panel → Producción → Finanzas → Inventario → Productos → Configuración → Perfil)
  const allItems = [
    { id: 'perfil', label: 'Perfil', isAvatar: true },
    ...[...items].reverse(),
  ]

  // GSAP open/close animation for the vertical capsule, icons, outside labels, and sequenced FAB pop-in
  useGSAP(
    () => {
      if (!pillRef.current) return
      const iconEls = allItems.map((it) => iconWrapRefs.current[it.id]).filter(Boolean)
      const labelEls = allItems.map((it) => labelRefs.current[it.id]).filter(Boolean)
      const actionWraps = [newOrderWrapRef.current, quoteWrapRef.current].filter(Boolean)

      if (isOpen) {
        hasMountedNavRef.current = true
        gsap.killTweensOf([pillRef.current, ...iconEls, ...labelEls, ...actionWraps])
        if (actionWraps.length > 0) {
          gsap.set(actionWraps, { scale: 0, opacity: 0, visibility: 'hidden', pointerEvents: 'none' })
        }
        gsap.set(pillRef.current, { display: 'flex' })
        gsap.fromTo(
          pillRef.current,
          { scaleY: 0.35, scaleX: 0.7, opacity: 0, y: 28, transformOrigin: 'bottom center' },
          { scaleY: 1, scaleX: 1, opacity: 1, y: 0, duration: 0.34, ease: 'back.out(1.5)' }
        )
        gsap.fromTo(
          iconEls,
          { scale: 0.4, opacity: 0, y: 14 },
          { scale: 1, opacity: 1, y: 0, duration: 0.26, stagger: -0.03, ease: 'back.out(1.7)' }
        )
        gsap.fromTo(
          labelEls,
          { x: 16, opacity: 0, scale: 0.88 },
          { x: 0, opacity: 1, scale: 1, duration: 0.26, stagger: -0.03, ease: 'power3.out', delay: 0.04 }
        )
        if (homeBtnRef.current) {
          gsap.to(homeBtnRef.current, { scale: 0.94, duration: 0.2, ease: 'power2.out' })
        }
      } else {
        gsap.killTweensOf([pillRef.current, ...iconEls, ...labelEls, ...actionWraps])
        const revealActionFabs = () => {
          if (actionWraps.length === 0) return
          gsap.set(actionWraps, { visibility: 'visible', pointerEvents: 'auto' })
          gsap.fromTo(
            actionWraps,
            { scale: 0.15, opacity: 0, transformOrigin: 'center center' },
            { scale: 1, opacity: 1, duration: 0.22, stagger: 0.045, ease: 'back.out(2)' }
          )
        }

        if (!hasMountedNavRef.current) {
          hasMountedNavRef.current = true
          gsap.set(pillRef.current, { display: 'none' })
          if (actionWraps.length > 0) {
            gsap.set(actionWraps, { scale: 1, opacity: 1, visibility: 'visible', pointerEvents: 'auto' })
          }
          return
        }

        gsap.to(labelEls, { x: 12, opacity: 0, duration: 0.14, ease: 'power2.in' })
        gsap.to(pillRef.current, {
          scaleY: 0.4,
          scaleX: 0.75,
          opacity: 0,
          y: 22,
          duration: 0.18,
          ease: 'power2.in',
          onComplete: () => {
            if (pillRef.current) gsap.set(pillRef.current, { display: 'none' })
            // Aparecen Cotización y Nuevo pedido SOLO DESPUÉS de que la barra de la casita cerró por completo
            revealActionFabs()
          },
        })
        if (homeBtnRef.current) {
          gsap.to(homeBtnRef.current, { scale: 1, duration: 0.2, ease: 'back.out(1.6)' })
        }
      }
    },
    { dependencies: [isOpen] }
  )

  // GSAP highlight effect when finger slides over an option (circle stays strictly inside capsule)
  useEffect(() => {
    if (hoveredId) {
      vibrateSoft(8)
    }
    for (const it of allItems) {
      const iconEl = iconWrapRefs.current[it.id]
      const labelEl = labelRefs.current[it.id]
      const isPointed = hoveredId === it.id
      if (iconEl) {
        gsap.to(iconEl, {
          scale: isPointed ? 1.05 : 1,
          x: 0,
          duration: 0.16,
          ease: 'power2.out',
        })
      }
      if (labelEl) {
        gsap.to(labelEl, {
          scale: isPointed ? 1.06 : 1,
          x: isPointed ? -4 : 0,
          duration: 0.16,
          ease: 'power2.out',
        })
      }
    }
  }, [hoveredId])

  const detectItemAtPoint = (clientX, clientY) => {
    for (const it of allItems) {
      const rowEl = itemRefs.current[it.id]
      if (!rowEl) continue
      const rect = rowEl.getBoundingClientRect()
      if (
        clientY >= rect.top - 4 &&
        clientY <= rect.bottom + 4 &&
        clientX >= rect.left - 160 &&
        clientX <= rect.right + 24
      ) {
        return it.id
      }
    }
    return null
  }

  useEffect(() => {
    const onPointerMove = (e) => {
      const g = gestureRef.current
      if (!g.active) return
      const dist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY)
      if (dist > 8) {
        g.dragged = true
      }
      if (g.dragged) {
        const hitId = detectItemAtPoint(e.clientX, e.clientY)
        if (g.hovered !== hitId) {
          g.hovered = hitId
          setHoveredId(hitId)
        }
      }
    }

    const onPointerUp = () => {
      const g = gestureRef.current
      if (!g.active) return
      g.active = false

      if (g.dragged) {
        if (g.hovered) {
          vibrateSoft(12)
          onSelectTab(g.hovered)
          closeMenu()
        }
        g.hovered = null
        setHoveredId(null)
        return
      }

      // Quick tap without dragging
      if (g.wasOpenOnDown) {
        vibrateSoft(8)
        closeMenu()
      }
      setHoveredId(null)
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [onSelectTab])

  const handleHomePointerDown = (e) => {
    e.preventDefault()
    gestureRef.current = {
      active: true,
      wasOpenOnDown: isOpen,
      startX: e.clientX,
      startY: e.clientY,
      dragged: false,
      hovered: null,
    }
    if (!isOpen) {
      vibrateSoft(10)
      setIsOpen(true)
    }
  }

  const handleListPointerDown = (e, itemId) => {
    e.preventDefault()
    e.stopPropagation()
    gestureRef.current = {
      active: true,
      wasOpenOnDown: true,
      startX: e.clientX,
      startY: e.clientY,
      dragged: true,
      hovered: itemId,
    }
    setHoveredId(itemId)
  }

  return (
    <div className="fab-nav-root" ref={rootRef}>
      {isOpen && (
        <div
          className="fab-nav-backdrop"
          onClick={closeMenu}
        />
      )}

      {/* Barra vertical de íconos + títulos afuera a la izquierda */}
      <div className="fab-vertical-menu" ref={pillRef} data-tour="fab-pill" style={{ display: 'none' }}>
        <div className="fab-capsule-bg" aria-hidden="true" />
        <div className="fab-rows-list">
          {allItems.map((item) => {
            const isActive = activeTab === item.id
            const isHovered = hoveredId === item.id
            return (
              <div
                key={item.id}
                ref={(el) => {
                  itemRefs.current[item.id] = el
                }}
                className="fab-item-row"
                onPointerDown={(e) => handleListPointerDown(e, item.id)}
              >
                {/* Título visible a la izquierda, completamente fuera de la cápsula */}
                <span
                  ref={(el) => {
                    labelRefs.current[item.id] = el
                  }}
                  className={`fab-outside-label ${isActive || isHovered ? 'highlight' : ''}`}
                >
                  {item.label}
                  {item.badgeCount > 0 && (
                    <span className="fab-label-badge">{item.badgeCount}</span>
                  )}
                </span>

                {/* Ícono únicamente dentro de la cápsula vertical */}
                <div
                  ref={(el) => {
                    iconWrapRefs.current[item.id] = el
                  }}
                  className={`fab-icon-slot ${isActive ? 'active' : ''} ${isHovered ? 'pointed' : ''}`}
                >
                  {item.badgeCount > 0 ? (
                    <span className="fab-count-badge">{item.badgeCount}</span>
                  ) : (
                    item.dot && <span className="fab-alert-dot" />
                  )}
                  {item.isAvatar ? (
                    <img src={avatarSrc} alt="Perfil" className="fab-avatar-img" />
                  ) : (
                    item.renderIcon()
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Botón circular de Cotización arriba de Nuevo Pedido (ícono distinto: etiqueta de precio $) */}
      {onOpenQuote && (
        <div
          ref={quoteWrapRef}
          className="fab-quote-wrap"
        >
          <span ref={quoteLabelRef} className="fab-new-order-label">
            Cotización
          </span>
          <button
            type="button"
            className="fab-quote-btn"
            data-tour="fab-quote"
            disabled={isOpen}
            onClick={(e) => {
              if (isOpen || Date.now() < suppressNewOrderUntilRef.current) {
                e.preventDefault()
                e.stopPropagation()
                return
              }
              vibrateSoft(10)
              onOpenQuote()
            }}
            aria-label="Cotización rápida"
            title="Cotización rápida"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <circle cx="7" cy="7" r="1.4" fill="#ffffff" />
              <path d="M12.5 11.5c-.8-.6-2.1-.5-2.5.3-.4.8.3 1.4 1.2 1.7.9.3 1.6.9 1.2 1.7-.4.8-1.7.9-2.5.3" />
            </svg>
          </button>
        </div>
      )}

      {/* Botón circular de Nuevo Pedido arriba de la casita (aparece después de cerrar la casita) */}
      {onNewOrder && (
        <div
          ref={newOrderWrapRef}
          className="fab-new-order-wrap"
        >
          <span ref={newOrderLabelRef} className="fab-new-order-label">
            Nuevo pedido
          </span>
          <button
            type="button"
            className="fab-new-order-btn"
            data-tour="fab-new-order"
            disabled={isOpen}
            onClick={(e) => {
              if (isOpen || Date.now() < suppressNewOrderUntilRef.current) {
                e.preventDefault()
                e.stopPropagation()
                return
              }
              vibrateSoft(10)
              onNewOrder()
            }}
            aria-label="Nuevo pedido"
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
              <rect x="9" y="3" width="6" height="4" rx="1" />
              <line x1="9" y1="12" x2="15" y2="12" />
              <line x1="9" y1="16" x2="13" y2="16" />
            </svg>
          </button>
        </div>
      )}

      {/* Círculo abajo a la derecha con la casita */}
      <button
        ref={homeBtnRef}
        type="button"
        className={`fab-home-btn ${isOpen ? 'open' : ''}`}
        data-tour="fab-home"
        onPointerDown={handleHomePointerDown}
        aria-label="Menú principal"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.5" />
          <path d="M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6" />
        </svg>
      </button>
    </div>
  )
}
