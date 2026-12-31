// Payload reads files alphabetically. Expanding the library calls payload.update,
// which checks document locks against every collection in the current schema.
// Keep the original migration names so an existing database skips completed work.
export function orderLocalMigrations<T extends { name: string }>(files: readonly T[]): T[] {
  const ordered = [...files]
  const expand = ordered.findIndex(({ name }) => name === '20261210_200000_expand_case_library')
  const updates = ordered.findIndex(({ name }) => name === '20261223_120000_whats_new')
  if (expand >= 0 && updates > expand) {
    const [relation] = ordered.splice(updates, 1)
    ordered.splice(expand, 0, relation)
  }
  return ordered
}
