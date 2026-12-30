import { describe, expect, it } from 'vitest'
import {
  createOfficialMetadata,
  OFFICIAL_OG_IMAGE,
  OFFICIAL_SITE_URL,
} from '@/lib/site/official-site'

const cover = new URL(OFFICIAL_OG_IMAGE, OFFICIAL_SITE_URL).href
const legacy =
  '/api/media/file/Noumi%20AI%20assistant%20for%20journalists%20%E2%80%94%20internalizes%20your%20beat%2C%20tracks%20sources%2C%20and%20keeps%20your%20style%20consistent'

describe('project share cover', () => {
  it.each([
    ['/', '/api/media/file/Noumi-OG-Home-1200x630.png'],
    ['/', new URL('/api/media/file/Noumi-OG-Home-1200x630.png', OFFICIAL_SITE_URL).href],
    ['/about', undefined],
    ['/about', '/assets/social/og-cover.webp?v=project-1'],
    ['/pricing', '/assets/social/og-cover.webp'],
    ['/features', new URL('/assets/social/og-cover.webp', OFFICIAL_SITE_URL).href],
    ['/use-cases/journalist', legacy],
    ['/use-cases/journalist', new URL(legacy, OFFICIAL_SITE_URL).href],
  ])('uses the project cover for %s with fallback or retired art', (pathname, image) => {
    const metadata = createOfficialMetadata({
      pathname,
      image,
      title: 'Noumi',
      description: 'About',
    })
    expect(metadata.openGraph?.images).toMatchObject([
      {
        url: cover,
        width: 1200,
        height: 630,
        alt: expect.stringContaining('specialized AI workspace'),
      },
    ])
    expect(metadata.twitter?.images).toEqual([cover])
  })

  it.each(['/', '/use-cases/journalist', '/plugins'])('preserves custom art on %s', (pathname) => {
    const image = '/api/media/file/current.png'
    const metadata = createOfficialMetadata({
      pathname,
      image,
      title: 'Noumi',
      description: 'About',
    })
    const url = new URL(image, OFFICIAL_SITE_URL).href
    expect(metadata.openGraph?.images).toMatchObject([{ url, alt: 'Noumi social preview' }])
    expect(metadata.twitter?.images).toEqual([url])
  })
})
