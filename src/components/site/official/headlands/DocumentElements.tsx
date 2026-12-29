const elements = Object.entries({
  Title: (
    <>
      <text
        x="3"
        y="14"
        fill="currentColor"
        stroke="none"
        fontWeight="700"
        fontSize="15"
        letterSpacing="-.8"
      >
        Title
      </text>
      <path d="M4 19h26M4 24h26M4 29h19" />
    </>
  ),
  Text: <path d="M4 19l5-12h2l5 12M6 15h8M18 8h13m-13 5h13m-13 5h13M4 23h27M4 28h27" />,
  Image: (
    <>
      <rect x="5" y="6" width="26" height="24" rx="3" />
      <circle cx="12" cy="13" r="2.4" />
      <path d="M5 21q5-1 9 4 6-13 17-7" />
    </>
  ),
  'Figure caption': (
    <>
      <path d="M20 5H6a2 2 0 0 0-2 2v23a2 2 0 0 0 2 2h23a2 2 0 0 0 2-2V15M22 10l7-7 4 4-7 7-4 1z" />
      <path d="M12 22v7m6-16v16m6-10v10" strokeWidth="4" strokeLinecap="butt" />
    </>
  ),
  Table: (
    <>
      <rect x="5" y="5" width="26" height="26" rx="3" />
      <path d="M5 13h26M5 22h26M14 13v18m8-18v18" />
    </>
  ),
  'Table caption': (
    <>
      <rect x="6" y="7" width="24" height="23" rx="1" />
      <path d="M6 13h24M7 9h8v2H7zM10 21h2m6 0h8" />
      <rect x="12" y="19" width="5" height="4" rx="1" />
    </>
  ),
  Formula: (
    <text
      x="5"
      y="26"
      fill="currentColor"
      stroke="none"
      fontFamily="Georgia,serif"
      fontWeight="bold"
      fontSize="30"
      fontStyle="italic"
    >
      ƒx
    </text>
  ),
  Header: (
    <>
      <path d="M6 10V8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v2M6 18v10a4 4 0 0 0 4 4h16a4 4 0 0 0 4-4V18M12 9h12" />
      <path d="M4 14h29" strokeDasharray=".4 4.3" />
    </>
  ),
  Footer: (
    <g transform="rotate(180 18 18)">
      <path d="M6 10V8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v2M6 18v10a4 4 0 0 0 4 4h16a4 4 0 0 0 4-4V18M12 9h12" />
      <path d="M4 14h29" strokeDasharray=".4 4.3" />
    </g>
  ),
  Sider: <path d="M6 9h12M6 18h12M6 27h24M24 8l6 6-6 6" strokeLinecap="butt" strokeWidth="2.8" />,
  Footnote: (
    <path
      d="M21 3H6Q4 3 4 6v25q0 2 2 2h22q2 0 2-2V16M9 28h15M9 24h9M17 16 28 3l4 4-11 13-5 1z"
      strokeWidth="1.6"
    />
  ),
  Cate: (
    <>
      <path d="M13 7h19M13 18h19M13 29h19" strokeWidth="3.2" />
      <path d="M5 7v.1M5 18v.1M5 29v.1" strokeWidth="3.5" />
    </>
  ),
  'Cate item': (
    <>
      <rect x="5" y="6" width="10" height="10" rx="2" />
      <rect x="5" y="20" width="10" height="10" rx="2" />
      <path d="M19 8h12M19 14h12M19 22h12M19 28h12" />
    </>
  ),
  Choice: (
    <>
      <rect x="5" y="6" width="26" height="26" rx="2" />
      <circle cx="11" cy="23" r="2" />
      <path d="M9 13l2 2 3-3M17 14h10m-10 9h10" strokeWidth="1.6" />
    </>
  ),
  'Code block': (
    <>
      <rect x="5" y="7" width="26" height="22" rx="2" />
      <path d="M6 11h24M13 15l-4 5 4 4M23 15l4 5-4 4M20 15l-4 9" />
    </>
  ),
  Blank: <path d="M22 11H3v14h19M30 11h3v14h-3M23 6h6M23 30h6M26 6v24" />,
  Reference: (
    <>
      <path d="M3 4h10v6H3zM3 15h10v6H3zM3 26h10v6H3zM18 4h15v28H18z" strokeWidth="2.4" />
      <path d="M23 9h5m-5 4h5m-5 4h5m-5 4h5m-5 4h5" strokeWidth="1.6" />
    </>
  ),
  'QR code': (
    <path
      d="M5 5h11v11H5zM21 5h11v11H21zM5 21h11v11H5zM10 10h1v1h-1zM26 10h1v1h-1zM10 26h1v1h-1zM21 21v2m5-2v4m5-4v2M21 27v5m5-3v3m5-5v5"
      strokeWidth="1.7"
    />
  ),
  Stamp: <path d="M6 30h24M15 21l1-6a5 5 0 1 1 4 0l1 6h6a3 3 0 0 1 3 3v3H6v-3a3 3 0 0 1 3-3z" />,
  'Chem-structure': (
    <path
      d="M18 2l6 3.5v7l-6 3.5-6-3.5v-7zM9 20l6 3.5v7L9 34l-6-3.5v-7zM27 20l6 3.5v7L27 34l-6-3.5v-7zM15 14l-4 7m10-7 4 7M15 27h6"
      strokeWidth="1.8"
    />
  ),
  'Chem-equation': (
    <>
      <path d="M13 5h10M15 5v11L6 31h24l-9-15V5M13 19h10" strokeWidth="1.5" />
      <text x="11" y="28" fill="currentColor" stroke="none" fontSize="4.4">
        CH₃OH
      </text>
    </>
  ),
})

export const elementCycle = elements.length * 800

export function DocumentElements() {
  return (
    <div className="document-elements">
      {elements.map(([label, icon], index) => (
        <div
          key={label}
          style={{ animationDelay: index * 800 + 'ms', animationDuration: elementCycle + 'ms' }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 36 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {icon}
          </svg>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}
