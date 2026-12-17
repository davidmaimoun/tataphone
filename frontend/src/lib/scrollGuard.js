// Pendant un scroll, la page glisse sous la souris immobile → le navigateur déclenche des
// « mouseenter » sans vrai mouvement. On ignore ces survols-là (sinon les menus s'ouvrent tout seuls).
let last = 0
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { last = Date.now() }, { passive: true, capture: true })
export const justScrolled = () => Date.now() - last < 250
