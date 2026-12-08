import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useLenis } from 'lenis/react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { vibrateSoft } from '../lib/haptics'

function buildSteps(isMobile, isResell = false) {
  const steps = [
    {
      id: 'welcome',
      badge: 'GUÍA INTERACTIVA',
      title: 'Bienvenido a My Balance',
      desc: 'Te mostraremos paso a paso cómo crear insumos, productos, cotizaciones, pedidos, cronograma Gantt, finanzas y personalización sin alterar tus datos.',
      selector: null,
      shape: 'rect',
      tab: 'panel',
    },
    isMobile
      ? {
          id: 'nav-home',
          badge: 'MENÚ PRINCIPAL',
          title: 'La Casita: todo a un pulgar',
          desc: 'Este es tu menú principal. Tócalo ahora para desplegar todas tus secciones cerca de tu dedo.',
          selector: '[data-tour="fab-home"]',
          shape: 'circle',
          pad: 8,
          tab: 'panel',
          tooltipPlace: 'above',
          interactive: true,
          interactiveHint: 'Toca el botón iluminado para abrir el menú',
        }
      : {
          id: 'nav-desktop',
          badge: 'MENÚ PRINCIPAL',
          title: 'Navegación principal',
          desc: 'Desde esta barra lateral te mueves al instante entre Panel, Producción, Finanzas, Inventario, Productos, Configuración y Perfil.',
          selector: '[data-tour="desktop-nav"]',
          shape: 'rect',
          pad: 8,
          tab: 'panel',
          tooltipPlace: 'below',
        },
  ]

  if (isMobile) {
    steps.push({
      id: 'nav-capsule',
      badge: 'ORDEN ERGONÓMICO',
      title: 'Secciones de abajo hacia arriba',
      desc: 'Lo que más usas queda abajo cerca del pulgar: Panel, Producción, Finanzas, Inventario, Productos, Configuración y Perfil.',
      selector: '[data-tour="fab-pill"]',
      shape: 'rect',
      pad: 10,
      tab: 'panel',
      tooltipPlace: 'above',
    })
  }

  steps.push(
    isResell
      ? {
          id: 'inventario-resell',
          badge: 'PASO 1 · INVENTARIO',
          title: '1. Crea tu Inventario de Productos',
          desc: 'Aquí registras los productos que compras y vendes con su precio de venta, costo de compra y unidades disponibles. Si bajan del 30%, recibirás una alerta roja.',
          selector: '[data-tour="btn-add-material"]',
          shape: 'rect',
          pad: 12,
          tab: 'inventario',
          scrollTop: true,
          tooltipPlace: 'below',
        }
      : {
          id: 'inventario-btn',
          badge: 'PASO 1 · INVENTARIO',
          title: '1. Agrega tus Insumos primero',
          desc: 'Todo empieza aquí. Toca este botón para ver el formulario donde registras tus materiales, stock actual y alertas del 30%.',
          selector: '[data-tour="btn-add-material"]',
          shape: 'rect',
          pad: 12,
          tab: 'inventario',
          scrollTop: true,
          tooltipPlace: 'below',
          interactive: true,
          interactiveHint: 'Toca + Agregar insumo para abrirlo',
        },
    ...(isResell
      ? []
      : [
          {
            id: 'inventario-modal',
            badge: 'FORMULARIO DE INSUMO',
            title: 'Control automático de stock',
            desc: 'Define nombre, unidad de medida, stock actual, cantidad suficiente y paquete estándar de reposición. Cuando baje del 30%, te avisará en rojo.',
            selector: '[data-tour="modal-material"]',
            shape: 'rect',
            pad: 6,
            tab: 'inventario',
            tooltipPlace: 'dock-bottom',
            allowScrollInside: true,
            scrollHint: 'Desliza la ventana hacia arriba o abajo para ver todo',
          },
          {
            id: 'productos-btn',
            badge: 'PASO 2 · CATÁLOGO',
            title: '2. Crea tus Productos y Recetas',
            desc: 'Ahora toca este botón para ver cómo configurar precio, inversión, tiempo productivo y los insumos que consume cada producto.',
            selector: '[data-tour="btn-add-product"]',
            shape: 'rect',
            pad: 12,
            tab: 'productos',
            scrollTop: true,
            tooltipPlace: 'below',
            interactive: true,
            interactiveHint: 'Toca + Agregar producto para abrirlo',
          },
          {
            id: 'productos-modal',
            badge: 'FORMULARIO DE PRODUCTO',
            title: 'Precios, mano de obra y recetas',
            desc: 'Aquí defines precio, inversión, mano de obra opcional, horas con minutos exactos, descuentos y los insumos que se descontarán solos en cada pedido.',
            selector: '[data-tour="modal-product"]',
            shape: 'rect',
            pad: 6,
            tab: 'productos',
            tooltipPlace: 'dock-bottom',
            allowScrollInside: true,
            scrollHint: 'Desliza la ventana hacia arriba o abajo para ver todo',
          },
        ]),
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
      tooltipPlace: isMobile ? 'above' : 'below',
      interactive: true,
      interactiveHint: 'Toca el botón de Cotización para verlo',
    },
    {
      id: 'cotizacion-modal',
      badge: 'ENVÍO A WHATSAPP',
      title: 'Cotiza, catálogo PDF y QR',
      desc: 'Suma productos para cotizar por WhatsApp o toca "Catálogo de productos (PDF y QR)" arriba para subir fotos, compartir tu catálogo en PDF o generar tu QR público.',
      selector: '[data-tour="modal-quote"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      tooltipPlace: 'dock-bottom',
      allowScrollInside: true,
      scrollHint: 'Desliza la ventana para revisar hasta abajo',
    },
    {
      id: 'nuevo-pedido-btn',
      badge: 'PASO 4 · AGENDAR',
      title: '4. Agendar Nuevo Pedido',
      desc: 'Cuando el cliente confirme su compra, toca este botón para registrar el pedido en tu cola automática.',
      selector: isMobile ? '[data-tour="fab-new-order"]' : '[data-tour="desktop-new-order"]',
      shape: isMobile ? 'circle' : 'rect',
      pad: 8,
      tab: 'panel',
      scrollTop: true,
      tooltipPlace: isMobile ? 'above' : 'below',
      interactive: true,
      interactiveHint: 'Toca Nuevo Pedido para abrir la ventana',
    },
    {
      id: 'nuevo-pedido-modal',
      badge: 'PEDIDOS MULTIPRODUCTO',
      title: 'Todo en un solo pedido',
      desc: 'Selecciona clientes recurrentes con WhatsApp, agrega varios productos, registra el abono recibido y define prioridad o fecha de inicio opcional.',
      selector: '[data-tour="modal-new-order"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      tooltipPlace: 'dock-bottom',
      allowScrollInside: true,
      scrollHint: 'Desliza la ventana para revisar todos los campos',
    },
    {
      id: 'cronograma-lista',
      badge: 'PASO 5 · CRONOGRAMA',
      title: '5. Cronograma en vista Lista',
      desc: 'Organiza automáticamente tu cola de pedidos respetando tu horario laboral y descansos. Con el lápiz ajustas tus horas y días libres.',
      selector: '[data-tour="card-cronograma"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
      tooltipPlace: 'below',
    },
    {
      id: 'cronograma-gantt',
      badge: 'DIAGRAMA DE TIEMPO',
      title: 'Vista Gantt del Cronograma',
      desc: 'Cambia a Gantt cuando quieras ver visualmente en bloques qué días y horas ocupa cada pedido en tu línea de producción.',
      selector: '[data-tour="card-cronograma"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
      tooltipPlace: 'below',
    },
    {
      id: 'calendario',
      badge: 'ORGANIZACIÓN DIARIA',
      title: '6. Calendario y Anotaciones',
      desc: 'Consulta los festivos oficiales de tu país, identifica entregas del mes y guarda notas o recordatorios tocando cualquier día.',
      selector: '[data-tour="card-calendario"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
      tooltipPlace: 'below',
    },
    {
      id: 'analitica',
      badge: 'ALTO NIVEL EJECUTIVO',
      title: '7. Rendimiento y Mejores Clientes',
      desc: 'Analiza tus ingresos por semana, mes o año. Toca la gráfica, Productos más vendidos o Mejores clientes para ampliarlos a pantalla completa.',
      selector: '[data-tour="card-analitica"]',
      shape: 'rect',
      pad: 6,
      tab: 'panel',
      scrollToTarget: true,
      tooltipPlace: 'above',
    },
    {
      id: 'finanzas',
      badge: 'DINERO REAL',
      title: '8. Inversión, Mano de Obra y Ganancias',
      desc: 'Cada ingreso cubre primero tu inversión, luego la mano de obra y el resto suma a Ganancias Netas. Toca cualquier movimiento para su comprobante oficial y exporta tu Balance desde Producción.',
      selector: '[data-tour="finanzas-kpis"]',
      shape: 'rect',
      pad: 6,
      tab: 'finanzas',
      scrollTop: true,
      tooltipPlace: 'below',
    },
    {
      id: 'config-temas',
      badge: 'CONFIGURACIÓN · TEMAS',
      title: '9. Personaliza tu apariencia',
      desc: 'Elige entre Claro, Oscuro, Automático, 13 Temas Básicos, Temas Premium o crea tu propia combinación en Custom.',
      selector: '[data-tour="config-temas"]',
      shape: 'rect',
      pad: 6,
      tab: 'configuracion',
      scrollTop: true,
      tooltipPlace: 'below',
    },
    {
      id: 'config-datos',
      badge: 'DATOS Y ALMACENAMIENTO',
      title: 'Nube, Caché y Copias (.json)',
      desc: 'Controla tu espacio en la nube (400 KB), limpia la caché del celular sin perder datos, y descarga o restaura copias de seguridad (.json).',
      selector: '[data-tour="config-datos"]',
      shape: 'rect',
      pad: 6,
      tab: 'configuracion',
      scrollToTarget: true,
      tooltipPlace: 'above',
    },
    {
      id: 'config-extras',
      badge: 'CONFIGURACIÓN · EXTRAS',
      title: 'Seguridad, Permisos y Cuenta',
      desc: 'Protege con PIN de 4 dígitos o Huella, cambia entre Creo desde 0 y Compro y vendo, revisa permisos o restablece/elimina tu cuenta.',
      selector: '[data-tour="config-seguridad"]',
      shape: 'rect',
      pad: 6,
      tab: 'configuracion',
      scrollToTarget: true,
      tooltipPlace: 'above',
    },
    {
      id: 'perfil',
      badge: 'TU IDENTIDAD',
      title: '10. Perfil y Foto',
      desc: 'En Perfil ves los datos de tu empresa y puedes elegir entre 34 avatares o subir tu propia foto desde la galería.',
      selector: '[data-tour="card-perfil"]',
      shape: 'rect',
      pad: 6,
      tab: 'perfil',
      scrollTop: true,
      tooltipPlace: 'dock-bottom',
      allowScrollInside: true,
    },
    {
      id: 'ayuda-final',
      badge: 'TODO LISTO',
      title: 'Centro de Ayuda (?) siempre a mano',
      desc: 'Cuando quieras consultar la guía desplegable, resolver dudas frecuentes o repetir este tutorial, toca este botón de ayuda (?).',
      selector: '[data-tour="btn-help"]',
      shape: 'circle',
      pad: 8,
      tab: 'panel',
      scrollTop: true,
      tooltipPlace: 'below',
    }
  )

  return steps
}

