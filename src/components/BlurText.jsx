'use client'

import { motion, MotionConfig } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'

const AXES = { top: ['y', -1], bottom: ['y', 1], left: ['x', -1], right: ['x', 1] }
const blurTo = px => `blur(${Math.max(0, px)}px)`

function effectValues(effect, direction, blur, distance) {
  const [axis, sign] = AXES[direction] || AXES.top
  if (effect === 'focus') return { from: { filter: blurTo(blur * 1.4), opacity: 0.2, scale: 1.08 }, to: { filter: blurTo(0), opacity: 1, scale: 1 }, exit: { filter: blurTo(blur), opacity: 0 } }
  if (effect === 'zoom') return { from: { filter: blurTo(blur), opacity: 0, scale: 1.2, [axis]: sign * distance * 0.35 }, to: { filter: blurTo(0), opacity: 1, scale: 1, [axis]: 0 }, exit: { filter: blurTo(blur), opacity: 0, scale: 0.9 } }
  return { from: { filter: blurTo(blur), opacity: 0, [axis]: sign * distance }, to: { filter: blurTo(0), opacity: 1, [axis]: 0 }, exit: { filter: blurTo(blur), opacity: 0, [axis]: -sign * distance * 0.5 } }
}

export default function BlurText({
  text = '', delay = 200, className = '', animateBy = 'words', direction = 'top', threshold = 0.1,
  rootMargin = '0px', onAnimationComplete, stepDuration = 0.35, blur = 10, distance = 50,
  effect = 'blur', staggerFrom = 'start', trigger = 'view', loop = false, loopDelay = 2, color
}) {
  const ref = useRef(null)
  const [phase, setPhase] = useState(trigger === 'view' ? 'from' : trigger === 'load' ? 'in' : 'rest')
  const fx = useMemo(() => effectValues(effect, direction, blur, distance), [effect, direction, blur, distance])
  const pieces = useMemo(() => {
    if (animateBy === 'chars') return Array.from(text).map((content, index) => ({ content, index }))
    return text.split(' ').map((word, index) => ({ content: `${word}${index < text.split(' ').length - 1 ? '\u00a0' : ''}`, index }))
  }, [text, animateBy])

  useEffect(() => {
    if (phase !== 'from') return undefined
    if (trigger === 'load') return setPhase('in')
    const node = ref.current
    if (!node) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setPhase('in'); observer.disconnect() }
    }, { threshold, rootMargin })
    observer.observe(node)
    return () => observer.disconnect()
  }, [phase, trigger, threshold, rootMargin])

  useEffect(() => {
    if (phase !== 'in') return undefined
    const timer = window.setTimeout(() => {
      onAnimationComplete?.()
      setPhase(loop ? 'out' : 'complete')
    }, pieces.length * (delay / 1000) + stepDuration * 1000)
    return () => window.clearTimeout(timer)
  }, [phase, pieces.length, delay, stepDuration, loop, onAnimationComplete])

  const replay = () => { if (phase === 'rest' || phase === 'in' || phase === 'complete') setPhase('out') }
  useEffect(() => { if (phase !== 'out') return undefined; const timer = window.setTimeout(() => setPhase('in'), stepDuration * 1000); return () => window.clearTimeout(timer) }, [phase, stepDuration])

  return <MotionConfig reducedMotion="user"><p ref={ref} className={`${className} blur-text--${phase}`} style={{ display: 'flex', flexWrap: 'wrap', color }} onClick={trigger === 'click' ? replay : undefined}>
    <span className="sr-only">{text}</span>
    {pieces.map(({ content, index }) => <motion.span key={`${content}-${index}`} aria-hidden="true" initial={phase === 'rest' || phase === 'complete' ? false : fx.from} animate={phase === 'in' || phase === 'rest' || phase === 'complete' ? fx.to : phase === 'out' ? fx.exit : fx.from} transition={{ duration: stepDuration, delay: index * delay / 1000, ease: [0.22, 1, 0.36, 1] }} style={{ display: 'inline-block', willChange: 'transform, filter, opacity' }}>{content}</motion.span>)}
  </p></MotionConfig>
}
