import { createContext, useContext } from 'react'

export const HeroContext = createContext<HTMLElement | null>(null)

export function useHeroTarget() {
  return useContext(HeroContext)
}
