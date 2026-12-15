'use client'
import { Suspense } from 'react'
import ProductsBrowser from '@/components/product/ProductsBrowser'

// Page « כל המוצרים » : tout le navigateur (tri, drawer de filtres, badges) est dans ProductsBrowser
export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ProductsBrowser />
    </Suspense>
  )
}
