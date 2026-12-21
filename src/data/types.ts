// dump.json, as nvidiavgpuarchive/index publishes it (only the parts read here).

export type EntryMeta = {
  checksumFormat?: string
  category?: string
  description?: string
  downloadId?: string
  downloadType?: string
  linkType?: string
  name?: string
  platformName?: string
  platformVersion?: string
  productFamilies?: string[]
  productName?: string
  releaseDate?: string
  version?: string
}

export type EntryFile = {
  size?: number
  filenames?: string[]
  md5?: string
  sha1?: string
  sha256?: string
  sha512?: string
  blake2b?: string
}

export type ArchiveMeta = {
  // HTML; for zip files it ends with the zip's file listing in <pre><code>.
  description?: string
  nondrivercategory?: string
}

export type DumpEntry = {
  identifier?: string
  meta?: EntryMeta
  file?: EntryFile
  ia_meta?: ArchiveMeta
}

export type DumpFile = Record<string, DumpEntry>

// The site's own data file (src/generated/downloads.json), written at build
// time by scripts/prepare-data.ts from dump.json.

export type Checksum = {
  format: string
  value: string
}

export type DownloadRecord = {
  id: string // the Internet Archive identifier
  downloadId: string
  description: string
  name: string
  category: string
  nonDriverCategory: string
  productName: string
  productFamilies: string[]
  productVersion: string
  platform: string
  platformVersion: string
  releaseDate: string // YYYY-MM-DD
  linkType: string
  downloadType: string
  checksumFormat: string
  filename: string
  size: number
  checksums: Checksum[]
  zipContent: string[]
}

export type DataFile = {
  indexUpdatedAt: number | null // when the index was last generated, Unix ms
  records: DownloadRecord[]
}

// A record as the table and pages show it.
export type DownloadRow = DownloadRecord & {
  productFamily: string
  fileUrl: string
  torrentUrl: string
  archiveUrl: string
}
