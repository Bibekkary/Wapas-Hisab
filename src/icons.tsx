export function Icon({ name }: { name: 'home' | 'plus' | 'gear' | 'back' | 'camera' }) {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  if (name === 'home') {
    return <svg {...common}><path d="M4 11.5 12 4l8 7.5" /><path d="M7 10.5V20h10v-9.5" /></svg>
  }
  if (name === 'plus') {
    return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>
  }
  if (name === 'gear') {
    return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3v2.2M4.8 7.2l1.6 1.6M17.6 15.2l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.8 16.8l1.6-1.6M17.6 8.8l1.6-1.6" /></svg>
  }
  if (name === 'camera') {
    return <svg {...common}><path d="M4 8.5h3l1.4-2h7.2L17 8.5h3v10H4z" /><circle cx="12" cy="13.2" r="3.1" /></svg>
  }
  return <svg {...common}><path d="M15 5 8 12l7 7" /></svg>
}
