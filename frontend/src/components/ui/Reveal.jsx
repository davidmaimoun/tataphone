'use client'
import { useEffect, useRef } from 'react'

// Ajoute la classe .is-in quand l'élément entre à l'écran (une seule fois).
// Toutes les animations d'apparition sont en CSS (globals.css, bloc « Reveal »),
// et ne s'activent que si <html> a la classe .rv (posée par un mini-script dans layout.jsx)
// → sans JS, tout reste visible.
export default function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect() }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <Tag ref={ref} data-reveal="" className={className} {...rest}>{children}</Tag>
}
