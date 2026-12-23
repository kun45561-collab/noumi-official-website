import '../../_reading/sample.css'
import Link from 'next/link'
import Contents from '../../_reading/Contents'
import { notFound } from 'next/navigation'
import { getUpdate } from '@/lib/site/whats-new-cms'
import { safeDestination } from '@/lib/site/update-fields'
import { updateMetadata, UpdateSchema } from '../seo'
import { root, Stamp, directory, Cover, ArticleBody } from '../parts'
type Props = { params: Promise<{ slug: string }> }
async function lookup({ params }: Props) {
  const { slug } = await params
  return (await getUpdate(slug)) ?? notFound()
}
export async function generateMetadata(props: Props) {
  const item = await lookup(props)
  return updateMetadata(item)
}
export default async function Detail(props: Props) {
  const item = await lookup(props)
  return (
    <div className="wnDetail tp">
      <UpdateSchema item={item} />
      <Link className="wnBack" href={root + '#' + item.slug}>
        ← Back to What’s New
      </Link>
      <div className="wnCols tpText">
        <Contents sections={directory(item)} />
        <div id="overview" className="detail-article wnTop">
          <div className="wnStamp">
            <Stamp item={item} />
          </div>
          <h1>{item.title}</h1>
          <p className="detail-lead">{item.lead}</p>
          <Cover item={item} interactive />
        </div>
        <aside className="wnCard tpTools" aria-label="Try this feature">
          <div className="tpTrial">
            <h2>{item.cardTitle}</h2>
            <p>{item.cardText}</p>
            <ul>
              {[item.benefitOne, item.benefitTwo, item.benefitThree]
                .filter(Boolean)
                .map((benefit, i) => (
                  <li key={i}>
                    <svg aria-hidden="true" width="17" height="21" viewBox="0 0 22 24" fill="none">
                      <path d="m4 12 5 5L19 7" stroke="#c58a22" strokeWidth="1.5" />
                    </svg>
                    {benefit}
                  </li>
                ))}
            </ul>
            <a
              href={safeDestination(item.buttonUrl) ? item.buttonUrl : undefined}
              className="tpTry noumi-modern-cta"
              target="_blank"
              rel="noopener"
            >
              {item.buttonText}
            </a>
          </div>
        </aside>
        <article className="detail-article wnBody">
          <ArticleBody item={item} />
        </article>
      </div>
    </div>
  )
}
