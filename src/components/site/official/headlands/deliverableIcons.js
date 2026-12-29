// Menu silhouettes redrawn on a 32-unit grid. Each outline has a matching
// solid state so selection still reads without relying on the label color.
const artwork = {
  requirements: `
    <path class="body" d="M10 5.8c-3.5 0-5 1.6-5 5V24c0 3.4 1.5 5 5 5h12c3.5 0 5-1.6 5-5V10.8c0-3.4-1.5-5-5-5Z"/>
    <rect x="10" y="2" width="12" height="7.5" rx="3.75" fill="currentColor" stroke="white" stroke-width="1.5"/>
    <path class="check detail" d="m10.8 18.5 3.5 3.5 7.2-7.2" stroke="#7267f5" stroke-width="3"/>`,
  proposals: `
    <rect class="fan" x="4" y="7.5" width="17.5" height="21" rx="3.2" fill="#6ba7ff" stroke="none"/>
    <rect class="body" x="9" y="3" width="19.5" height="21.5" rx="3.8" fill="white"/>
    <path class="detail" d="M14 10.5h9.5m-9.5 5.3h6.5"/>`,
  diagrams: `
    <path d="M16 11v5M7.5 21v-1.5Q7.5 16 11 16h10q3.5 0 3.5 3.5V21"/>
    <rect class="node" x="10" y="2.5" width="12" height="10.5" rx="3.3" fill="#7188f6" stroke="none"/>
    <rect class="body" x="2.5" y="21" width="10" height="7.5" rx="2.4"/>
    <rect class="body" x="19.5" y="21" width="10" height="7.5" rx="2.4"/>`,
  slides: `
    <path d="m9.5 28.8 6.5-4 6.5 4M16 21.5v3.3M2 4h28"/>
    <path class="body" d="M4 4v13.5c0 2.7 1.4 4 4 4h16c2.6 0 4-1.3 4-4V4Z"/>
    <path class="cut" d="M15 8.1a5.3 5.3 0 1 0 5.5 5.8H15Z" fill="#ff7743" stroke="none"/>
    <path class="wedge cut" d="M17.2 7.3v4.4h4.4a4.8 4.8 0 0 0-4.4-4.4" fill="#ffb051" stroke="none"/>`,
  matrix: `
    <rect class="body" x="3" y="4" width="26" height="24" rx="4.5"/>
    <path class="detail" d="M3 12h26M3 20h26M12 4v24"/>
    <rect class="cell" x="10.93" y="10.93" width="19.14" height="10.14" rx="1.7" fill="#24bc92" stroke="none"/>`,
  roi: `
    <path class="body" d="M11.6 27H8q-4 0-4-4V7q0-4 4-4h10.5q4 0 4 4v1.5"/>
    <path class="detail" d="M9 9h6m-6 5h2"/>
    <g class="lens"><circle cx="20.6" cy="19" r="7" stroke="#eba22b" fill="#fff2cd" stroke-width="2.9"/><path d="m26.3 24.7 3.5 3.5" stroke-width="3.2"/></g>`,
  prototypes: `
    <path class="body" d="M12 26H8q-5 0-5-5V9q0-5 5-5h16q5 0 5 5v6"/>
    <path class="detail" d="M3 11h26"/>
    <path class="cursor" d="M15 15.4 28.5 21l-6.3 2.1L20 29Z" fill="#15b1c8" stroke="#15b1c8" stroke-width="2.2"/>`,
  plans: `
    <path class="body" d="M5.5 25.5V8q0-5 5-5h15a1 1 0 0 1 1 1v18H9a3.5 3.5 0 0 0-3.5 3.5Z"/>
    <path d="M5.5 25.5A3.5 3.5 0 0 0 9 29h17.5M25 22v7"/>
    <path class="ribbon cut" d="M13.5 1.9h8v13l-4-2.7-4 2.7Z" fill="#8288ed" stroke="none"/>`,
}

export function deliverableIcon(key) {
  return '<svg aria-hidden="true" focusable="false" viewBox="0 0 32 32">' + artwork[key] + '</svg>'
}
