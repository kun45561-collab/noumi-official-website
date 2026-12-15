import { describe, expect, it } from 'vitest'

import {
  isLightSystemsPath,
  lightSystemsRedirectTarget,
} from '../../src/lib/site/product-deep-links'

describe('product deep links', () => {
  it('matches the Light Systems prefix and its children only', () => {
    expect(isLightSystemsPath('/light-systems')).toBe(true)
    expect(isLightSystemsPath('/light-systems/ls-test')).toBe(true)
    expect(isLightSystemsPath('/light-systemsfoo')).toBe(false)
    expect(isLightSystemsPath('/use-cases')).toBe(false)
  })

  it('redirects production Light Systems paths to the app with path and query intact', () => {
    const target = lightSystemsRedirectTarget(
      'noumi.ai',
      '/light-systems/ls-test',
      '?from=old&utm_source=mail',
    )
    expect(target?.toString()).toBe(
      'https://app.noumi.ai/light-systems/ls-test?from=old&utm_source=mail',
    )
  })

  it('leaves non-production hosts and unrelated paths alone', () => {
    expect(lightSystemsRedirectTarget('staging.noumi.ai', '/light-systems/ls-test', '')).toBeNull()
    expect(lightSystemsRedirectTarget('noumi.ai', '/pricing', '?ref=mail')).toBeNull()
  })
})
