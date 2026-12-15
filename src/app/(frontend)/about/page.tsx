import { NextSteps } from '@/components/site/NextSteps'
import { pageGraph } from '@/lib/site/page-evidence'
import { createManagedMetadata, getManagedJsonLd } from '@/lib/site/managed-settings'
import { getOfficialAboutPage } from '@/lib/site/official-cms'
import { ResponsivePicture } from '@/components/site/official/ResponsivePicture'
import { StructuredData } from '@/components/site/StructuredData'
import { ABOUT_PAGE_JSON_LD } from '@/lib/site/json-ld'
import type { AboutPage as AboutContent } from '@/payload-types'
import { SWEATER_DOG_PHOTO } from '@/lib/site/about-album-photos'
import styles from './about.module.css'

export async function generateMetadata() {
  const { story } = await getOfficialAboutPage()
  return createManagedMetadata({
    title: 'About Noumi',
    description: story?.intro || undefined,
    pathname: '/about',
  })
}

function headingText(text?: string | null) {
  // Noto Serif SC gives the curly apostrophe a full-width advance.
  return text?.replaceAll('’', "'")
}

function Paragraphs({ text }: { text?: string | null }) {
  return text
    ?.split('\n\n')
    .filter(Boolean)
    .map((paragraph) => (
      <p key={paragraph}>
        {paragraph
          .split(/(\*\*[^*\n]+\*\*)/)
          .map((part, index) =>
            index % 2 === 1 ? <strong key={index}>{part.slice(2, -2)}</strong> : part,
          )}
      </p>
    ))
}

/** Each CMS group has an optional heading on its first line, then the full paragraph. */
function ConvictionCopy({ text }: { text?: string | null }) {
  return text
    ?.split('\n\n')
    .filter(Boolean)
    .map((block) => {
      const [firstLine, ...body] = block.split('\n')
      return (
        <div className={styles.convictionBlock} key={block}>
          {body.length > 0 && <h3>{headingText(firstLine)}</h3>}
          <p>{body.length > 0 ? body.join(' ') : firstLine}</p>
        </div>
      )
    })
}

function safeURL(value?: string | null) {
  return value && (/^\/(?!\/)/.test(value) || /^https:\/\//.test(value)) ? value : undefined
}

// Slots follow the existing CMS album order. Extra photographs flow below the composition.
const photoSlots = [
  'teamPhoto',
  'selfie',
  'work',
  'dog',
  'grey',
  'textures',
  'dinner',
  'office',
  'birthday',
  'orange',
]

function Album({ photos }: { photos: AboutContent['photos'] }) {
  return photos?.map((photo, index) => {
    if (!safeURL(photo.src)) return null
    const slot = photo.src === SWEATER_DOG_PHOTO.src ? 'sweaterDog' : photoSlots[index]
    return (
      <figure
        className={`${styles.photo} ${slot ? styles[slot] : styles.extraPhoto}`}
        key={photo.id || photo.src}
      >
        <ResponsivePicture
          src={safeURL(photo.src)!}
          alt={photo.alt}
          sizes={
            slot === 'teamPhoto'
              ? '(max-width: 700px) 96vw, min(46vw, 590px)'
              : slot === 'dinner'
                ? '(max-width: 700px) 48vw, min(30vw, 375px)'
                : '(max-width: 700px) 32vw, 215px'
          }
          loading={[0, 1, 8].includes(index) ? 'eager' : 'lazy'}
          fetchPriority={index === 0 ? 'high' : 'auto'}
          style={{
            objectPosition: /^\d{1,3}% \d{1,3}%$/.test(photo.focus || '')
              ? photo.focus!
              : '50% 50%',
          }}
        />
        {slot === 'birthday' && <figcaption>Off the clock</figcaption>}
      </figure>
    )
  })
}

export default async function AboutPage() {
  const { story: s, photos, people } = await getOfficialAboutPage()
  const leaders = people?.filter((person) => safeURL(person.portraitSrc)).slice(0, 4) || []
  return (
    <main className={styles.page} data-about-story data-about-direction="b">
      <link rel="preload" href="/assets/fonts/font-8.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" href="/assets/fonts/font-1.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <StructuredData data={pageGraph('/about',await getManagedJsonLd('/about', ABOUT_PAGE_JSON_LD))!} />
      <section className={styles.hero} aria-labelledby="about-title">
        <div className={styles.heroCopy}>
          <h1 id="about-title">{headingText(s?.title)}</h1>
          <p>{s?.intro}</p>
        </div>
        <div className={styles.canvas}>
          <Album photos={photos} />
        </div>
        <div className={styles.note}>
          <p>{headingText(s?.inviteTitle)}</p>
          <a href="#people">
            {s?.peopleLabel}
            <span aria-hidden="true"> ↓</span>
          </a>
        </div>
      </section>
      <section className={styles.conviction} aria-labelledby="why-title">
        <div className={styles.convictionLayout}>
          <div className={styles.featureGallery} aria-label="A closer look at Noumi">
            {[
              ['accuracy', 'Verify every requirement'],
              ['knowledge-base', 'Your library, in every deal'],
              ['deliverables', 'Deliverables you can trust'],
              ['skills', 'Presales skills, ready to run'],
            ].map(([file, label]) => (
              <a
                className={styles.featureCard}
                key={file}
                href={`/assets/about/features/${file}.webp`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} — view full image (opens in a new tab)`}
              >
                <ResponsivePicture
                  src={`/assets/about/features/${file}.webp`}
                  alt={label}
                  sizes="(max-width: 600px) 90vw, (max-width: 900px) 45vw, 420px"
                  loading="lazy"
                />
              </a>
            ))}
          </div>
          <div className={styles.convictionInner}>
            <h2 id="why-title">{headingText(s?.whyTitle)}</h2>
            <div className={styles.convictionCopy}>
              <ConvictionCopy text={s?.whyBody} />
            </div>
          </div>
        </div>
      </section>
      <section className={styles.people} id="people" aria-labelledby="team-title">
        <div className={styles.teamGrid}>
          <div>
            <h2 id="team-title">{headingText(s?.teamTitle)}</h2>
            <ol className={styles.leaders}>
              {leaders.map((person, index) => (
                <li key={person.id || person.name}>
                  <span className={styles.number} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className={styles.person}>
                    <h3>
                      {safeURL(person.href) ? (
                        <a href={safeURL(person.href)} target="_blank" rel="noopener noreferrer">
                          {person.name}
                          <span className={styles.profileArrow} aria-hidden="true">
                            {' '}
                            ↗
                          </span>
                        </a>
                      ) : (
                        person.name
                      )}
                    </h3>
                    <p>{person.role}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className={styles.teamStory}>
            <div className={styles.portraits}>
              {leaders.map((person) => (
                <ResponsivePicture
                  key={person.id || person.name}
                  src={safeURL(person.portraitSrc)!}
                  alt={person.name}
                  sizes="120px"
                  width={120}
                  height={120}
                  loading="lazy"
                />
              ))}
            </div>
            <div className={styles.teamNarrative}>
              <Paragraphs text={s?.teamBody} />
            </div>
          </div>
        </div>
      </section>
      <NextSteps page="about" />
    </main>
  )
}
