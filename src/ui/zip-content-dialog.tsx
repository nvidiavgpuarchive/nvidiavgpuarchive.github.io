import { useTranslation } from 'react-i18next'
import type { DownloadRow } from '../data/types'
import { ModalDialog } from './modal-dialog'

type ZipContentDialogProps = {
  row: DownloadRow
  onClose: () => void
}

export function ZipContentDialog({ row, onClose }: ZipContentDialogProps) {
  const { t } = useTranslation()

  return (
    <ModalDialog
      closeLabel={t('actions.closeZipContent')}
      compact
      onClose={onClose}
      title={t('actions.zipContent')}
    >
      <section className="details-section details-section--first">
        <pre>
          <code>{row.zipContent.join('\n')}</code>
        </pre>
      </section>
    </ModalDialog>
  )
}
