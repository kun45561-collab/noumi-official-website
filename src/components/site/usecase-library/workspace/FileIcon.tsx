import type { ExampleFile } from '@/lib/site/usecase-library-examples'

export const fileIcons = '/assets/se-use-cases/assets/icons'

const formats: Record<string, string> = {
  doc: 'word',
  docx: 'word',
  xls: 'excel',
  xlsm: 'excel',
  xlsx: 'excel',
  ppt: 'ppt',
  pptx: 'ppt',
  pdf: 'pdf',
  csv: 'csv',
  html: 'html',
  md: 'md',
  markdown: 'md',
  sql: 'sql',
  drawio: 'diagram',
  bpmn: 'diagram',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  svg: 'image',
}

export function fileFormat(name: string) {
  const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase()
  return (extension && formats[extension]) || 'file'
}

export function outputFormat(file: ExampleFile) {
  return file.format ?? (file.kind === 'link' ? 'link' : fileFormat(file.filename ?? file.label))
}

const iconAssets = new Set(['word', 'excel', 'ppt', 'md', 'html', 'pdf', 'csv'])

export function FileIcon({
  name,
  format = fileFormat(name),
  className,
  alt = '',
}: {
  name: string
  format?: string
  className?: string
  alt?: string
}) {
  if (iconAssets.has(format)) {
    return (
      <img
        className={className}
        src={fileIcons + '/' + format + '.svg'}
        width="20"
        height="20"
        data-file-format={format}
        alt={alt}
        aria-hidden="true"
      />
    )
  }

  const graphic = {
    image: 'M3 4h14v12H3z M3.5 13.5 7 10l3 2.5 3-4 3.5 3.5 M7 7.5h.01',
    diagram: 'M7 2.5h6v4H7z M2.5 13h5v4h-5z M12.5 13h5v4h-5z M10 6.5v3m-5 3.5V9.5h10V13',
    link: 'm8 12 4-4m-5.5 6-.6.6a2.8 2.8 0 0 1-4-4l3-3a2.8 2.8 0 0 1 4 0m4.6-1.6.6-.6a2.8 2.8 0 0 1 4 4l-3 3a2.8 2.8 0 0 1-4 0',
    sql: 'M5 2.5h6l4 4v11H5z M11 2.5v4h4 M7.5 11l-1 1.5 1 1.5m5-3 1 1.5-1 1.5m-2-3.25-1 3.5',
    file: 'M5 2.5h6l4 4v11H5z M11 2.5v4h4 M7.5 10.5h5m-5 3h5',
  }
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="#536b83"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-file-format={format}
      aria-hidden="true"
    >
      <path d={graphic[format as keyof typeof graphic] ?? graphic.file} />
    </svg>
  )
}
