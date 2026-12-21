import { Columns3 } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { ColumnField } from '../table/columns'
import { useOutsidePointerDown } from './use-outside-pointer-down'
import { Tooltip } from './tooltip'

type ColumnVisibilityMenuProps = {
  columns: Array<{ field: ColumnField; label: string }>
  open: boolean
  visibleColumns: Record<ColumnField, boolean>
  onClose: () => void
  onToggle: () => void
  onVisibilityChange: (field: ColumnField, visible: boolean) => void
}

export function ColumnVisibilityMenu({
  columns,
  open,
  visibleColumns,
  onClose,
  onToggle,
  onVisibilityChange,
}: ColumnVisibilityMenuProps) {
  const { t } = useTranslation()
  const rootRef = useRef<HTMLDivElement>(null)

  useOutsidePointerDown(rootRef, open, onClose)

  return (
    <div className="column-menu-root" ref={rootRef}>
      <Tooltip content={t('actions.toggleColumns')}>
        {(tooltipProps) => (
          <button {...tooltipProps} className="icon-button" onClick={onToggle} type="button">
            <Columns3 aria-hidden="true" size={24} />
            <span>{t('actions.columns')}</span>
          </button>
        )}
      </Tooltip>

      {open ? (
        <div className="column-menu" role="menu">
          {columns.map((column) => (
            <label className="column-menu__option" key={column.field}>
              <input
                className="column-menu__checkbox"
                checked={visibleColumns[column.field]}
                onChange={(event) => onVisibilityChange(column.field, event.target.checked)}
                type="checkbox"
              />
              <span aria-hidden="true" className="column-menu__box" />
              <span className="column-menu__label">{column.label}</span>
            </label>
          ))}
        </div>
      ) : null}
    </div>
  )
}
