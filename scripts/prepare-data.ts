/**
 * Writes src/generated/downloads.json, the data the site ships with, from the
 * index's dump.json: only the fields the site shows, with each zip's file
 * listing taken out of the Internet Archive description HTML.
 *
 * Sources (for local work, point them at a checkout of the index):
 *   STATIC_DUMP_FILE / STATIC_DUMP_URL       dump.json
 *   STATIC_DOCGEN_FILE / STATIC_DOCGEN_URL   .docgen (when the index was generated)
 *
 * `npm run dev` keeps an existing file; `npm run build` always refreshes it.
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { normalizeDump } from '../src/data/normalize'
import type { DataFile, DumpFile } from '../src/data/types'

const INDEX_RAW = 'https://raw.githubusercontent.com/nvidiavgpuarchive/index/refs/heads/main'
export const DATA_FILE = path.resolve('src/generated/downloads.json')

async function readSource(fileVar: string, urlVar: string, defaultUrl: string) {
  const file = process.env[fileVar]

  if (file) {
    return readFile(path.resolve(file), 'utf8')
  }

  const url = process.env[urlVar] ?? defaultUrl
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Fetching ${url} failed: ${response.status} ${response.statusText}`)
  }

  return response.text()
}

async function main() {
  if (process.argv.includes('--if-missing')) {
    const existing = await stat(DATA_FILE).catch(() => undefined)

    if (existing) {
      return
    }
  }

  const [dumpText, docgenText] = await Promise.all([
    readSource('STATIC_DUMP_FILE', 'STATIC_DUMP_URL', `${INDEX_RAW}/dump.json`),
    readSource('STATIC_DOCGEN_FILE', 'STATIC_DOCGEN_URL', `${INDEX_RAW}/.docgen`).catch(() => ''),
  ])
  const indexUpdatedSeconds = Number(docgenText.trim())
  const data: DataFile = {
    indexUpdatedAt: indexUpdatedSeconds > 0 ? indexUpdatedSeconds * 1000 : null,
    records: normalizeDump(JSON.parse(dumpText) as DumpFile),
  }
  const json = JSON.stringify(data)

  await mkdir(path.dirname(DATA_FILE), { recursive: true })
  await writeFile(DATA_FILE, json)
  console.log(
    `[data] ${data.records.length} downloads, ${(json.length / 1024 ** 2).toFixed(1)} MB -> ${path.relative('.', DATA_FILE)}`,
  )
}

await main()
