import { useEffect, useState } from 'react'
import { loadData, type LoadProgress } from './data/load-data'
import type { DownloadRow } from './data/types'
import { DownloadsTable } from './table/downloads-table'
import { LoadingDialog } from './ui/loading-dialog'

function App() {
  const [rows, setRows] = useState<DownloadRow[]>([])
  const [indexUpdatedAt, setIndexUpdatedAt] = useState<number | null>(null)
  const [progress, setProgress] = useState<LoadProgress | null>({
    phase: 'downloading',
    loaded: 0,
    total: __DATA_FILE_BYTES__,
  })
  const [loadingDialogDismissed, setLoadingDialogDismissed] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    loadData((next) => active && setProgress(next))
      .then((data) => {
        if (active) {
          setRows(data.rows)
          setIndexUpdatedAt(data.indexUpdatedAt)
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
        }
      })
      .finally(() => active && setProgress(null))

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      {error ? <p role="alert">{error}</p> : null}
      {progress && !loadingDialogDismissed ? (
        <LoadingDialog onDismiss={() => setLoadingDialogDismissed(true)} progress={progress} />
      ) : null}
      <DownloadsTable lastUpdatedAt={indexUpdatedAt ?? undefined} rows={rows} />
    </>
  )
}

export default App
