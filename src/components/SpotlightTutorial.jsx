import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useLenis } from 'lenis/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { vibrateSoft } from '../lib/haptics'

/**
 * Construye un path SVG con regla nonzero:
 * rectángulo exterior en sentido horario + recorte interior redondeado en sentido antihorario.
 * Funciona en el 100% de navegadores móviles y de escritorio manteniendo backdrop-filter: blur().
 */
function buildCutoutClipPath(vw, vh, x, y, w, h, r) {
  const outer = `M 0 0 L ${vw} 0 L ${vw} ${vh} L 0 ${vh} Z`
  if (w <= 1 || h <= 1) return outer
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
  const inner = [
    `M ${x + rad} ${y}`,
    `A ${rad} ${rad} 0 0 0 ${x} ${y + rad}`,
    `L ${x} ${y + h - rad}`,
    `A ${rad} ${rad} 0 0 0 ${x + rad} ${y + h}`,
    `L ${x + w - rad} ${y + h}`,
    `A ${rad} ${rad} 0 0 0 ${x + w} ${y + h - rad}`,
    `L ${x + w} ${y + rad}`,
    `A ${rad} ${rad} 0 0 0 ${x + w - rad} ${y}`,
    'Z',
  ].join(' ')
  return `${outer} ${inner}`
}

