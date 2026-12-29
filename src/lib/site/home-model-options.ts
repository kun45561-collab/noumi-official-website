// Labels for the homepage demo. No credentials, routing or model parameters.
export const providerSlots = { claude: 2, gemini: 2, gpt: 2, deepseek: 1 } as const
export type HomeModelProvider = keyof typeof providerSlots
export type HomeModels = Record<HomeModelProvider, string[]>
export type HomeModelSettings = { models: HomeModels; version: string }
export const homeModelEndpoint = '/api/site/home-models'
export const providers = Object.keys(providerSlots) as HomeModelProvider[]

export function normalizeHomeModels(input: unknown): HomeModels | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  if (Object.keys(input).length !== providers.length) return null

  const seen = new Set<string>()
  const models = {} as HomeModels
  for (const provider of providers) {
    if (!Object.prototype.hasOwnProperty.call(input, provider)) return null
    const names = (input as Record<string, unknown>)[provider]
    if (!Array.isArray(names) || names.length !== providerSlots[provider]) return null
    models[provider] = []
    for (const raw of names) {
      if (typeof raw !== 'string' || raw.length > 48 || /[<>\p{Cc}\p{Cf}]/u.test(raw)) return null
      const name = raw.trim()
      const key = name.normalize('NFKC').toLowerCase()
      if (!name || seen.has(key)) return null
      seen.add(key)
      models[provider].push(name)
    }
  }
  return models
}

export function modelOptions(input: unknown) {
  const models = normalizeHomeModels(input)
  return (
    models && providers.flatMap((provider) => models[provider].map((name) => ({ provider, name })))
  )
}
