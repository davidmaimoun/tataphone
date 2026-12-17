import { SearchX } from 'lucide-react'

// Visuel « aucun résultat » : loupe barrée au trait fin dans un halo doux (remplace l'emoji 🔍)
export default function EmptySearch({ title = 'לא נמצאו מוצרים', text, children, small = false }) {
  return (
    <div className={`text-center ${small ? 'py-12' : 'py-20'}`}>
      <div className={`es-halo ${small ? 'is-small' : ''}`}>
        <span className="es-dot es-dot-1" /><span className="es-dot es-dot-2" /><span className="es-dot es-dot-3" />
        <SearchX className="es-ic" strokeWidth={1.4} />
      </div>
      <p className={`${small ? 'text-[16px]' : 'text-[22px]'} font-medium text-slate-800 mt-5`}>{title}</p>
      {text && <p className={`${small ? 'text-[13.5px] px-6' : 'text-[15px]'} text-slate-500 mt-1.5`}>{text}</p>}
      {children}
    </div>
  )
}
