import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DownloadRow } from '../data/types'
import { ModalDialog } from './modal-dialog'

type ChecksumsDialogProps = {
  row: DownloadRow
  onClose: () => void
}

const copyText = async (value: string) => {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.append(textarea)
  textarea.select()
  document.execCommand('copy')
  textarea.remove()
}

export function ChecksumsDialog({ row, onClose }: ChecksumsDialogProps) {
  const { t } = useTranslation()
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null)

  const copyChecksum = async (format: string, value: string) => {
    await copyText(value)
    setCopiedFormat(format)
  }

  useEffect(() => {
    if (!copiedFormat) {
      return
    }

    const timeout = window.setTimeout(() => setCopiedFormat(null), 1200)

    return () => window.clearTimeout(timeout)
  }, [copiedFormat])

  return (
    <ModalDialog
      closeLabel={t('actions.closeChecksums')}
      compact
      onClose={onClose}
      title={t('actions.checksums')}
    >
      <section className="details-section details-section--first">
        {row.checksums.length > 0 ? (
          <table>
            <tbody>
              {row.checksums.map((checksum) => (
                <tr key={checksum.format}>
                  <th>{checksum.format}</th>
                  <td>
                    <button
                      className={[
                        'checksum-copy',
                        copiedFormat === checksum.format ? 'checksum-copy--copied' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => void copyChecksum(checksum.format, checksum.value)}
                      type="button"
                    >
                      <code>{checksum.value}</code>
                      <span>
                        {copiedFormat === checksum.format ? t('actions.copied') : t('actions.copy')}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{t('checksums.none')}</p>
        )}
      </section>
    </ModalDialog>
  )
}
