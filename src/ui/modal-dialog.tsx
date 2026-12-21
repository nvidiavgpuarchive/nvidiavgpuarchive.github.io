import { X } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { Tooltip } from './tooltip'
import { useModalDialog } from './use-modal-dialog'

type ModalDialogProps = {
  title: string
  closeLabel: string
  compact?: boolean
  onClose: () => void
  children: ReactNode
}

// A modal with a title and a close button; Escape or a click on the backdrop
// closes it too.
export function ModalDialog({
  title,
  closeLabel,
  compact = false,
  onClose,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useModalDialog(dialogRef)

  return (
    <dialog
      aria-labelledby={titleId}
      className={compact ? 'details-dialog details-dialog--compact' : 'details-dialog'}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      ref={dialogRef}
    >
      <article className={compact ? 'details-panel details-panel--compact' : 'details-panel'}>
        <header className="details-header">
          <h2 id={titleId}>{title}</h2>
          <Tooltip content={closeLabel}>
            {(tooltipProps) => (
              <button {...tooltipProps} className="dialog-close" onClick={onClose} type="button">
                <X aria-hidden="true" size={30} />
              </button>
            )}
          </Tooltip>
        </header>
        {children}
      </article>
    </dialog>
  )
}
