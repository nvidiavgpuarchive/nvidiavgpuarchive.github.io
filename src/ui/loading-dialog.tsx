import type { TFunction } from 'i18next'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { LoadProgress } from '../data/load-data'
import { formatBytes } from '../format'
import { useModalDialog } from './use-modal-dialog'

type LoadingDialogProps = {
  onDismiss: () => void
  progress: LoadProgress
}

const progressLabel = (progress: LoadProgress, t: TFunction, locale: string) =>
  progress.phase === 'parsing'
    ? t('loading.parsingDump')
    : t('loading.loadingDumpBytes', {
        loaded: formatBytes(progress.loaded, locale) || '0',
        total: formatBytes(progress.total, locale),
      })

export function LoadingDialog({ onDismiss, progress }: LoadingDialogProps) {
  const { i18n, t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const label = progressLabel(progress, t, i18n.language)
  const percentage = progress.total
    ? Math.min(100, Math.round((progress.loaded / progress.total) * 100))
    : undefined

  useModalDialog(dialogRef)

  return (
    <dialog
      aria-labelledby="loading-title"
      className="loading-dialog"
      onCancel={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onDismiss()
        }
      }}
      ref={dialogRef}
    >
      <article>
        <h2 id="loading-title">{t('loading.dataTitle')}</h2>
        <div className="loading-dialog__meta">
          <p>{label}</p>
          {percentage === undefined ? null : <span>{percentage}%</span>}
        </div>
        {percentage === undefined ? (
          <div
            aria-label={label}
            className="loading-dialog__progress loading-dialog__progress--indeterminate"
            role="progressbar"
          >
            <span />
          </div>
        ) : (
          <progress className="loading-dialog__progress" max={100} value={percentage}>
            {percentage}%
          </progress>
        )}
      </article>
    </dialog>
  )
}
