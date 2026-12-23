import { useLayoutEffect, useRef } from 'react'
import { mountGlass } from '../../browser-extension/glass.js'
import '../../browser-extension/glass.css'

export function Lens({radius = 99, strength = 12, children}:{radius?: number; strength?: number; children?: React.ReactNode}) {
  const fill = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => mountGlass(fill.current!, radius, strength), [radius, strength])
  // Register the artwork inside the lens with the full hero underneath.
  useLayoutEffect(() => {
    const layer = fill.current!
    const hero = layer.closest<HTMLElement>('.hero')
    if (!children || !hero) return
    const resize = new ResizeObserver(() => {
      const frame = hero.getBoundingClientRect()
      const lens = layer.getBoundingClientRect()
      layer.style.setProperty('--frame-width', frame.width+'px')
      layer.style.setProperty('--frame-height', frame.height+'px')
      layer.style.setProperty('--frame-left', (frame.left-lens.left)+'px')
      layer.style.setProperty('--frame-top', (frame.top-lens.top)+'px')
    })
    resize.observe(hero)
    resize.observe(layer)
    return () => resize.disconnect()
  }, [Boolean(children)])
  return <span aria-hidden="true" className="lens"><span ref={fill} className="lens-fill">{children}</span></span>
}
