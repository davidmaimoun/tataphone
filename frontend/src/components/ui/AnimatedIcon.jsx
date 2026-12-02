// Pastille d'icône de section, animée (animations CSS pures → server-friendly, aucun JS).
//   anim = 'pulse'   → רבי מכר     : l'icône bat + une onde s'échappe
//          'twinkle' → הכי מדורגים : l'étoile scintille + petites étincelles autour
//          'flame'   → מבצעים       : la flamme vacille
//          'sparkle' → חדשים        : les étincelles tournent / brillent
//          'shine'   → כשר          : un reflet lumineux traverse la pastille
// Les animations sont coupées si l'utilisateur a « réduire les animations » (globals.css).
export default function AnimatedIcon({ icon: Icon, anim = 'pulse', className = '', iconClassName = '', style }) {
  return (
    <span className={`ia ia-${anim} ${className}`} style={style}>
      <Icon className={`relative z-[1] ${iconClassName}`} />
      {anim === 'twinkle' && (
        <>
          <span className="ia-spark ia-spark-1">✦</span>
          <span className="ia-spark ia-spark-2">✦</span>
          <span className="ia-spark ia-spark-3">✦</span>
        </>
      )}
    </span>
  )
}
