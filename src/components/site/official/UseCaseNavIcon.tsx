import { libraryPath, PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import type { ReactNode } from 'react'

const icons: Record<string, ReactNode> = {
  [libraryPath('rp')]: (
    <>
      <rect x="5" y="4.75" width="14" height="16" rx="3" fill="var(--use-case-icon-tint)" />
      <rect x="9" y="3" width="6" height="3.5" rx="1.5" fill="white" />
      <path d="m8.4 10.5 1.1 1.1 2-2.2m-3.1 6.3 1.1 1.1 2-2.2m2.1-3.6H16m-2.4 5.2H16" />
    </>
  ),
  [libraryPath('proposals-documents')]: (
    <>
      <path d="M6 6H5.5A2.5 2.5 0 0 0 3 8.5v10A2.5 2.5 0 0 0 5.5 21H15" />
      <path
        d="M8 5.5A2.5 2.5 0 0 1 10.5 3H16l4 4v10a2 2 0 0 1-2 2h-7.5A2.5 2.5 0 0 1 8 16.5z"
        fill="var(--use-case-icon-tint)"
      />
      <path d="M16 3v3a1 1 0 0 0 1 1h3m-9 4h6m-6 3.5h4" />
    </>
  ),
  [libraryPath('diagrams')]: (
    <>
      <rect x="8.5" y="3.25" width="7" height="5.5" rx="1.5" fill="var(--use-case-icon-tint)" />
      <path d="M12 8.75v3.5m-6 3v-2a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v2" />
      <rect x="2.5" y="15.25" width="7" height="5.5" rx="1.5" fill="var(--use-case-icon-tint)" />
      <rect x="14.5" y="15.25" width="7" height="5.5" rx="1.5" fill="var(--use-case-icon-tint)" />
    </>
  ),
  [libraryPath('presentations')]: (
    <>
      <rect x="3" y="4" width="18" height="13.5" rx="2.5" fill="var(--use-case-icon-tint)" />
      <path d="m7 13.5 3.1-3.2 2.3 1.8L17 8m-5 9.5V21m-3.5 0h7" />
    </>
  ),
  [libraryPath('quotes-spreadsheets')]: (
    <>
      <rect x="3.5" y="4" width="17" height="16" rx="2.5" fill="var(--use-case-icon-tint)" />
      <path d="M3.5 9.25h17M3.5 14.5h17m-11.25-5.25V20m5.5-10.75V20" />
    </>
  ),
  [libraryPath('research-business-cases')]: (
    <>
      <circle cx="10.5" cy="10.5" r="6.75" fill="var(--use-case-icon-tint)" />
      <path d="m15.5 15.5 4.5 4.5M8 13v-2m2.5 2V9m2.5 4V7.5" />
    </>
  ),
  [libraryPath('app-prototype')]: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.75" fill="var(--use-case-icon-tint)" />
      <path d="M3 9h18m-13 0v10.5m3-6.7h6.5m-6.5 3h4" />
      <circle cx="6.2" cy="6.8" r=".55" fill="currentColor" stroke="none" />
      <circle cx="8.6" cy="6.8" r=".55" fill="currentColor" stroke="none" />
    </>
  ),
  [PRESALES_PLAYBOOK_PATH]: (
    <>
      <path
        d="M12 6.5C9.5 4.8 7 4.5 3 5.5v13c4-1 6.5-.7 9 1 2.5-1.7 5-2 9-1v-13c-4-1-6.5-.7-9 1Z"
        fill="var(--use-case-icon-tint)"
      />
      <path d="M12 6.5v13m-6-9.7c1.1-.2 2-.15 3 .15m-3 2.7c1.1-.2 2-.15 3 .15m6-2.85c1-.3 1.9-.35 3-.15m-3 3c1-.3 1.9-.35 3-.15" />
    </>
  ),
}

export function UseCaseNavIcon({ href }: { href: string }) {
  return (
    <svg
      aria-hidden="true"
      className="use-case-nav-icon"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[href] ?? (
        <path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" />
      )}
    </svg>
  )
}
