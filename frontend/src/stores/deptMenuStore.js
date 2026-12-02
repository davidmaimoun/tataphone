'use client'
import { create } from 'zustand'

// État du menu « כל המחלקות » sur la home : ouvert par défaut, repliable via le bouton de la navbar.
// heroVisible : le hero de la home est-il encore à l'écran ? Sinon (après scroll) le bouton
// redevient un dropdown classique accroché à la navbar sticky, qui suit donc le scroll.
const useDeptMenuStore = create((set) => ({
  homeOpen: true,
  toggleHome: () => set((s) => ({ homeOpen: !s.homeOpen })),
  heroVisible: null,      // null = pas encore mesuré (évite un flash du dropdown au chargement)
  setHeroVisible: (v) => set({ heroVisible: v }),
}))

export default useDeptMenuStore
