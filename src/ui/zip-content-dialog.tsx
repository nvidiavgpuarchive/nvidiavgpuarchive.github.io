import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { DownloadRow } from '../data/types'
import { parseZipListing } from '../data/zip-tree'
import { ModalDialog } from './modal-dialog'
import { ZipTree } from './zip-tree'

// Listings up to this long start with every folder unfolded.
const UNFOLDED_UP_TO = 40

type ZipContentDialogProps = {
  row: DownloadRow
  onClose: () => void
}

export function ZipContentDialog({ row, onClose }: ZipContentDialogProps) {
  const { t } = useTranslation()
  const tree = useMemo(() => parseZipListing(row.zipContent), [row.zipContent])

  return (
    <ModalDialog
      closeLabel={t('actions.closeZipContent')}
      compact
      onClose={onClose}
      title={t('actions.zipContent')}
    >
      <section className="details-section details-section--first">
        {tree ? (
          <ZipTree open={row.zipContent.length <= UNFOLDED_UP_TO} root={tree} />
        ) : (
          <pre>
            <code>{row.zipContent.join('\n')}</code>
          </pre>
        )}
      </section>
    </ModalDialog>
  )
}
