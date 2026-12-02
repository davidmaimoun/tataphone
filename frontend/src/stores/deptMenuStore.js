'use client'
import { create } from 'zustand'

// Menu « כל המחלקות » de la home.
// La liste est rendue DANS la navbar (sticky) → elle suit toujours son bouton au scroll.
// Le hero réserve juste une colonne vide de même largeur, pour que la mise en page en haut de page soit identique.
//  - homeOpen    : ouvert par défaut, repliable via le bouton
//  - heroVisible : le hero est-il encore à l'écran ? (null = pas encore mesuré)
//  - heroBottom  : position (px écran) du bas de la bannière → la liste s'étire jusque-là, puis garde sa taille normale
const useDeptMenuStore = create((set) => ({
  homeOpen: true,
  toggleHome: () => set((s) => ({ homeOpen: !s.homeOpen })),
  heroVisible: null,
  setHeroVisible: (v) => set({ heroVisible: v }),
  heroBottom: 0,
  setHeroBottom: (y) => set({ heroBottom: y }),
}))

export default useDeptMenuStore
