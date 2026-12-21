import { useTranslation } from 'react-i18next'
import type { DownloadRow } from '../data/types'
import { formatBytes, formatDate } from '../format'
import { ModalDialog } from './modal-dialog'

type DetailsDialogProps = {
  row: DownloadRow
  onClose: () => void
}

export function DetailsDialog({ row, onClose }: DetailsDialogProps) {
  const { i18n, t } = useTranslation()
  const na = t('common.na')

  return (
    <ModalDialog
      closeLabel={t('actions.closeDetails')}
      onClose={onClose}
      title={t('details.title')}
    >
      <section className="details-summary" aria-label={t('details.downloadMetadata')}>
        <div className="details-primary">
          <div className="detail-field detail-field-wide">
            <span>{t('details.description')}:</span>
            <strong>{row.description || row.filename || na}</strong>
          </div>
          <div className="detail-field detail-field-wide">
            <span>{t('details.downloadId')}:</span>
            <strong>{row.downloadId || na}</strong>
          </div>
          <div className="detail-field detail-field-wide">
            <span>{t('details.name')}:</span>
            <strong>{row.name || na}</strong>
          </div>
          <div className="detail-field detail-field-wide">
            <span>{t('details.fileName')}:</span>
            <strong>{row.filename || t('common.noTitle')}</strong>
          </div>
          <div className="details-pair">
            <div className="detail-field">
              <span>{t('details.productName')}:</span>
              <strong>{row.productName || na}</strong>
            </div>
            <div className="detail-field">
              <span>{t('details.fileSize')}:</span>
              <strong>{formatBytes(row.size, i18n.language) || na}</strong>
            </div>
          </div>
          <div className="details-pair">
            <div className="detail-field">
              <span>{t('details.version')}:</span>
              <strong>{row.productVersion || na}</strong>
            </div>
            <div className="detail-field">
              <span>{t('details.platformName')}:</span>
              <strong>{row.platform || na}</strong>
            </div>
          </div>
          <div className="details-pair">
            <div className="detail-field">
              <span>{t('details.platformVersion')}:</span>
              <strong>{row.platformVersion || na}</strong>
            </div>
            <div className="detail-field">
              <span>{t('details.productFamilies')}:</span>
              <strong>{row.productFamily || na}</strong>
            </div>
          </div>
          {row.nonDriverCategory ? (
            <div className="detail-field detail-inline">
              <span>{t('details.nonDriverCategory')}:</span>
              <strong>{row.nonDriverCategory}</strong>
            </div>
          ) : null}
          <div className="detail-field detail-inline">
            <span>{t('details.checksumFormat')}:</span>
            <strong>{row.checksumFormat || na}</strong>
          </div>
        </div>

        <aside className="details-side">
          <div className="detail-field">
            <span>{t('details.releaseDate')}:</span>
            <strong>{formatDate(row.releaseDate, i18n.language) || na}</strong>
          </div>
          <div className="detail-field">
            <span>{t('details.category')}:</span>
            <strong>{row.category || na}</strong>
          </div>
          <div className="detail-field">
            <span>{t('details.linkType')}:</span>
            <strong>{row.linkType || na}</strong>
          </div>
          <div className="detail-field">
            <span>{t('details.downloadType')}:</span>
            <strong>{row.downloadType || na}</strong>
          </div>
        </aside>
      </section>
    </ModalDialog>
  )
}
