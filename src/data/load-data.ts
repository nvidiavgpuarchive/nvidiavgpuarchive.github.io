// The data file is built into the site (a content-hashed asset), so the
// browser's HTTP cache keeps it between visits and a new deploy brings a new one.
import dataUrl from '../generated/downloads.json?url'
import { toDownloadRow } from './normalize'
import type { DataFile, DownloadRow } from './types'

export type LoadProgress = {
  phase: 'downloading' | 'parsing'
  loaded: number
  total: number
}

export type LoadedData = {
  rows: DownloadRow[]
  indexUpdatedAt: number | null
}

export async function loadData(onProgress: (progress: LoadProgress) => void): Promise<LoadedData> {
  const total = __DATA_FILE_BYTES__
  const response = await fetch(dataUrl)

  if (!response.ok || !response.body) {
    throw new Error(`Loading the download list failed: ${response.status} ${response.statusText}`)
  }

  // Count bytes as they arrive (after decompression, which is what `total` measures).
  let loaded = 0
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        loaded += chunk.byteLength
        onProgress({ phase: 'downloading', loaded, total })
        controller.enqueue(chunk)
      },
    }),
  )
  const text = await new Response(counted).text()

  onProgress({ phase: 'parsing', loaded: total, total })
  const data = JSON.parse(text) as DataFile

  return { rows: data.records.map(toDownloadRow), indexUpdatedAt: data.indexUpdatedAt }
}
