'use client'
import { create } from 'zustand'

// État du menu « כל המחלקות » sur la home : ouvert par défaut, repliable via le bouton de la navbar.
const useDeptMenuStore = create((set) => ({
  homeOpen: true,
  toggleHome: () => set((s) => ({ homeOpen: !s.homeOpen })),
}))

export default useDeptMenuStore
