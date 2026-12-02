'use client'
import { useEffect, useRef, useState } from 'react'

// Ajoute la classe .is-in quand l'élément entre à l'écran (une seule fois).
// Toutes les animations d'apparition sont en CSS (globals.css, bloc « Reveal »),
// et ne s'activent que si <html> a la classe .rv (posée par un mini-script dans layout.jsx)
// → sans JS, tout reste visible.
// NB : .is-in est un ÉTAT React (pas un classList.add) — sinon un re-rendu de React
// réécrit className, efface .is-in et la section redevient invisible.
export default function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { setInView(true); return }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); io.disconnect() }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return <Tag ref={ref} data-reveal="" className={`${className}${inView ? ' is-in' : ''}`} {...rest}>{children}</Tag>
}
