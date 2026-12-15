import { replaceLegacyTrialCtas, trialCta } from './legacy-trial-cta'

// These three original CMS templates also exist in published JSON snapshots.
// Match only the original copy, so subsequent editorial changes take precedence.
const features = {
  'autonomous-execution': {
    original:
      'Noumi takes initiative and gets work done. Describe what you need, step back, and come back to finished output.',
    summary:
      'Give Noumi an RFP and your product documentation. It plans the work and drafts a compliance matrix for your presales team to review.',
    size: 'width="844" height="563"',
    example:
      'A buyer requires single sign-on. If your product guide confirms SAML but says nothing about provisioning, Noumi can draft the SAML response and flag provisioning for an engineer to verify.',
    href: '/use-cases-library/rfp-compliance-matrix',
    label: 'See an RFP compliance matrix',
  },
  'persistent-memory': {
    original:
      'Noumi keeps your files, rules, and context organized in layers — so it understands what you mean, not just what you typed.',
    summary:
      'Noumi keeps customer requirements and decisions together so solution consultants can draft the next proposal from the right project files.',
    size: 'width="922" height="613"',
    example:
      'In discovery, a buyer asks for EU hosting. When you draft the proposal in the same project, Noumi can carry that constraint into the deployment section. Confirm the region with the buyer before sending.',
    href: '/use-cases-library/solution-proposal',
    label: 'See a solution proposal',
  },
  'self-evolving-skills': {
    original:
      "Most AI tools give you the same generic output no matter how long you've used them. Noumi builds a skill set from how you actually work — your templates, your standards, your workflow logic — and applies it to everything you ask it to do next.",
    summary:
      'Turn your team’s feedback into reusable AI skills. Noumi applies your review rules to the next bid so every presales draft follows the same standard.',
    size: 'width="921" height="614"',
    example:
      'A reviewer changes “Supported” to “Supported — see section 4.2” and asks for a citation on every row. Save that rule as a skill. On the next RFP, check each citation against the new source document.',
    href: '/resources/rfp-compliance-matrix-excel-skill',
    label: 'Explore the Excel compliance matrix skill',
  },
}

export function isLegacyFeature(slug: string): slug is keyof typeof features {
  return Object.hasOwn(features, slug)
}

export const FEATURE_TEMPLATE_UPDATED = '2026-12-15'

export function prepareFeatureHtml(slug: string, source: string): string {
  const html = replaceLegacyTrialCtas(source, 'feature')
  if (!isLegacyFeature(slug) || !html.includes('-hero-sub"')) return html
  const feature = features[slug]
  const hero = trialCta('feature', 'hero')

  // The renderer already supplies main. Preserve style selectors when repairing
  // h2 -> h4 jumps, and leave all unrelated attributes and inline scripts alone.
  return (
    html
      // The imported :root rules also override navigation and footer fonts.
      // Inherit the shared site families, leaving other CMS styles intact.
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (style) =>
        style
          .replace(/--ff-display:\s*['"]Playfair Display['"],\s*Georgia,\s*serif;/gi, '')
          .replace(/--ff-body:\s*['"]DM Sans['"],\s*system-ui,\s*sans-serif;/gi, ''),
      )
      .replace('<main>', '')
      .replace('</main>', '')
      .replace(/<(\/?)h4>/g, '<$1h3>')
      .replace(/(\.(?:planon-row-content|ctrl-mode-head|evo-point-content) )h4\b/g, '$1h3')
      .replace(
        /href="(?:\.\/)?(autonomous-execution|persistent-memory|self-evolving-skills)\.html"/g,
        'href="/features/$1"',
      )
      // Replace the old cross-promotions (including the retired article) with one worked example.
      .replace(
        /<a href="https:\/\/noumi\.ai\/blog\/(?:ai-in-project-management|competitive-analysis-tools|how-to-use-ai-to-take-meeting-notes|best-long-term-memory-ai-tools|how-to-organize-files-with-ai)" class="(?:pm-blog-link|orch-card-blog-link)"[^>]*>[^<]*<\/a>/g,
        '',
      )
      // The shared closing invitation already follows the feature content.
      .replace(/<section\b[^>]*\sclass=["']cta-band["'][^>]*>[\s\S]*?<\/section>/gi, '')
      .replace(/<img\b[^>]*-hero\.webp"[^>]*>/, (image) => {
        const sized = image.includes(' width=') ? '' : ' ' + feature.size
        return image
          .replace(/ loading="lazy"/, '')
          .replace('<img ', '<img loading="eager" fetchpriority="high"' + sized + ' ')
      })
      .replace(
        'AI that plans, executes, <em>delivers</em>.',
        'Autonomous execution <em>for RFPs</em>',
      )
      .replace(
        'Persistent Memory<br>for <em>Real Work</em>',
        'Persistent memory for <em>customer projects</em>',
      )
      .replace(
        'An AI That Gets Better <em>Every Time You Use It.</em>',
        'Self-evolving skills <em>for better bids</em>',
      )
      .replace(feature.original, feature.summary)
      .replace(
        /(<p class="(?:pm|ae)-hero-sub">[^<]*<\/p>)/,
        '$1<div class="feature-action">' + hero + '</div>',
      )
      .replace(
        '<section class="sec sec--why"',
        '<aside class="feature-example" aria-label="Worked example"><strong>Presales example</strong><p>' +
          feature.example +
          '</p><a href="' +
          feature.href +
          '">' +
          feature.label +
          ' →</a></aside><section class="sec sec--why"',
      )
      .replace(
        'How does Noumi decide what\'s "high-risk"?',
        "How does Noumi decide what's high-risk?",
      )
  )
}
