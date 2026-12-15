export const featureLinks = [
  { label: 'Autonomous Execution', href: '/features/autonomous-execution' },
  { label: 'Persistent Memory', href: '/features/persistent-memory' },
  { label: 'Self-Evolving Skills', href: '/features/self-evolving-skills' },
] as const

const replacements = new Map<string, string>([
  ['specialist-level-expertise', featureLinks[0].href],
  ['full-project-fluency', featureLinks[1].href],
  ['signature-level-fluency', featureLinks[2].href],
])

/** Old detail URLs and their original HTML aliases, including links from exported pages. */
export function featureReplacement(pathname: string) {
  const match = /^\/(?:features\/([a-z-]+)(?:\.html)?|([a-z-]+)\.html)\/?$/i.exec(pathname)
  return match ? replacements.get((match[1] || match[2]).toLowerCase()) : undefined
}
