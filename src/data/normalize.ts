import type { DownloadRecord, DownloadRow, DumpEntry, DumpFile } from './types'

const CHECKSUM_KEYS = ['md5', 'sha1', 'sha256', 'sha512', 'blake2b'] as const

const ARCHIVE = 'https://archive.org'

const zipContentFromDescription = (description: string | undefined) => {
  const block = description?.split('<pre><code>').at(-1)?.split('</code></pre>')[0]

  if (!description?.includes('<pre><code>') || !block) {
    return []
  }

  return block
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

const toRecord = (key: string, entry: DumpEntry): DownloadRecord => {
  const meta = entry.meta ?? {}
  const file = entry.file ?? {}

  return {
    id: entry.identifier || meta.downloadId || key,
    downloadId: meta.downloadId ?? '',
    description: meta.description ?? '',
    name: meta.name ?? '',
    category: meta.category ?? '',
    nonDriverCategory: entry.ia_meta?.nondrivercategory ?? '',
    productName: meta.productName ?? '',
    productFamilies: meta.productFamilies ?? [],
    productVersion: meta.version ?? '',
    platform: meta.platformName ?? '',
    platformVersion: meta.platformVersion ?? '',
    releaseDate: meta.releaseDate ?? '',
    linkType: meta.linkType ?? '',
    downloadType: meta.downloadType ?? '',
    checksumFormat: meta.checksumFormat ?? '',
    filename: file.filenames?.[0] ?? '',
    size: file.size ?? 0,
    checksums: CHECKSUM_KEYS.flatMap((format) =>
      file[format] ? [{ format: format.toUpperCase(), value: file[format] }] : [],
    ),
    zipContent: zipContentFromDescription(entry.ia_meta?.description),
  }
}

// Newest first.
export const normalizeDump = (dump: DumpFile): DownloadRecord[] =>
  Object.entries(dump)
    .map(([key, entry]) => toRecord(key, entry))
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || a.id.localeCompare(b.id))

export const toDownloadRow = (record: DownloadRecord): DownloadRow => {
  const item = encodeURIComponent(record.id)

  return {
    ...record,
    productFamily: record.productFamilies.join(', '),
    // The archived file itself (not archive.org/compress/, which zips the whole
    // item on the fly: a zip inside a zip, with no size or resume support).
    fileUrl: record.filename
      ? `${ARCHIVE}/download/${item}/${encodeURIComponent(record.filename)}`
      : `${ARCHIVE}/details/${item}`,
    torrentUrl: `${ARCHIVE}/download/${item}/${item}_archive.torrent`,
    archiveUrl: `${ARCHIVE}/details/${item}`,
  }
}
