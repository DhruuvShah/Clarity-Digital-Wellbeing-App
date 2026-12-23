import type { ComponentProps } from 'react'
import { Lens } from './Lens'

// Chart buttons place their lens directly on the data bar, keeping the
// full-height hit target and the axis labels transparent.
export function Button({children,chart,...props}:ComponentProps<'button'> & {chart?:boolean}) {
  return <button {...props}>
    {!chart && <Lens radius={16} strength={6}/>}
    {children}
  </button>
}
