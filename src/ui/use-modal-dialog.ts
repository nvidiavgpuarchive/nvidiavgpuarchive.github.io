import { useLayoutEffect, type RefObject } from 'react'

// Opens the <dialog> as a modal when the component mounts and closes it when it
// unmounts. Open tooltips are closed first so they don't sit above the dialog.
export function useModalDialog(dialogRef: RefObject<HTMLDialogElement | null>) {
  useLayoutEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (!dialog.open) {
      document.dispatchEvent(new Event('app:close-tooltips'))
      dialog.showModal()
    }

    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [dialogRef])
}