function buildSteps(isMobile) {
  const steps = [
    {
      id: 'welcome',
      badge: 'GUÍA INTERACTIVA · 1 MIN',
      title: 'Bienvenido a My Balance',
      desc: 'Recorre paso a paso cómo organizar tus insumos, productos, cotizaciones, pedidos y finanzas reales sin crear datos de prueba.',
      selector: null,
      shape: 'rect',
      tab: 'panel',
    },
    isMobile
      ? {
          id: 'nav-home',
          badge: 'MENÚ PRINCIPAL',
          title: 'La Casita: todo a un pulgar',
          desc: 'Este es tu menú principal. Tócalo ahora para desplegar todas tus secciones ordenadas ergonómicamente.',
          selector: '[data-tour="fab-home"]',
          shape: 'circle',
          pad: 8,
          tab: 'panel',
          interactive: true,
          interactiveHint: 'Toca el botón iluminado para abrir el menú',
        }
      : {
          id: 'nav-desktop',
          badge: 'MENÚ PRINCIPAL',
          title: 'Navegación rápida',
          desc: 'Desde esta barra lateral cambias al instante entre Panel, Producción, Finanzas, Inventario, Productos y Configuración.',
          selector: '[data-tour="desktop-nav"]',
          shape: 'rect',
          pad: 8,
          tab: 'panel',
        },
  ]

  if (isMobile) {
    steps.push({
      id: 'nav-capsule',
      badge: 'ORDEN ERGONÓMICO',
      title: 'Tus secciones más usadas abajo',
      desc: 'De abajo hacia arriba tienes Panel, Producción, Finanzas, Inventario, Productos, Configuración y Perfil para no estirar el dedo.',
      selector: '[data-tour="fab-pill"]',
      shape: 'rect',
      pad: 10,
      tab: 'panel',
      preferTopTooltip: true,
    })
  }

  steps.push(
    {
      id: 'inventario',
      badge: 'PASO 1 · EMPIEZA AQUÍ',
      title: '1. Registra tus Insumos',
      desc: 'Primero crea tus materiales con su cantidad actual y suficiente. Cuando un insumo baje del 30%, recibirás una alerta roja automática.',
      selector: '[data-tour="btn-add-material"]',
      shape: 'rect',
      pad: 8,
      tab: 'inventario',
      scrollTop: true,
    },
    {
      id: 'productos',
      badge: 'PASO 2 · CATÁLOGO',
      title: '2. Crea tus Productos y Recetas',
      desc: 'Define precio, inversión, horas productivas y los insumos que consume cada producto para que se descuenten solos en cada pedido.',
      selector: '[data-tour="btn-add-product"]',
      shape: 'rect',
      pad: 8,
      tab: 'productos',
      scrollTop: true,
    },
    {
      id: 'cotizacion-btn',
      badge: 'PASO 3 · COTIZAR',
      title: '3. Cotización rápida',
      desc: '¿Un cliente preguntó precios? Toca este botón para armar una cotización formal sin descontar inventario.',
      selector: isMobile ? '[data-tour="fab-quote"]' : '[data-tour="desktop-quote"]',
      shape: isMobile ? 'circle' : 'rect',
      pad: 8,
      tab: 'panel',
      scrollTop: true,
      interactive: true,
      interactiveHint: 'Toca el botón de Cotización para verlo',
    },
    {
      id: 'cotizacion-modal',
      badge: 'ENVÍO A WHATSAPP',
      title: 'Cotiza con abono y fecha',
      desc: 'Suma uno o varios productos, define el abono para asegurar el pedido y la fecha estimada de entrega, listo para compartir en WhatsApp.',
      selector: '[data-tour="modal-quote"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      dockBottom: true,
    },
    {
      id: 'nuevo-pedido-btn',
      badge: 'PASO 4 · AGENDAR',
      title: '4. Agendar Nuevo Pedido',
      desc: 'Cuando el cliente confirme su compra, toca este botón para agendarlo en tu cola automática.',
      selector: isMobile ? '[data-tour="fab-new-order"]' : '[data-tour="desktop-new-order"]',
      shape: isMobile ? 'circle' : 'rect',
      pad: 8,
      tab: 'panel',
      scrollTop: true,
      interactive: true,
      interactiveHint: 'Toca Nuevo Pedido para abrir la ventana',
    },
    {
      id: 'nuevo-pedido-modal',
      badge: 'PEDIDOS MULTIPRODUCTO',
      title: 'Registra todo en un solo paso',
      desc: 'Elige cliente (o selecciónalo de tus recurrentes), agrega varios productos, registra el abono y define si es prioritario o con fecha de inicio.',
      selector: '[data-tour="modal-new-order"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      dockBottom: true,
    },
    {
      id: 'cronograma',
      badge: 'PASO 5 · PRODUCCIÓN',
      title: '5. Cronograma Automático',
      desc: 'Calcula fechas y horas exactas en vista Lista o Gantt respetando tus descansos y días libres. Con el lápiz ajustas tu horario laboral.',
      selector: '[data-tour="card-cronograma"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
    },
    {
      id: 'calendario',
      badge: 'ORGANIZACIÓN DIARIA',
      title: '6. Calendario y Anotaciones',
      desc: 'Consulta los festivos oficiales de tu país, visualiza las entregas del mes y guarda notas o recordatorios en cualquier fecha.',
      selector: '[data-tour="card-calendario"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
      dockBottom: true,
    },
    {
      id: 'analitica',
      badge: 'ALTO NIVEL EJECUTIVO',
      title: '7. Rendimiento y Mejores Clientes',
      desc: 'Revisa cuánto has ganado por semana, mes o año. Toca la gráfica, Productos más vendidos o Mejores clientes para ampliarlos a pantalla completa.',
      selector: '[data-tour="card-analitica"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
      dockBottom: true,
    },
    {
      id: 'finanzas',
      badge: 'DINERO REAL',
      title: '8. Inversión, Ganancias y Balance',
      desc: 'Tus ingresos cubren primero tu inversión y el resto va a Ganancias Netas. Toca cualquier movimiento para su comprobante oficial o exporta tu Balance en Producción.',
      selector: '[data-tour="finanzas-kpis"]',
      shape: 'rect',
      pad: 6,
      tab: 'finanzas',
      scrollTop: true,
    },
    {
      id: 'ayuda-final',
      badge: 'TODO LISTO',
      title: 'Configuración y Ayuda (?)',
      desc: 'En Configuración podrás elegir temas, activar ventas al por mayor o bloquear la app con clave/huella. Toca siempre este botón (?) si deseas repetir este tutorial.',
      selector: '[data-tour="btn-help"]',
      shape: 'circle',
      pad: 8,
      tab: 'panel',
      scrollTop: true,
    }
  )

  return steps
}

