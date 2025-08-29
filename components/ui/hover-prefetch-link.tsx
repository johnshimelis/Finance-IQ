'use client'

import Link from 'next/link'
import { useState } from 'react'

interface HoverPrefetchLinkProps {
  href: string
  children: React.ReactNode
  className?: string
  onNavigate?: () => void
  onClick?: () => void
  prefetch?: boolean
}

/**
 * Advanced Link component that prefetches only on hover for better performance.
 * Based on Next.js documentation recommendations for reducing resource usage.
 */
export function HoverPrefetchLink({
  href,
  children,
  className,
  onNavigate,
  onClick,
  prefetch = true
}: HoverPrefetchLinkProps) {
  const [active, setActive] = useState(false)

  return (
    <Link
      href={href}
      prefetch={active ? null : (prefetch ? true : false)}
      onMouseEnter={() => setActive(true)}
      onNavigate={onNavigate}
      onClick={onClick}
      className={className}
    >
      {children}
    </Link>
  )
}