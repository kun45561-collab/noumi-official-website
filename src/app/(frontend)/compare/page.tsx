import { compareMetadata, ComparePage } from './ComparePage'
import { ComparisonHero } from './ComparisonHero'
import overview from './overview.json'

export const metadata = compareMetadata(overview)

// The point map and its mobile alternative list the same comparisons.
const links = new Map<string, string>()
for (const [, path, label] of overview.html.matchAll(
  /<a\b[^>]*href="(\/compare\/noumi-vs-[^"]+)"[^>]*aria-label="Read the (.*?) comparison"/g,
)) {
  links.set(path, label)
}
const schema = {
  ...overview.schema,
  '@graph': [
    ...overview.schema['@graph'],
    {
      '@type': 'ItemList',
      name: 'Noumi comparisons',
      numberOfItems: links.size,
      itemListElement: Array.from(links, ([path, name], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        url: new URL(path, 'https://noumi.ai').href,
      })),
    },
  ],
}

export default function CompareOverviewPage() {
  return (
    <ComparePage data={{ ...overview, schema }}>
      <ComparisonHero />
    </ComparePage>
  )
}
