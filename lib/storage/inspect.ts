import sharp from 'sharp'

export const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp']
const DOCUMENT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  hwp: 'application/x-hwp',
  hwpx: 'application/hwp+zip',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}
export const documentMime = (ext: string): string | undefined => (Object.hasOwn(DOCUMENT_MIME, ext) ? DOCUMENT_MIME[ext] : undefined)
export const extensionOf = (name: string): string => /\.([a-z0-9]{1,8})$/i.exec(name)?.[1]?.toLowerCase() ?? ''

const starts = (bytes: Buffer, hex: string) => bytes.subarray(0, hex.length / 2).toString('hex') === hex
const utf16 = (value: string) => Buffer.from(value, 'utf16le')

/** 확장자와 실제 내용이 모두 맞는지 본다. 악성 문서를 걸러 내지는 못한다. */
export function isDocument(ext: string, bytes: Buffer): boolean {
  if (ext === 'pdf') return bytes.subarray(0, 1024).includes('%PDF-')
  if (['hwp', 'doc', 'xls', 'ppt'].includes(ext)) {
    if (!starts(bytes, 'd0cf11e0a1b11ae1')) return false
    if (ext === 'hwp') return bytes.includes(utf16('FileHeader')) && bytes.includes('HWP Document File')
    if (ext === 'doc') return bytes.includes(utf16('WordDocument'))
    if (ext === 'xls') return bytes.includes(utf16('Workbook')) || bytes.includes(utf16('Book'))
    return bytes.includes(utf16('PowerPoint Document'))
  }
  if (!starts(bytes, '504b0304') || bytes.includes('vbaProject.bin')) return false
  if (ext === 'hwpx') return bytes.subarray(0, 200).includes('application/hwp+zip')
  const folder = { docx: 'word/', xlsx: 'xl/', pptx: 'ppt/' }[ext]
  return folder !== undefined && bytes.includes('[Content_Types].xml') && bytes.includes(folder)
}

export const isHeic = (bytes: Buffer): boolean =>
  bytes.subarray(4, 8).toString('latin1') === 'ftyp' && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(bytes.subarray(8, 12).toString('latin1'))

export type ConvertedImage = { full: Buffer; thumb: Buffer; width: number; height: number }

/** 사진을 새로 만들어 촬영 위치 같은 정보를 없앤다. 읽을 수 없으면 null. */
export async function convertImage(bytes: Buffer): Promise<ConvertedImage | null> {
  try {
    const options = { limitInputPixels: 60_000_000, failOn: 'error' as const }
    const { format } = await sharp(bytes, options).metadata()
    if (!format || !['jpeg', 'png', 'webp'].includes(format)) return null
    const resize = (edge: number, quality: number) => sharp(bytes, options).rotate()
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true }).webp({ quality }).toBuffer({ resolveWithObject: true })
    const full = await resize(2048, 82)
    const thumb = await resize(640, 76)
    return { full: full.data, thumb: thumb.data, width: full.info.width, height: full.info.height }
  } catch {
    return null
  }
}
