import { type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useHeroTarget } from '../heroContext'

interface PageHeroProps {
  children: ReactNode
}

/** Renderiza o banner fora da coluna de conteúdo, ocupando toda a largura. */
export function PageHero({ children }: PageHeroProps) {
  const target = useHeroTarget()
  if (!target) return <>{children}</>
  return createPortal(children, target)
}
