const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5.3 5.3"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="2.9"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  link: '<path d="m10 13 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 2 1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0" transform="translate(1 1)"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  linkedin:
    '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2 0h20q2 0 2 2v20q0 2-2 2H2q-2 0-2-2V2Q0 0 2 0ZM3.5 9h3.6v11.6H3.5zM3.2 5.3a2.1 2.1 0 1 0 4.2 0 2.1 2.1 0 0 0-4.2 0ZM9.5 9h3.4v1.6c.6-1.1 1.8-1.9 3.5-1.9 3.6 0 4.3 2.4 4.3 5.5v6.4h-3.6v-5.7c0-1.5-.1-3-1.9-3-1.9 0-2.2 1.5-2.2 3v5.7H9.5Z"/>',
  x: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1 1h6.9l5.5 7.6L20 1h2.7l-8.1 9.2L23.4 23h-6.8l-6.1-8.6L3 23H.3l9-10.2ZM4.6 2.9l12.9 18.2h2.4L7 2.9Z"/>',
}

export function icon(name, size = 22) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}
