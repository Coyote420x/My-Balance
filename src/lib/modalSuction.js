import gsap from 'gsap'

/**
 * Animación GSAP estilo "agujero negro / succión fluida hacia abajo" al cerrar cualquier modal.
 * Deforma la tarjeta (estiramiento + estrechamiento) mientras es succionada hacia el borde inferior.
 */
export function suctionClose(eventOrEl, onDone) {
  let backdrop = null
  if (eventOrEl?.currentTarget && typeof eventOrEl.currentTarget.closest === 'function') {
    backdrop = eventOrEl.currentTarget.closest('.modal-backdrop')
  } else if (eventOrEl?.target && typeof eventOrEl.target.closest === 'function') {
    backdrop = eventOrEl.target.closest('.modal-backdrop')
  } else if (eventOrEl instanceof HTMLElement) {
    backdrop = eventOrEl.closest('.modal-backdrop') || eventOrEl
  }

  const card = backdrop?.querySelector('.receipt-card')
  if (!backdrop || !card || card.dataset.sucking === '1') {
    onDone?.()
    return
  }

  card.dataset.sucking = '1'
  gsap.killTweensOf([card, backdrop])

  const tl = gsap.timeline({
    onComplete: () => {
      delete card.dataset.sucking
      onDone?.()
    },
  })

  tl.set(card, { transformOrigin: '50% 50%', force3D: true })
    // 1. Pequeño rebote hacia abajo
    .to(card, {
      y: 18,
      scale: 0.97,
      duration: 0.09,
      ease: 'power2.out',
      force3D: true,
    })
    // 2. Sube rápido hacia arriba hasta desaparecer
    .to(card, {
      y: -Math.min(260, window.innerHeight * 0.34),
      scale: 0.93,
      opacity: 0,
      duration: 0.17,
      ease: 'power3.in',
      force3D: true,
    })
    .to(
      backdrop,
      {
        opacity: 0,
        duration: 0.16,
        ease: 'power2.in',
      },
      '-=0.14'
    )
}
