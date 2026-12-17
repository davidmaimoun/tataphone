'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

// Visionneuse plein écran des photos produit : flèches, vignettes, Échap, swipe (mobile).
export default function ImageLightbox({ images = [], index = 0, alt = '', onClose }) {
  const [i, setI] = useState(index)
  const [startX, setStartX] = useState(null)
  const N = images.length
  const go = (d) => setI(c => (c + d + N) % N)
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') onClose()
      if (N > 1 && e.key === 'ArrowLeft') go(1)      // RTL : gauche = suivante
      if (N > 1 && e.key === 'ArrowRight') go(-1)
    }
    document.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [N]) // eslint-disable-line react-hooks/exhaustive-deps
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="lbx" role="dialog" aria-modal="true" onClick={onClose}
      onTouchStart={e => setStartX(e.touches[0].clientX)}
      onTouchEnd={e => { if (startX == null || N < 2) return; const dx = e.changedTouches[0].clientX - startX; if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1); setStartX(null) }}>
      <button className="lbx-x" aria-label="סגור" onClick={onClose}><X /></button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={i} src={images[i]} alt={alt} className="lbx-img" onClick={e => e.stopPropagation()} />
      {N > 1 && (
        <>
          <button className="lbx-nav lbx-prev" aria-label="הקודם" onClick={e => { e.stopPropagation(); go(-1) }}><ChevronRight /></button>
          <button className="lbx-nav lbx-next" aria-label="הבא" onClick={e => { e.stopPropagation(); go(1) }}><ChevronLeft /></button>
          <div className="lbx-thumbs" onClick={e => e.stopPropagation()}>
            {images.map((src, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <button key={k} onClick={() => setI(k)} className={k === i ? 'on' : ''}><img src={src} alt="" /></button>
            ))}
          </div>
          <span className="lbx-count" dir="ltr">{i + 1} / {N}</span>
        </>
      )}
    </div>,
    document.body
  )
}
