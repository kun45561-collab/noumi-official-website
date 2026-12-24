export function makeRows(entries, width, gap, randomCount = 0) {
  const columns = width < 650 ? 1 : width < 933 ? 2 : 3
  const rows = []
  let offset = 0

  if (randomCount) {
    rows.push({ items: entries.slice(0, randomCount), random: true })
    offset = randomCount
  }

  while (offset < entries.length) {
    const remaining = entries.length - offset
    let count = Math.ceil(remaining / Math.ceil(remaining / columns))
    if (count === 3) {
      const row = entries.slice(offset, offset + count)
      const available = width - gap * (count - 1)
      const totalRatio = row.reduce((sum, item) => sum + item.width / item.height, 0)
      const tooNarrow = row.some((item) => {
        const cardWidth = (available * (item.width / item.height)) / totalRatio
        return cardWidth < (item.minCardWidth || 244)
      })
      if (tooNarrow) count = 2
    }
    rows.push({ items: entries.slice(offset, offset + count), random: false })
    offset += count
  }
  return rows
}

// A record is immutable for the lifetime of its route. Let the index go
// with the record on navigation, without retaining any user queries.
const searchIndex = new WeakMap()

export function searchEntries(entries, role, query) {
  const text = query.trim()
  if (!text) return role === 'all' ? entries : entries.filter((item) => item.role === role)
  const words = text.toLocaleLowerCase('en').split(/\s+/)
  return entries.filter((item) => {
    if (role !== 'all' && item.role !== role) return false
    let searchable = searchIndex.get(item)
    if (searchable === undefined) {
      searchable = [item.title, item.hook, item.role, item.roleLabel, item.alt, ...item.tags]
        .join(' ')
        .toLocaleLowerCase('en')
      searchIndex.set(item, searchable)
    }
    return words.every((word) => searchable.includes(word))
  })
}

function shuffled(items) {
  const result = items.slice()
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    const first = result[index]
    result[index] = result[other]
    result[other] = first
  }
  return result
}

export function roll(entries, last, used, originalTop = entries.slice(0, 3)) {
  if (entries.length < 2) return { group: entries, used }
  if (entries.length <= 3) {
    const group = shuffled(entries)
    const compare = last.length ? last : entries
    if (group.every((item, index) => item === compare[index])) group.push(group.shift())
    return { group, used }
  }

  const avoid = new Set((last.length ? last : originalTop).map(({ slug }) => slug))
  const seen = new Set(used)
  const group = []
  const candidates = shuffled(entries)
  for (let index = 0; index < 3; index++) {
    const available = candidates.filter((item) => !group.includes(item))
    const outsideLast = available.filter(({ slug }) => !avoid.has(slug))
    const eligible = outsideLast.length ? outsideLast : available
    if (seen.size === entries.length) {
      seen.clear()
      for (const { slug } of group) seen.add(slug)
    }
    const next = eligible.find(({ slug }) => !seen.has(slug)) || eligible[0]
    seen.add(next.slug)
    group.push(next)
  }
  return { group, used: seen }
}
