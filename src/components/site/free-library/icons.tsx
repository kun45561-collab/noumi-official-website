/* One icon set for the Free Library: 16px, 1.6 stroke, round caps, inherits colour. */
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }
const base = (size = 16): SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: 'fl-icon',
})

export const IconArrow = ({ size, ...p }: P) => <svg {...base(size)} {...p}><path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" /></svg>
export const IconChevron = ({ size, ...p }: P) => <svg {...base(size)} {...p}><path d="m6 3.5 4.5 4.5L6 12.5" /></svg>
export const IconExternal = ({ size, ...p }: P) => <svg {...base(size)} {...p}><path d="M5.5 10.5 11 5M6.5 4.5H11.5V9.5" /></svg>
export const IconDownload = ({ size, ...p }: P) => <svg {...base(size)} {...p}><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" /></svg>
export const IconCopy = ({ size, ...p }: P) => <svg {...base(size)} {...p}><rect x="5.5" y="5.5" width="8" height="8" rx="1.8" /><path d="M10.5 3.2A1.8 1.8 0 0 0 8.8 2H4.3A1.8 1.8 0 0 0 2.5 3.8v4.5a1.8 1.8 0 0 0 1.2 1.7" /></svg>
export const IconCheck = ({ size, ...p }: P) => <svg {...base(size)} {...p}><path d="m3.5 8.5 3 3 6-7" /></svg>
export const IconShare = ({ size, ...p }: P) => <svg {...base(size)} {...p}><path d="M6.6 9.4 9.4 6.6" /><path d="M7.4 4.6 8.6 3.4a2.6 2.6 0 0 1 3.7 3.7l-1.2 1.2M8.6 11.4l-1.2 1.2a2.6 2.6 0 0 1-3.7-3.7l1.2-1.2" /></svg>
