const PATHS = {
  clip: 'M13.2 7.4 8 12.6a3.1 3.1 0 0 1-4.4-4.4l5.6-5.6a2.1 2.1 0 0 1 3 3L6.7 11.1a1 1 0 0 1-1.5-1.5l4.7-4.7',
  photo: 'M2 3.5h12v9H2zM2 11l3.5-3.5 3 3 2-2L14 12M10.5 6.2h.01',
  video: 'M2 3.5h12v9H2zM6.7 6v4l3.3-2z',
} as const

export function Icon({ name, label, className }: { name: keyof typeof PATHS; label?: string; className?: string }) {
  return (
    <>
      <svg className={className} viewBox="0 0 16 16" aria-hidden="true"><path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {label && <span className="sr"> {label}</span>}
    </>
  )
}
