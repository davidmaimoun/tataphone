'use client'
import { useState } from 'react'

// Image produit robuste : si pas de src OU échec de chargement → placeholder
// gris élégant avec le mot-marque "טאטעפון". Remplace l'emoji 📱 partout.
export default function ProductImage({
  src,
  alt = '',
  className = 'w-full h-full object-contain p-3',
  label,
  brandSize = 20,
}) {
  const [err, setErr] = useState(false)
  const ok = src && !err
  if (ok) {
    return <img src={src} alt={alt} loading="lazy" onError={() => setErr(true)} className={className} />
  }
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-1 px-2" style={{ background: 'linear-gradient(135deg,#F5F3F1,#E7E1DB)' }}>
      <span className="font-black tracking-tight" style={{ fontSize: brandSize, color: '#C7BAAE', letterSpacing: '-0.02em' }}>טאטעפון</span>
      {label && <span className="text-[10px] font-semibold text-slate-400 text-center line-clamp-1 max-w-full">{label}</span>}
    </div>
  )
}