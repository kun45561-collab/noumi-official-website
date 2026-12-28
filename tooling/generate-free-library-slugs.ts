// bun tooling/generate-free-library-slugs.ts drafts.json > resources.json
import { readFileSync } from 'node:fs'
import { prepareResourceSlugs } from './free-library-slugs'

const input = JSON.parse(readFileSync(process.argv[2] || 0, 'utf8'))
process.stdout.write(JSON.stringify(prepareResourceSlugs(input)) + '\n')
