'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import wishlistService from '@/services/wishlistService'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

const useWishlistStore = create(
  persist(
    (set, get) => ({
      ids: [],
      synced: false,
      toggle: async (productId, user) => {
        const pid = String(productId)
        const prev = get().ids.map(String)
        const isLiked = prev.includes(pid)
        const newIds = isLiked ? prev.filter(id => id !== pid) : [...prev, pid]
        set({ ids: newIds })
        if (user) {
          try { await wishlistService.toggle(pid) }
          catch { set({ ids: prev }) }
        }
      },
      syncOnLogin: async () => {
        try {
          const { ids: serverIds } = await wishlistService.getIds()
          const sIds = (serverIds || []).map(String)
          set({ ids: sIds, synced: true })
          const localIds = get().ids.map(String)
          const localOnly = localIds.filter(id => !sIds.includes(id))
          if (localOnly.length > 0) {
            await Promise.all(localOnly.map(id => wishlistService.toggle(id)))
            set({ ids: [...new Set([...sIds, ...localOnly])] })
          }
        } catch { set({ synced: true }) }
      },
      setIds: (ids) => set({ ids: ids.map(String) }),
      // Charge les produits de la wishlist ET retire les ids de produits qui n'existent plus
      // (produit supprimé ou catalogue ré-importé) → sinon le compteur du cœur affiche 1 alors que la liste est vide.
      // Renvoie les produits dans l'ordre de la wishlist, ou null si l'API ne répond pas (on ne touche à rien).
      prune: async () => {
        const ids = get().ids.map(String)
        if (!ids.length) return []
        try {
          const r = await fetch(`${API}/products/by-ids`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }),
          })
          if (!r.ok) return null
          const d = await r.json()
          const byId = new Map((d.products || []).map(p => [String(p._id), p]))
          const keep = ids.filter(id => byId.has(id))
          const current = get().ids.map(String)
          // ne retire que ce qu'on a vérifié (un cœur cliqué entre-temps est conservé)
          const next = current.filter(id => !ids.includes(id) || byId.has(id))
          if (next.length !== current.length) set({ ids: next })
          return keep.map(id => byId.get(id))
        } catch { return null }
      },
    }),
    { name: 'tataphone-wishlist', partialize: (s) => ({ ids: s.ids }) }
  )
)

export default useWishlistStore
