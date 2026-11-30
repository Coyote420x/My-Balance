import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

/**
 * Contador animado estilo React Bits CountUp impulsado por GSAP
 */
export default function AnimatedCounter({ value = 0, formatter = (v) => String(Math.round(v)) }) {
  const numValue = Number(value) || 0
  const [display, setDisplay] = useState(() => formatter(numValue))
  const proxyRef = useRef({ val: numValue })
  const formatterRef = useRef(formatter)

  useEffect(() => {
    formatterRef.current = formatter
  }, [formatter])

  useEffect(() => {
    const tween = gsap.to(proxyRef.current, {
      val: numValue,
      duration: 0.52,
      ease: 'power3.out',
      onUpdate: () => {
        setDisplay(formatterRef.current(Math.round(proxyRef.current.val)))
      },
    })
    return () => {
      tween.kill()
    }
  }, [numValue])

  return <span>{display}</span>
}
