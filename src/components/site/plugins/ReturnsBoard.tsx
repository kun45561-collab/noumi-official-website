// The inline board is a readable close-up. The original workshop sheets
// (including decisions, note numbers and source details) open on click.
function RefundFlow() {
  return (
    <>
      <text x="24" y="45" className="rb-title">
        Refund approval flow
      </text>
      <g fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        {['M89 94 V91 Q89 80 100 80 H277', 'M89 196 V199 Q89 210 100 210 H277'].map((d, index) => (
          <g key={d}>
            <path d={d} stroke="#b6b2c8" />
            <path className="rb-link" data-motion pathLength="1" d={d} stroke="#50448c" />
            <path d={index ? 'M271 206l6 4 -6 4' : 'M271 76l6 4 -6 4'} stroke="#50448c" />
          </g>
        ))}
      </g>
      <g textAnchor="middle">
        <path
          d="M85 94 Q89 91 93 94 L156 141 Q161 145 156 149 L93 196 Q89 199 85 196 L22 149 Q17 145 22 141Z"
          fill="#ffed9d"
          stroke="#9a762a"
          strokeWidth="1.25"
        />
        <text x="89" y="141">
          Refund
          <tspan x="89" dy="18">
            amount?
          </tspan>
        </text>
        <g fontSize="14.5">
          <text x="196" y="71">
            $200 or less
          </text>
          <text x="196" y="201">
            Over $200
          </text>
        </g>
        <g className="rb-stop" data-motion>
          <rect
            x="283"
            y="53"
            width="153"
            height="54"
            rx="7"
            fill="#d4f4e8"
            stroke="#508e7e"
            strokeWidth="1.25"
          />
          <text x="359.5" y="85">
            Agent approval
          </text>
        </g>
        <g className="rb-stop rb-second" data-motion>
          <rect
            x="283"
            y="183"
            width="153"
            height="54"
            rx="7"
            fill="#e3e1ff"
            stroke="#8279b5"
            strokeWidth="1.25"
          />
          <text x="359.5" y="215">
            Supervisor review
          </text>
        </g>
      </g>
      <g transform="translate(24 264)">
        <path
          d="M3 0h11a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8l-5 4v-4a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3Z"
          fill="#fff"
          stroke="#575670"
          strokeWidth="1.3"
        />
        <text x="26" y="11" fontSize="14" fontWeight="430">
          Can agents override this rule for damaged goods?
        </text>
      </g>
    </>
  )
}

const notes = [
  {
    team: 'Support',
    lines: ['“Count 30 days', 'from the day', 'it’s delivered.”'],
    color: '#ffeb92',
    angle: -1.3,
    line: 32,
  },
  {
    team: 'Finance',
    lines: ['“The customer', 'has 30 days', 'from purchase.”'],
    color: '#fac5d8',
    angle: 1,
    line: 45,
  },
  {
    team: 'Operations',
    lines: ['“We already log', 'both dates for', 'every order.”'],
    color: '#baebde',
    angle: -0.7,
    line: 0,
  },
]

function ReturnWindows() {
  return (
    <>
      <text x="24" y="49" className="rb-title">
        When do the 30 days start?
      </text>
      {notes.map(({ team, lines, color, angle, line }, i) => (
        <g
          key={team}
          transform={`translate(${21 + i * 143} ${i === 1 ? 86 : 93}) rotate(${angle} 66 72)`}
        >
          <g className="rb-note" data-motion>
            <rect width="132" height="144" rx="1" fill={color} />
            <text x="11" y="27" fontSize="14.8" fontWeight="430">
              {lines.map((text, j) => (
                <tspan
                  key={text}
                  x="11"
                  dy={j ? 20 : 0}
                  fontWeight={j === 2 && line ? 580 : undefined}
                >
                  {text}
                </tspan>
              ))}
            </text>
            {!!line && (
              <path
                d={`M${line} 73q30 -2 68 0`}
                pathLength="1"
                className="rb-ink"
                data-motion
                fill="none"
                stroke="#bc481b"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            )}
            <text x="11" y="129" fontSize="13.5" fontWeight="570">
              {team}
            </text>
          </g>
        </g>
      ))}
    </>
  )
}

export function ReturnsBoard({ notes }: { notes: boolean }) {
  return (
    <svg className="rb-canvas" viewBox="0 0 460 300" aria-hidden="true">
      {notes ? <ReturnWindows /> : <RefundFlow />}
    </svg>
  )
}
