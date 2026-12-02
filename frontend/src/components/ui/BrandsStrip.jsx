'use client'
// Bande de marques défilante (pleine largeur, sous la bannière).
// Placeholders texte en attendant les logos du client.
const BRANDS = ['NOKIA', 'SAMSUNG', 'SONY', 'XIAOMI', 'DOOV', 'HOT MOBILE', 'QIN', 'ALCATEL', 'LG', 'MOTOROLA']

export default function BrandsStrip() {
  const row = [...BRANDS, ...BRANDS]
  return (
    <section className="w-full border-y border-slate-100 bg-white overflow-hidden py-5">
      <div className="brands-marquee flex items-center gap-16 w-max">
        {row.map((b, i) => (
          <span key={i} className="text-[22px] sm:text-[26px] font-black text-slate-300 whitespace-nowrap tracking-wide select-none">{b}</span>
        ))}
      </div>
      <style jsx>{`
        .brands-marquee { animation: bmove 40s linear infinite; padding-inline-start: 4rem; }
        @keyframes bmove { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @media (prefers-reduced-motion: reduce) { .brands-marquee { animation: none; } }
      `}</style>
    </section>
  )
}
