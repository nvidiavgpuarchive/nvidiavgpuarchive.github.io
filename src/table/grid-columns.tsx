import type { ColDef, ICellRendererParams } from 'ag-grid-community'
import type { TFunction } from 'i18next'
import type { DownloadRow } from '../data/types'
import { formatDate } from '../format'
import { DownloadActions, type DownloadActionPanel } from '../ui/download-actions'
import { columns, type ColumnField } from './columns'

// What the search box matches in each row, beyond what the columns show.
const extraSearchText: Partial<Record<ColumnField, (row: DownloadRow) => string>> = {
  description: (row) => `${row.description} ${row.filename} ${row.downloadId}`,
}

export const createGridColumns = (
  onOpenPanel: (row: DownloadRow, panel: DownloadActionPanel) => void,
  t: TFunction,
  locale: string,
  visibleColumns: Record<ColumnField, boolean>,
): ColDef<DownloadRow>[] => [
  ...columns.map((column): ColDef<DownloadRow> => ({
    field: column.field,
    flex: column.flex,
    headerName: t(column.labelKey),
    hide: !visibleColumns[column.field],
    minWidth: column.minWidth,
    tooltipField: column.field,
    ...(column.field === 'releaseDate'
      ? {
          sort: 'desc' as const,
          valueFormatter: ({ value }: { value: string | undefined }) =>
            formatDate(value ?? '', locale),
        }
      : {}),
    ...(extraSearchText[column.field]
      ? {
          getQuickFilterText: ({ data }: { data: DownloadRow }) =>
            extraSearchText[column.field]!(data),
        }
      : {}),
  })),
  {
    cellRenderer: ({ data }: ICellRendererParams<DownloadRow>) =>
      data ? <DownloadActions onOpenPanel={onOpenPanel} row={data} /> : null,
    colId: 'actions',
    flex: 2,
    getQuickFilterText: () => '',
    headerName: t('table.columns.actions'),
    minWidth: 150,
    sortable: false,
  },
]
