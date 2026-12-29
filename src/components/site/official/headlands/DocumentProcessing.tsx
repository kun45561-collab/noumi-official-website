import './document-processing.css'

function Accurate() {
  return (
    <svg viewBox="18 0 288 220" aria-hidden="true">
      <g className="dp-guides">
        {[0, 1, 2].map((n) => (
          <g key={n}>
            <path d={'M' + (28 + n * 38) + ' ' + (186 + n * 18) + 'l194 -112'} />
            <path d={'M' + (18 + n * 36) + ' ' + (82 - n * 20) + 'l232 134'} />
          </g>
        ))}
      </g>
      <g className="dp-outline">
        <rect x="28" y="38" width="114" height="146" rx="9" />
        <path d="M48 64h68M48 82h56M48 112h74M48 126h74M48 140h74" />
        <rect x="43" y="56" width="78" height="16" rx="3" />
        <rect x="43" y="102" width="84" height="48" rx="4" />
        <rect x="90" y="76" width="32" height="22" rx="4" />
        <circle className="dp-accent" cx="62" cy="166" r="13" />
      </g>
      <g className="dp-target">
        <circle cx="164" cy="108" r="28" />
        <path d="M136 108h56M164 80v56" />
        <circle className="dp-accent" cx="164" cy="108" r="8" />
      </g>
      <g className="dp-wires">
        <path pathLength="1" d="M121 64Q153 70 164 108L218 88" />
        <path pathLength="1" d="M127 126Q152 120 164 108L222 146" />
        <path pathLength="1" d="M122 88Q148 90 164 108L226 68" />
      </g>
      <rect className="dp-outline" x="214" y="50" width="82" height="126" rx="10" />
      <text x="230" y="74">
        STRUCTURE
      </text>
      {['title', 'table', 'stamp'].map((label, i) => (
        <g key={label} transform={'translate(226 ' + (88 + 24 * i) + ')'}>
          <rect className="dp-token" width={[54, 60, 52][i]} height="11" rx="3" />
          <text x="6" y="9">
            {label}
          </text>
        </g>
      ))}
    </svg>
  )
}

function Fast() {
  return (
    <svg viewBox="16 0 288 220" aria-hidden="true">
      <path
        className="dp-guides"
        d="M10 172h296M20 130h276M30 88h256M54 46l206 120M16 70l206 120"
      />
      <g className="dp-outline dp-files">
        <rect x="28" y="74" width="44" height="62" rx="5" />
        <rect x="42" y="64" width="44" height="62" rx="5" />
        <g>
          <rect x="56" y="54" width="44" height="62" rx="5" />
          <path d="M68 76h20M68 90h24M68 104h16" />
        </g>
      </g>
      <rect className="dp-accent" x="122" y="58" width="76" height="100" rx="15" />
      <text x="140" y="86">
        PARSE
      </text>
      <text x="142" y="102">
        CORE
      </text>
      <path className="dp-dash" d="M136 118h48" strokeDasharray="10 7" />
      <rect className="dp-accent" x="138" y="132" width="14" height="6" rx="3" />
      <rect className="dp-accent" x="158" y="132" width="22" height="6" rx="3" />
      <g className="dp-wires">
        <path pathLength="1" d="M96 106h26" />
        <path pathLength="1" d="M198 106h26" />
      </g>
      <circle className="dp-packet" cx="96" cy="106" r="3" />
      <circle className="dp-packet" cx="198" cy="106" r="3" />
      <rect className="dp-outline" x="224" y="42" width="78" height="128" rx="10" />
      <text x="238" y="64">
        MARKDOWN
      </text>
      {[44, 52, 38, 48, 34].map((w, i) => (
        <rect
          key={w}
          className="dp-outline"
          x="238"
          y={82 + i * 16}
          width={w}
          height="5"
          rx="2.5"
        />
      ))}
      <text x="54" y="190">
        100 pages
      </text>
      <path className="dp-track" d="M122 186h120" />
      <path className="dp-track dp-progress" d="M122 186h120" pathLength="1" />
      <text x="254" y="190">
        5s
      </text>
    </svg>
  )
}

export function DocumentProcessing() {
  return (
    <div className="document-processing">
      <div className="dp-example">
        <Accurate />
        <strong>Accurate</strong>
        <span>21 element types</span>
        <span>
          Traceable <em>coordinates</em>
        </span>
      </div>
      <div className="dp-example">
        <Fast />
        <strong>Fast</strong>
        <span>
          <em>100 pages in 5s</em>
        </span>
        <span>Low-latency batch parsing</span>
      </div>
    </div>
  )
}
