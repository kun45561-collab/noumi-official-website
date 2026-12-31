type FileFormat = { label: string; name: string; glyph: string; color: string; mime: string }

const format = (
  label: string,
  name: string,
  glyph: string,
  color: string,
  mime: string,
): FileFormat => ({ label, name, glyph, color, mime })

const formats: Record<string, FileFormat> = {
  XLSX: format(
    'Excel',
    'Excel workbook',
    'X',
    '#107c41',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ),
  DOCX: format(
    'Word',
    'Word document',
    'W',
    '#185abd',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ),
  DOC: format('Word', 'Word document', 'W', '#185abd', 'application/msword'),
  PPTX: format(
    'PowerPoint',
    'PowerPoint deck',
    'P',
    '#b84122',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ),
  PDF: format('PDF', 'PDF document', 'PDF', '#aa313c', 'application/pdf'),
  ZIP: format('ZIP', 'Resource pack (.zip)', 'ZIP', '#79602e', 'application/zip'),
  DRAWIO: format('Draw.io', 'Draw.io diagram', 'D', '#ac580b', 'application/xml'),
  EXCALIDRAW: format('Excalidraw', 'Excalidraw drawing', 'Ex', '#6955a3', 'application/json'),
  HTML: format('HTML', 'HTML example', '<>', '#a64427', 'text/html'),
  SVG: format('SVG', 'Vector diagram', 'V', '#7053a0', 'image/svg+xml'),
  PNG: format('PNG', 'PNG image', 'Im', '#3e7083', 'image/png'),
  JPG: format('JPEG', 'JPEG image', 'Im', '#3e7083', 'image/jpeg'),
  JSON: format('JSON', 'JSON model', '{}', '#8b5920', 'application/json'),
  MD: format('Markdown', 'Markdown document', 'M', '#4e677b', 'text/markdown'),
  CSV: format('CSV', 'CSV table', 'X', '#487357', 'text/csv'),
  PUML: format('PlantUML', 'PlantUML diagram', 'U', '#6b4a83', 'text/plain'),
  PY: format('Python', 'Python source', 'Py', '#42678a', 'text/x-python'),
  SKILL: format('AI skill', 'AI skill (.zip)', 'AI', '#614889', 'application/zip'),
  EMAIL: format('Email', 'Copyable text', '@', '#185ba8', 'text/plain'),
  PROMPT: format('Prompt', 'Copy-ready prompt', '>_', '#483856', 'text/plain'),
}

export function fileFormat(code: string): FileFormat {
  return (
    formats[code.toUpperCase().replace('DRAW.IO', 'DRAWIO')] ?? {
      label: code,
      name: code,
      glyph: code.slice(0, 2),
      color: '#655967',
      mime: 'application/octet-stream',
    }
  )
}
