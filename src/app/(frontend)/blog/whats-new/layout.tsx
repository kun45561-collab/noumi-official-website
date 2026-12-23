import '../blog-shared.css'
import '../blog-index.css'
import './updates.css'
export default function UpdatesLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="noumi-blog blog-index wn">
      <div className="blog-frame">{children}</div>
    </main>
  )
}
