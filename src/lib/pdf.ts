import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export interface ExtractedText {
  text: string
  pages: number
}

export interface ExtractProgress {
  page: number
  pages: number
}

/** Extrae texto de un PDF en el hilo principal, página a página. */
export async function extractPdf(
  file: File,
  onProgress?: (progress: ExtractProgress) => void,
): Promise<ExtractedText> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjs.getDocument({ data })
  const pdf = await loadingTask.promise
  const pages: string[] = []

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()
      let buffer = ''
      for (const item of content.items) {
        if ('str' in item) {
          buffer += item.str
          buffer += item.hasEOL ? '\n' : ' '
        }
      }
      pages.push(buffer.replace(/[ \t]+/g, ' ').trim())
      page.cleanup()
      onProgress?.({ page: pageNumber, pages: pdf.numPages })
    }
  } finally {
    await loadingTask.destroy()
  }

  return {
    text: pages.filter(Boolean).join('\n\n'),
    pages: pdf.numPages,
  }
}

export function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

export function isPlainText(file: File): boolean {
  return (
    file.type.startsWith('text/') ||
    /\.(txt|md|markdown|csv|json|log)$/i.test(file.name)
  )
}

export async function extractText(
  file: File,
  onProgress?: (progress: ExtractProgress) => void,
): Promise<ExtractedText> {
  if (isPdf(file)) return extractPdf(file, onProgress)
  if (isPlainText(file)) {
    const text = await file.text()
    return { text, pages: Math.max(1, Math.ceil(text.length / 3200)) }
  }
  throw new Error('Formato no soportado. Sube un PDF o un archivo de texto (.txt, .md, .csv).')
}

export function readableError(error: unknown): string {
  if (error instanceof Error) {
    if (/password/i.test(error.message)) return 'El PDF está protegido con contraseña.'
    if (/invalid pdf/i.test(error.message)) return 'El archivo no parece un PDF válido.'
    return error.message
  }
  return 'No se pudo procesar el archivo.'
}
