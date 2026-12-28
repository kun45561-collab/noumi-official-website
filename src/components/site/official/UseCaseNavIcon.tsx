import { libraryPath, PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import type { ReactNode } from 'react'

const icons: Record<string, ReactNode> = {
  [libraryPath('rp')]: (
    <>
      <rect x="5" y="4" width="22" height="26" rx="4" fill="#9A94CE" />
      <rect x="7" y="6" width="18" height="22" rx="2.3" fill="#FAF9FF" />
      <path d="M11 5q0-2 2-2h1a2 2 0 0 1 4 0h1q2 0 2 2v2H11z" fill="#59547F" />
      <path
        d="m9.5 12.5 1.5 1.6 2.7-3.3m-4.2 8.1 1.5 1.5 2.7-3.2"
        stroke="#60589F"
        strokeWidth="1.9"
      />
      <path d="M16.5 12.6H22m-5.5 6.2H22M10 24h12" stroke="#AAA6CD" />
    </>
  ),
  [libraryPath('proposals-documents')]: (
    <>
      <rect
        x="4"
        y="5"
        width="20"
        height="24"
        rx="2.8"
        fill="#7396C6"
        transform="rotate(-10 14 17)"
      />
      <rect
        x="8.5"
        y="3.5"
        width="19"
        height="24"
        rx="2.6"
        fill="#FCFDFF"
        stroke="#AEBFD7"
        strokeWidth="1.2"
      />
      <rect x="11.5" y="7" width="13" height="6.5" rx="1.2" fill="#CFDEF2" />
      <path d="m12 13 4.2-4 2.3 2.1 2.4-1.7 3.4 3.6" fill="#678CC5" />
      <path d="M12 17h11.5m-11.5 3.3h11.5M12 23.6h7" stroke="#7895B7" />
    </>
  ),
  [libraryPath('diagrams')]: (
    <>
      <path
        d="M16 10v5.5M7.2 22v-4q0-2.5 2.5-2.5h12.6q2.5 0 2.5 2.5v4"
        stroke="#64728E"
        strokeWidth="1.9"
      />
      <rect x="9" y="3" width="14" height="9" rx="2.4" fill="#6E82C2" />
      <rect x="1.5" y="20" width="11.5" height="8.5" rx="2.3" fill="#72AE9F" />
      <rect x="19" y="20" width="11.5" height="8.5" rx="2.3" fill="#DD9D75" />
    </>
  ),
  [libraryPath('presentations')]: (
    <>
      <path d="M16 21v4m-6 4 6-4 6 4" stroke="#825F55" strokeWidth="1.9" />
      <rect
        x="3.7"
        y="5"
        width="24.6"
        height="17.4"
        rx="1.6"
        fill="#FDEFE5"
        stroke="#DA9F82"
        strokeWidth="1.3"
      />
      <rect x="2" y="3.5" width="28" height="3.4" rx="1.7" fill="#C16F4B" />
      <path d="M14.4 9.5a5 5 0 1 0 5 5h-5z" fill="#D67F59" />
      <path d="M16 8.3v4.6h4.8q-.4-4.3-4.8-4.6" fill="#E8B366" />
    </>
  ),
  [libraryPath('quotes-spreadsheets')]: (
    <>
      <rect
        x="2.7"
        y="4.5"
        width="26.6"
        height="23"
        rx="3"
        fill="#F1F9F5"
        stroke="#6EA392"
        strokeWidth="1.4"
      />
      <path d="M3 10H29V7.4Q29 5 26.5 5h-21Q3 5 3 7.4z" fill="#45866F" />
      <path d="M4 15.6h24M4 21.4h24M12 11v15.5M21 11v15.5" stroke="#A2CABC" strokeWidth="1.2" />
      <rect x="12" y="15.6" width="9" height="5.8" fill="#D3EBDE" stroke="#428266" />
      <rect x="19.8" y="20.1" width="3.2" height="3.2" rx=".5" fill="#428266" />
    </>
  ),
  [libraryPath('research-business-cases')]: (
    <>
      <rect
        x="4"
        y="3"
        width="18.8"
        height="24"
        rx="2.6"
        fill="#FFFBF2"
        stroke="#CBAC7A"
        strokeWidth="1.3"
      />
      <path d="M8 7.6h10M8 11h6" stroke="#B4874E" />
      <path d="M8 22v-5.5M12 22v-8M16 22v-4" stroke="#E2B56D" strokeWidth="2.4" />
      <circle
        cx="20.5"
        cy="18.6"
        r="6.5"
        fill="#F0F5FF"
        fillOpacity=".75"
        stroke="#5E6581"
        strokeWidth="2.2"
      />
      <path d="m25.5 23.6 4.2 4.4" stroke="#545B74" strokeWidth="3.4" />
    </>
  ),
  [libraryPath('app-prototype')]: (
    <>
      <rect
        x="2.4"
        y="4.6"
        width="27.2"
        height="21.4"
        rx="3"
        fill="#F9FCFD"
        stroke="#72A0AD"
        strokeWidth="1.4"
      />
      <path d="M2.6 10h26.8V8Q29.4 5 26.5 5h-21Q2.6 5 2.6 8z" fill="#468392" />
      <path d="M6 7.6h.1m2.8 0H9" stroke="#EBF8F9" strokeWidth="1.7" />
      <rect x="5" y="12.5" width="5" height="11" rx="1" fill="#AFD5D9" />
      <rect x="12" y="12.5" width="14.5" height="5" rx="1" fill="#B7D6E4" />
      <path d="M12.5 21h5" stroke="#86A9B7" />
      <path
        d="m19 17 10 6-4 .9 2 4.3-3.5 1.4-1.7-4.2-2.8 3z"
        fill="#35455E"
        stroke="white"
        strokeWidth="1.1"
      />
    </>
  ),
  [PRESALES_PLAYBOOK_PATH]: (
    <>
      <rect x="4.5" y="3" width="23" height="26.5" rx="3.8" fill="#3E4B69" />
      <path d="M26.5 3v20.5H8.3a4 4 0 0 0-3.8 2V7a4 4 0 0 1 4-4Z" fill="#64759C" />
      <path d="M8.5 3v20.5" stroke="#4A5B83" strokeWidth="2" />
      <path d="M26 25H8.5a1.4 1.4 0 0 0 0 2.8H26z" fill="#F2EEE5" />
      <path d="M19 2.8h5v10l-2.5-2-2.5 2z" fill="#F0C16F" />
      <path d="M12.5 15H22m-9.5 3.3H18" stroke="#FAFAFC" />
    </>
  ),
}

export function UseCaseNavIcon({ href }: { href: string }) {
  return (
    <svg
      className="use-case-nav-icon"
      aria-hidden="true"
      width={32}
      height={32}
      viewBox="0 0 32 32"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      fill="none"
    >
      {icons[href] ?? (
        <path d="M5 5h9v9H5zm13 0h9v9h-9zM5 18h9v9H5zm13 0h9v9h-9z" stroke="#59547F" />
      )}
    </svg>
  )
}
