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

  tl.set(card, { transformOrigin: '50% 100%' })
    .to(card, {
      scaleX: 0.74,
      scaleY: 1.16,
      y: 26,
      skewX: -3,
      borderRadius: '34px 34px 80px 80px',
      duration: 0.13,
      ease: 'power2.in',
    })
    .to(card, {
      scaleX: 0.06,
      scaleY: 0.1,
      y: Math.min(460, window.innerHeight * 0.56),
      skewX: 6,
      opacity: 0,
      filter: 'blur(6px)',
      duration: 0.21,
      ease: 'power4.in',
    })
    .to(
      backdrop,
      {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
      },
      '-=0.18'
    )
}