export default function SpotlightTutorial({
  active,
  onClose,
  tab,
  navigateTo,
  isMobileNavOpen,
  closeMobileNav,
  showQuoteModal,
  setShowQuoteModal,
  showNewOrder,
  openNewOrder,
  closeNewOrder,
}) {
  const lenis = useLenis()
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : true
  )
  const steps = useMemo(() => buildSteps(isMobile), [isMobile])
  const [stepIdx, setStepIdx] = useState(0)
  const [holeBox, setHoleBox] = useState({ x: 0, y: 0, w: 0, h: 0, r: 0, hasTarget: false })

  const rootRef = useRef(null)
  const backdropRef = useRef(null)
  const ringRef = useRef(null)
  const tooltipRef = useRef(null)
  const closingRef = useRef(false)

  // Proxy animado con GSAP para interpolar x, y, w, h, r a 60fps
  const proxyRef = useRef({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 195,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 420,
    w: 0,
    h: 0,
    r: 24,
  })

  useEffect(() => {
    if (!active) return
    setStepIdx(0)
    closingRef.current = false
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [active])

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)]

  const syncDomVisuals = useCallback(() => {
    const vw = window.innerWidth || 390
    const vh = window.innerHeight || 844
    const { x, y, w, h, r } = proxyRef.current
    if (backdropRef.current) {
      const clip = buildCutoutClipPath(vw, vh, x, y, w, h, r)
      backdropRef.current.style.clipPath = `path("${clip}")`
      backdropRef.current.style.webkitClipPath = `path("${clip}")`
    }
    if (ringRef.current) {
      if (w > 2 && h > 2) {
        ringRef.current.style.opacity = '1'
        ringRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
        ringRef.current.style.width = `${w}px`
        ringRef.current.style.height = `${h}px`
        ringRef.current.style.borderRadius = `${r}px`
      } else {
        ringRef.current.style.opacity = '0'
      }
    }
  }, [])

  const scrollSmoothlyTop = useCallback(() => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 0.5 })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [lenis])

  const scrollSmoothlyToEl = useCallback(
    (el) => {
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight || 844
      if (rect.top >= 74 && rect.bottom <= vh - 120) return
      if (lenis) {
        lenis.scrollTo(el, { offset: -78, duration: 0.6 })
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    },
    [lenis]
  )

  // Preparar estado de vistas y modales al entrar en cada paso
  useEffect(() => {
    if (!active || !currentStep) return

    // Limpiar modales que no corresponden al paso actual
    if (currentStep.id !== 'cotizacion-modal' && showQuoteModal) {
      setShowQuoteModal(false)
    }
    if (currentStep.id !== 'nuevo-pedido-modal' && showNewOrder) {
      closeNewOrder()
    }
    if (currentStep.id !== 'nav-capsule' && isMobileNavOpen) {
      closeMobileNav()
    }

    // Abrir modales si el usuario navegó con Siguiente/Anterior directo al paso del modal
    if (currentStep.id === 'cotizacion-modal' && !showQuoteModal) {
      setShowQuoteModal(true)
    }
    if (currentStep.id === 'nuevo-pedido-modal' && !showNewOrder) {
      openNewOrder()
    }

    // Cambiar pestaña automáticamente si hace falta
    if (currentStep.tab && tab !== currentStep.tab) {
      navigateTo(currentStep.tab)
    }

    if (currentStep.scrollTop) {
      scrollSmoothlyTop()
    }
  }, [
    active,
    currentStep?.id, // eslint-disable-line react-hooks/exhaustive-deps
  ])

  // Auto-avance en pasos interactivos únicamente cuando el estado pasa de cerrado -> abierto en este paso
  const prevInteractiveFlagsRef = useRef({
    nav: isMobileNavOpen,
    quote: showQuoteModal,
    order: showNewOrder,
    stepId: currentStep?.id,
  })

  useEffect(() => {
    const prev = prevInteractiveFlagsRef.current
    const sameStep = prev.stepId === currentStep?.id
    prevInteractiveFlagsRef.current = {
      nav: isMobileNavOpen,
      quote: showQuoteModal,
      order: showNewOrder,
      stepId: currentStep?.id,
    }
    if (!active || !currentStep || !sameStep) return

    if (currentStep.id === 'nav-home' && !prev.nav && isMobileNavOpen) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    } else if (currentStep.id === 'cotizacion-btn' && !prev.quote && showQuoteModal) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    } else if (currentStep.id === 'nuevo-pedido-btn' && !prev.order && showNewOrder) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    }
  }, [active, currentStep, isMobileNavOpen, showQuoteModal, showNewOrder, steps.length])

  // Localizar el elemento objetivo, hacer scroll suave con Lenis y animar el recorte con GSAP
  useEffect(() => {
    if (!active || !currentStep) return

    let rafId = 0
    let attempts = 0
    let scrolledOnce = false
    let activeTween = null

    const computeTargetBox = (el) => {
      const vw = window.innerWidth || 390
      const vh = window.innerHeight || 844
      const rect = el.getBoundingClientRect()
      const pad = currentStep.pad ?? 8

      if (currentStep.shape === 'circle') {
        const size = Math.max(rect.width, rect.height) + pad * 2
        const cx = rect.left + rect.width / 2
        const cy = rect.top + rect.height / 2
        return {
          x: cx - size / 2,
          y: cy - size / 2,
          w: size,
          h: size,
          r: size / 2,
        }
      }

      const rawX = Math.max(8, rect.left - pad)
      const rawY = Math.max(8, rect.top - pad)
      const rawRight = Math.min(vw - 8, rect.right + pad)
      const rawBottom = Math.min(vh - 8, rect.bottom + pad)
      return {
        x: rawX,
        y: rawY,
        w: Math.max(24, rawRight - rawX),
        h: Math.max(24, rawBottom - rawY),
        r: 18,
      }
    }

    const animateToBox = (box, duration = 0.4) => {
      if (activeTween) activeTween.kill()
      activeTween = gsap.to(proxyRef.current, {
        x: box.x,
        y: box.y,
        w: box.w,
        h: box.h,
        r: box.r,
        duration,
        ease: 'power3.out',
        onUpdate: syncDomVisuals,
      })
      setHoleBox({ ...box, hasTarget: box.w > 2 && box.h > 2 })
    }

    if (!currentStep.selector) {
      const vw = window.innerWidth || 390
      const vh = window.innerHeight || 844
      animateToBox({ x: vw / 2, y: vh / 2, w: 0, h: 0, r: 24 }, 0.34)
      return () => {
        if (activeTween) activeTween.kill()
      }
    }

    const pollAndTrack = () => {
      const el = document.querySelector(currentStep.selector)
      if (el) {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) {
          if (currentStep.scrollToTarget && !scrolledOnce) {
            scrolledOnce = true
            scrollSmoothlyToEl(el)
          }
          const nextBox = computeTargetBox(el)
          animateToBox(nextBox, attempts === 0 ? 0.42 : 0.24)
        }
      } else if (attempts < 45) {
        attempts += 1
        rafId = requestAnimationFrame(pollAndTrack)
        return
      }
    }

    // Dar un pequeño margen cuando hay cambio de sección o apertura de cápsula/modal
    const timer = setTimeout(() => {
      pollAndTrack()
    }, 90)

    // Re-sincronizar suavemente durante scroll de Lenis o redimensionado
    const handleViewportShift = () => {
      if (!currentStep.selector) return
      const el = document.querySelector(currentStep.selector)
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      const nextBox = computeTargetBox(el)
      animateToBox(nextBox, 0.12)
    }

    window.addEventListener('scroll', handleViewportShift, { passive: true })
    window.addEventListener('resize', handleViewportShift)

    // Muestreos adicionales tras terminar animaciones de sección/modal y desaceleración de Lenis
    const settleTimer = setTimeout(handleViewportShift, 420)
    const settleTimer2 = setTimeout(handleViewportShift, 720)

    return () => {
      clearTimeout(timer)
      clearTimeout(settleTimer)
      clearTimeout(settleTimer2)
      cancelAnimationFrame(rafId)
      if (activeTween) activeTween.kill()
      window.removeEventListener('scroll', handleViewportShift)
      window.removeEventListener('resize', handleViewportShift)
    }
  }, [active, currentStep, scrollSmoothlyToEl, syncDomVisuals])

  // Animación GSAP de entrada inicial del overlay y transición de la tarjeta explicativa en cada paso
  useGSAP(
    () => {
      if (!active) return
      if (rootRef.current && stepIdx === 0) {
        gsap.fromTo(
          rootRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.3, ease: 'power2.out' }
        )
      }
      if (tooltipRef.current) {
        gsap.fromTo(
          tooltipRef.current,
          { opacity: 0, y: 12, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'power3.out', force3D: true }
        )
      }
    },
    { dependencies: [active, stepIdx] }
  )

  const finishAndClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    vibrateSoft(10)
    setShowQuoteModal(false)
    closeNewOrder()
    closeMobileNav()
    if (tab !== 'panel') navigateTo('panel')
    scrollSmoothlyTop()

    if (rootRef.current) {
      gsap.to(rootRef.current, {
        opacity: 0,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: () => {
          closingRef.current = false
          onClose()
        },
      })
    } else {
      closingRef.current = false
      onClose()
    }
  }, [closeMobileNav, closeNewOrder, navigateTo, onClose, scrollSmoothlyTop, setShowQuoteModal, tab])

  const handleNext = () => {
    vibrateSoft(8)
    if (stepIdx >= steps.length - 1) {
      finishAndClose()
      return
    }
    // Si el usuario pulsa "Siguiente" en un paso interactivo sin haber tocado el botón, ejecutamos la acción o saltamos limpio
    if (currentStep.id === 'nav-home' && !isMobileNavOpen) {
      // Saltar el sub-paso de la cápsula si decidió darle Siguiente directo
      setStepIdx((i) => Math.min(steps.length - 1, i + 2))
      return
    }
    if (currentStep.id === 'cotizacion-btn' && !showQuoteModal) {
      setShowQuoteModal(true)
      return
    }
    if (currentStep.id === 'nuevo-pedido-btn' && !showNewOrder) {
      openNewOrder()
      return
    }
    setStepIdx((i) => Math.min(steps.length - 1, i + 1))
  }

  const handlePrev = () => {
    vibrateSoft(8)
    if (stepIdx <= 0) return
    if (currentStep.id === 'nav-capsule') {
      closeMobileNav()
    } else if (currentStep.id === 'cotizacion-modal') {
      setShowQuoteModal(false)
    } else if (currentStep.id === 'nuevo-pedido-modal') {
      closeNewOrder()
    }
    setStepIdx((i) => Math.max(0, i - 1))
  }

  if (!active || !currentStep) return null

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844

  // Posicionamiento inteligente de la tarjeta explicativa para no tapar el botón iluminado
  let tooltipStyle = {}
  if (!holeBox.hasTarget) {
    tooltipStyle = {
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
    }
  } else if (currentStep.preferTopTooltip) {
    tooltipStyle = {
      left: '50%',
      top: 18,
      transform: 'translateX(-50%)',
    }
  } else if (currentStep.dockBottom) {
    tooltipStyle = {
      left: '50%',
      bottom: 16,
      transform: 'translateX(-50%)',
    }
  } else {
    const spaceBelow = vh - (holeBox.y + holeBox.h) - 18
    const spaceAbove = holeBox.y - 18
    if (spaceBelow >= 210 || spaceBelow >= spaceAbove) {
      tooltipStyle = {
        left: '50%',
        top: Math.min(vh - 220, Math.max(16, holeBox.y + holeBox.h + 16)),
        transform: 'translateX(-50%)',
      }
    } else {
      tooltipStyle = {
        left: '50%',
        bottom: Math.max(16, vh - holeBox.y + 16),
        transform: 'translateX(-50%)',
      }
    }
  }

  const isFirst = stepIdx === 0
  const isLast = stepIdx === steps.length - 1

  return createPortal(
    <div ref={rootRef} className="tour-root" role="dialog" aria-modal="true" aria-label="Tutorial guiado">
      {/* Fondo oscuro + blur con recorte luminoso animado por GSAP */}
      <div ref={backdropRef} className="tour-backdrop" />

      {/* Escudo de toques: en pasos interactivos deja libre únicamente el área recortada */}
      {currentStep.interactive && holeBox.hasTarget ? (
        <>
          <div
            className="tour-guard"
            style={{ left: 0, top: 0, width: vw, height: Math.max(0, holeBox.y) }}
          />
          <div
            className="tour-guard"
            style={{
              left: 0,
              top: holeBox.y + holeBox.h,
              width: vw,
              height: Math.max(0, vh - (holeBox.y + holeBox.h)),
            }}
          />
          <div
            className="tour-guard"
            style={{
              left: 0,
              top: holeBox.y,
              width: Math.max(0, holeBox.x),
              height: holeBox.h,
            }}
          />
          <div
            className="tour-guard"
            style={{
              left: holeBox.x + holeBox.w,
              top: holeBox.y,
              width: Math.max(0, vw - (holeBox.x + holeBox.w)),
              height: holeBox.h,
            }}
          />
        </>
      ) : (
        <div className="tour-guard" style={{ inset: 0 }} />
      )}

      {/* Anillo luminoso pulsante alrededor del elemento destacado */}
      <div
        ref={ringRef}
        className={`tour-ring ${currentStep.interactive ? 'interactive' : ''}`}
        aria-hidden="true"
      />

      {/* Tarjeta ejecutiva de explicación */}
      <div ref={tooltipRef} className="tour-tooltip" style={tooltipStyle}>
        <div className="tour-tooltip-top">
          <span className="tour-step-badge">{currentStep.badge}</span>
          <button
            type="button"
            className="tour-skip-btn"
            onClick={finishAndClose}
            aria-label="Saltar tutorial"
          >
            Saltar ×
          </button>
        </div>

        <h3 className="tour-title">{currentStep.title}</h3>
        <p className="tour-desc">{currentStep.desc}</p>

        {currentStep.interactive && (
          <div className="tour-interactive-pill">
            <span className="tour-interactive-dot" />
            <span>{currentStep.interactiveHint}</span>
          </div>
        )}

        {/* Barra de progreso y controles */}
        <div className="tour-footer">
          <div className="tour-progress-wrap">
            <span className="tour-counter">
              {stepIdx + 1} / {steps.length}
            </span>
            <div className="tour-progress-bar">
              <div
                className="tour-progress-fill"
                style={{ width: `${Math.round(((stepIdx + 1) / steps.length) * 100)}%` }}
              />
            </div>
          </div>

          <div className="tour-actions">
            {!isFirst && (
              <button type="button" className="tour-btn-sec" onClick={handlePrev}>
                Anterior
              </button>
            )}
            <button type="button" className="tour-btn-pri" onClick={handleNext}>
              {isFirst
                ? 'Empezar tour'
                : isLast
                ? '¡Listo, empezar!'
                : currentStep.interactive
                ? 'Siguiente →'
                : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