export default function SpotlightTutorial({
  active,
  businessMode = 'create',
  onClose,
  tab,
  navigateTo,
  isMobileNavOpen,
  openMobileNav,
  closeMobileNav,
  hasMaterialModal,
  openMaterialModal,
  closeMaterialModal,
  hasProductModal,
  openProductModal,
  closeProductModal,
  showQuoteModal,
  setShowQuoteModal,
  showNewOrder,
  openNewOrder,
  closeNewOrder,
  setScheduleViewMode,
}) {
  const lenis = useLenis()
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : true
  )
  const steps = useMemo(() => buildSteps(isMobile, businessMode === 'resell'), [isMobile, businessMode])
  const [stepIdx, setStepIdx] = useState(0)
  const [holeBox, setHoleBox] = useState({ x: 0, y: 0, w: 0, h: 0, r: 0, hasTarget: false })
  const [tipHeight, setTipHeight] = useState(210)

  const rootRef = useRef(null)
  const maskRectRef = useRef(null)
  const glowRectRef = useRef(null)
  const ringRectRef = useRef(null)
  const tooltipRef = useRef(null)
  const tooltipInitRef = useRef(false)
  const closingRef = useRef(false)

  const proxyRef = useRef({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 195,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 420,
    w: 0,
    h: 0,
    r: 24,
  })

  useEffect(() => {
    if (!active) {
      tooltipInitRef.current = false
      return
    }
    setStepIdx(0)
    tooltipInitRef.current = false
    closingRef.current = false
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [active])

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)]

  // Medir la altura real de la tarjeta explicativa en cada paso para evitar recortes
  useLayoutEffect(() => {
    if (!active || !tooltipRef.current) return
    const h = tooltipRef.current.offsetHeight
    if (h > 40) setTipHeight(h)
  }, [active, stepIdx, currentStep?.id])

  const syncDomVisuals = useCallback(() => {
    const { x, y, w, h, r } = proxyRef.current
    const hasHole = w > 2 && h > 2
    const safeW = hasHole ? w : 0
    const safeH = hasHole ? h : 0
    const safeR = hasHole ? Math.max(0, Math.min(r, w / 2, h / 2)) : 0
    const rects = [maskRectRef.current, glowRectRef.current, ringRectRef.current]
    for (const el of rects) {
      if (!el) continue
      el.setAttribute('x', x)
      el.setAttribute('y', y)
      el.setAttribute('width', safeW)
      el.setAttribute('height', safeH)
      el.setAttribute('rx', safeR)
      el.setAttribute('ry', safeR)
    }
    if (glowRectRef.current) glowRectRef.current.style.opacity = hasHole ? '1' : '0'
    if (ringRectRef.current) ringRectRef.current.style.opacity = hasHole ? '1' : '0'
  }, [])

  const scrollSmoothlyTop = useCallback(() => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 0.48 })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [lenis])

  const scrollSmoothlyToEl = useCallback(
    (el, place = 'below') => {
      if (!el) return
      // Si la tarjeta explicativa va ARRIBA, desplazamos el elemento hacia la parte inferior dejando espacio libre arriba.
      // Si va ABAJO, lo alineamos cerca de la parte superior (debajo del topbar) dejando espacio libre abajo.
      const offset = place === 'above' ? -(tipHeight + 36) : -74
      if (lenis) {
        lenis.scrollTo(el, { offset, duration: 0.56 })
      } else {
        const y = el.getBoundingClientRect().top + window.scrollY + offset
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
      }
    },
    [lenis, tipHeight]
  )

  // Preparar vistas, modales y vista Lista/Gantt al entrar en cada paso
  useEffect(() => {
    if (!active || !currentStep) return

    if (currentStep.id !== 'inventario-modal' && hasMaterialModal) closeMaterialModal()
    if (currentStep.id !== 'productos-modal' && hasProductModal) closeProductModal()
    if (currentStep.id !== 'cotizacion-modal' && showQuoteModal) setShowQuoteModal(false)
    if (currentStep.id !== 'nuevo-pedido-modal' && showNewOrder) closeNewOrder()
    if (currentStep.id !== 'nav-capsule' && isMobileNavOpen) closeMobileNav()

    // Abrir modales/cápsula si el usuario navegó con Siguiente/Anterior directo al paso
    if (currentStep.id === 'nav-capsule' && !isMobileNavOpen) openMobileNav?.()
    if (currentStep.id === 'inventario-modal' && !hasMaterialModal) openMaterialModal()
    if (currentStep.id === 'productos-modal' && !hasProductModal) openProductModal()
    if (currentStep.id === 'cotizacion-modal' && !showQuoteModal) setShowQuoteModal(true)
    if (currentStep.id === 'nuevo-pedido-modal' && !showNewOrder) openNewOrder()

    if (currentStep.id === 'cronograma-lista') setScheduleViewMode?.('lista')
    if (currentStep.id === 'cronograma-gantt') setScheduleViewMode?.('gantt')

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

  // Auto-avance en pasos interactivos (solo en transición real cerrado -> abierto)
  const prevFlagsRef = useRef({
    nav: isMobileNavOpen,
    mat: hasMaterialModal,
    prod: hasProductModal,
    quote: showQuoteModal,
    order: showNewOrder,
    stepId: currentStep?.id,
  })

  useEffect(() => {
    const prev = prevFlagsRef.current
    const sameStep = prev.stepId === currentStep?.id
    prevFlagsRef.current = {
      nav: isMobileNavOpen,
      mat: hasMaterialModal,
      prod: hasProductModal,
      quote: showQuoteModal,
      order: showNewOrder,
      stepId: currentStep?.id,
    }
    if (!active || !currentStep || !sameStep) return

    if (currentStep.id === 'nav-home' && !prev.nav && isMobileNavOpen) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    } else if (currentStep.id === 'inventario-btn' && !prev.mat && hasMaterialModal) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    } else if (currentStep.id === 'productos-btn' && !prev.prod && hasProductModal) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    } else if (currentStep.id === 'cotizacion-btn' && !prev.quote && showQuoteModal) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    } else if (currentStep.id === 'nuevo-pedido-btn' && !prev.order && showNewOrder) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1))
    }
  }, [
    active,
    currentStep,
    isMobileNavOpen,
    hasMaterialModal,
    hasProductModal,
    showQuoteModal,
    showNewOrder,
    steps.length,
  ])

  // Localizar elemento, habilitar scroll invisible en modales y animar recorte con GSAP
  useEffect(() => {
    if (!active || !currentStep) return

    let rafId = 0
    let attempts = 0
    let scrolledOnce = false
    let activeTween = null
    let scrollableEl = null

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

    const animateToBox = (box, duration = 0.38) => {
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
      animateToBox({ x: vw / 2, y: vh / 2, w: 0, h: 0, r: 24 }, 0.32)
      return () => {
        if (activeTween) activeTween.kill()
      }
    }

    const applyScrollableClass = (el) => {
      if (currentStep.allowScrollInside && el && el.classList) {
        scrollableEl = el
        el.classList.add('tour-scrollable-modal')
      }
    }

    const pollAndTrack = () => {
      const el = document.querySelector(currentStep.selector)
      if (el) {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) {
          applyScrollableClass(el)
          if (currentStep.scrollToTarget && !scrolledOnce) {
            scrolledOnce = true
            scrollSmoothlyToEl(el, currentStep.tooltipPlace || 'below')
          }
          const nextBox = computeTargetBox(el)
          animateToBox(nextBox, attempts === 0 ? 0.4 : 0.22)
          return
        }
      }
      if (attempts < 48) {
        attempts += 1
        rafId = requestAnimationFrame(pollAndTrack)
      }
    }

    const timer = setTimeout(pollAndTrack, 100)

    // Ajuste fino de precisión cuando terminan las animaciones de entrada de sección, cápsula o modal (tanto en Siguiente como en Anterior)
    const precisionTimer = setTimeout(() => {
      if (!currentStep.selector) return
      const el = document.querySelector(currentStep.selector)
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      applyScrollableClass(el)
      const exactBox = computeTargetBox(el)
      const cur = proxyRef.current
      const drifted =
        Math.abs(exactBox.x - cur.x) > 1.5 ||
        Math.abs(exactBox.y - cur.y) > 1.5 ||
        Math.abs(exactBox.w - cur.w) > 1.5 ||
        Math.abs(exactBox.h - cur.h) > 1.5
      if (drifted) {
        animateToBox(exactBox, 0.18)
      } else {
        setHoleBox({ ...exactBox, hasTarget: exactBox.w > 2 && exactBox.h > 2 })
      }
    }, 430)

    const handleViewportShift = () => {
      if (!currentStep.selector) return
      const el = document.querySelector(currentStep.selector)
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      applyScrollableClass(el)
      const nextBox = computeTargetBox(el)
      // Actualizar posición directa en DOM sin disparar re-renders de React durante el scroll
      if (activeTween) activeTween.kill()
      proxyRef.current = { ...nextBox }
      syncDomVisuals()
    }

    let scrollEndTimer = 0
    const handleScrollDebounced = () => {
      handleViewportShift()
      clearTimeout(scrollEndTimer)
      scrollEndTimer = setTimeout(() => {
        if (!currentStep.selector) return
        const el = document.querySelector(currentStep.selector)
        if (!el) return
        const r = el.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) return
        const box = computeTargetBox(el)
        setHoleBox({ ...box, hasTarget: box.w > 2 && box.h > 2 })
      }, 120)
    }

    window.addEventListener('scroll', handleScrollDebounced, { passive: true })
    window.addEventListener('resize', handleScrollDebounced)

    return () => {
      clearTimeout(timer)
      clearTimeout(precisionTimer)
      clearTimeout(scrollEndTimer)
      cancelAnimationFrame(rafId)
      if (activeTween) activeTween.kill()
      if (scrollableEl) scrollableEl.classList.remove('tour-scrollable-modal')
      window.removeEventListener('scroll', handleScrollDebounced)
      window.removeEventListener('resize', handleScrollDebounced)
    }
  }, [active, currentStep, scrollSmoothlyToEl, syncDomVisuals])

  const computedTop = useMemo(() => {
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844
    const M = 14
    const G = 14
    const safeTipH = Math.min(tipHeight || 205, vh - M * 2)
    if (!holeBox.hasTarget || !currentStep) {
      return Math.round((vh - safeTipH) / 2)
    }
    const place = currentStep.tooltipPlace || 'auto'
    const belowTop = holeBox.y + holeBox.h + G
    const aboveTop = holeBox.y - safeTipH - G
    const fitsBelow = belowTop + safeTipH <= vh - M
    const fitsAbove = aboveTop >= M

    let nextTop = Math.round((vh - safeTipH) / 2)
    if (place === 'dock-bottom') {
      nextTop = vh - safeTipH - M
    } else if (place === 'below') {
      if (fitsBelow) nextTop = belowTop
      else if (fitsAbove) nextTop = aboveTop
      else nextTop = vh - safeTipH - M
    } else if (place === 'above') {
      if (fitsAbove) nextTop = aboveTop
      else if (fitsBelow) nextTop = belowTop
      else nextTop = M
    } else {
      const spaceBelow = vh - (holeBox.y + holeBox.h)
      const spaceAbove = holeBox.y
      nextTop = spaceBelow >= spaceAbove ? belowTop : aboveTop
    }
    return Math.max(M, Math.min(vh - safeTipH - M, Math.round(nextTop)))
  }, [holeBox, tipHeight, currentStep])

  // Deslizamiento fluido en GPU de la tarjeta explicativa hacia cada nueva posición (sin saltos)
  useGSAP(
    () => {
      if (!active) return
      if (rootRef.current && !tooltipInitRef.current) {
        gsap.fromTo(
          rootRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.26, ease: 'power2.out' }
        )
      }
      if (tooltipRef.current) {
        if (!tooltipInitRef.current) {
          tooltipInitRef.current = true
          gsap.fromTo(
            tooltipRef.current,
            { opacity: 0, y: computedTop + 20, scale: 0.96, force3D: true },
            { opacity: 1, y: computedTop, scale: 1, duration: 0.3, ease: 'power3.out', force3D: true }
          )
        } else {
          gsap.to(tooltipRef.current, {
            y: computedTop,
            duration: 0.34,
            ease: 'power3.out',
            force3D: true,
            overwrite: 'auto',
          })
        }
      }
    },
    { dependencies: [active, computedTop] }
  )

  const finishAndClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    vibrateSoft(10)
    closeMaterialModal()
    closeProductModal()
    setShowQuoteModal(false)
    closeNewOrder()
    closeMobileNav()
    setScheduleViewMode?.('lista')
    if (tab !== 'panel') navigateTo('panel')
    scrollSmoothlyTop()

    if (rootRef.current) {
      gsap.to(rootRef.current, {
        opacity: 0,
        duration: 0.22,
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
  }, [
    closeMaterialModal,
    closeMobileNav,
    closeNewOrder,
    closeProductModal,
    navigateTo,
    onClose,
    scrollSmoothlyTop,
    setScheduleViewMode,
    setShowQuoteModal,
    tab,
  ])

  const handleNext = () => {
    vibrateSoft(8)
    if (stepIdx >= steps.length - 1) {
      finishAndClose()
      return
    }
    if (currentStep.id === 'nav-home' && !isMobileNavOpen) {
      setStepIdx((i) => Math.min(steps.length - 1, i + 2))
      return
    }
    if (currentStep.id === 'inventario-btn' && !hasMaterialModal) {
      openMaterialModal()
      return
    }
    if (currentStep.id === 'productos-btn' && !hasProductModal) {
      openProductModal()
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
    if (currentStep.id === 'nav-capsule') closeMobileNav()
    else if (currentStep.id === 'inventario-modal') closeMaterialModal()
    else if (currentStep.id === 'productos-modal') closeProductModal()
    else if (currentStep.id === 'cotizacion-modal') setShowQuoteModal(false)
    else if (currentStep.id === 'nuevo-pedido-modal') closeNewOrder()
    setStepIdx((i) => Math.max(0, i - 1))
  }

  if (!active || !currentStep) return null

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844

  const holeAllowsPointer = (currentStep.interactive || currentStep.allowScrollInside) && holeBox.hasTarget
  const isFirst = stepIdx === 0
  const isLast = stepIdx === steps.length - 1

  return createPortal(
    <div ref={rootRef} className="tour-root" role="dialog" aria-modal="true" aria-label="Tutorial guiado">
      {/* Overlay SVG vectorial 60fps: máscara de recorte + halo neón del color del tema (cero layout, cero box-shadow 9999px) */}
      <svg className="tour-svg-overlay" aria-hidden="true">
        <defs>
          <mask id="tour-spot-mask">
            <rect width="100%" height="100%" fill="white" />
            <rect ref={maskRectRef} x="0" y="0" width="0" height="0" rx="18" ry="18" fill="black" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(10, 14, 28, 0.74)" mask="url(#tour-spot-mask)" />
        <rect
          ref={glowRectRef}
          x="0"
          y="0"
          width="0"
          height="0"
          rx="18"
          ry="18"
          fill="none"
          stroke="var(--primary)"
          strokeOpacity={currentStep.interactive ? '0.42' : '0.28'}
          strokeWidth={currentStep.interactive ? '11' : '8'}
          style={{ opacity: 0 }}
        />
        <rect
          ref={ringRectRef}
          x="0"
          y="0"
          width="0"
          height="0"
          rx="18"
          ry="18"
          fill="none"
          stroke="var(--primary)"
          strokeWidth={currentStep.interactive ? '3' : '2.5'}
          style={{ opacity: 0 }}
        />
      </svg>

      {/* Escudo de toques: deja libre el área recortada cuando el paso es interactivo o desplazable */}
      {holeAllowsPointer ? (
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

      {/* Tarjeta explicativa adaptada al tema activo (posición vertical manejada por GSAP translateY sin saltos) */}
      <div ref={tooltipRef} className="tour-tooltip" style={{ top: 0 }}>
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

        {!currentStep.interactive && currentStep.scrollHint && (
          <div className="tour-interactive-pill">
            <span className="tour-interactive-dot" />
            <span>{currentStep.scrollHint}</span>
          </div>
        )}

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
