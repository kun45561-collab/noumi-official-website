const art = {
  sheet: ['#10966f', <path key="sheet" d="M8 12h16v12H8zM8 16h16M8 20h16M14 12v12" />],
  brief: ['#3977db', <path key="brief" d="M9 12h8m-8 4h14M9 20h14M9 24h9" />],
  slide: [
    '#e76037',
    <g key="slide">
      <path fill="white" stroke="none" d="M15 11a7 7 0 1 0 7 7h-7z" />
      <path d="M18 10q5 1 5 5h-5z" />
    </g>,
  ],
  list: ['#6154c4', <path key="list" d="m8 14 2 2 3-4m-5 10 2 2 3-4m3-6h7m-7 8h7" />],
  flow: [
    '#bc4f93',
    <g key="flow">
      <path d="M16 14v4m-6 3v-3h12v3" />
      <path fill="white" stroke="none" d="M12 10h8v5h-8zM7 21h6v4H7zm12 0h6v4h-6z" />
    </g>,
  ],
  screen: [
    '#138ca4',
    <g key="screen">
      <rect x="7" y="11" width="18" height="13" rx="2" />
      <path d="M7 15h18m-12 0v9m3-6h6" />
    </g>,
  ],
  research: [
    '#b9741b',
    <g key="research">
      <circle cx="14" cy="16" r="6" />
      <path strokeWidth="3.5" d="m19 21 4 4" />
    </g>,
  ],
  book: [
    '#384260',
    <g key="book">
      <path d="M10 5v22m4-15h9m-9 4h6" />
      <path d="M17 2h6v7l-3-2-3 2z" fill="#ffd46e" stroke="none" />
    </g>,
  ],
} as const
type Artifact = keyof typeof art
export function ArtifactIcon({ kind, folder = false }: { kind: Artifact; folder?: boolean }) {
  const [color, mark] = art[kind]
  return (
    <svg
      className="use-case-nav-icon"
      width={30}
      height={30}
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill={color}
    >
      {folder ? (
        <>
          <path d="M1 8q0-3 3-3h8l3 3h12q3 0 3 3v13H1z" />
          <rect
            x="4"
            y="9"
            width="23"
            height="14"
            rx="2"
            fill="#fff"
            transform="rotate(-6 16 16)"
          />
          <path d="M1 14q0-2 2-2h26q2 0 2 2L29 26q0 2-3 2H6q-3 0-3-2Z" />
          <path d="M1 14q0-2 2-2h26q2 0 2 2L29 26q0 2-3 2H6q-3 0-3-2Z" fill="#fff" opacity=".22" />
          <path d="M6 17h8" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          {kind === 'book' ? (
            <rect x="5" y="2" width="22" height="28" rx="4" />
          ) : (
            <>
              <path d="M5 6Q5 2 9 2h10l8 8v16q0 4-4 4H9q-4 0-4-4Z" />
              <path d="M19 2v5q0 3 3 3h5z" fill="white" opacity=".62" />
              <path d="M5 6Q5 2 9 2h10v5q0 3 3 3h5v1L5 24z" fill="white" opacity=".09" />
            </>
          )}
          <g
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            {mark}
          </g>
        </>
      )}
    </svg>
  )
}
