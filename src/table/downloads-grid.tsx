import type {
  ColDef,
  DoesExternalFilterPass,
  GridReadyEvent,
  IsExternalFilterPresent,
} from 'ag-grid-community'
import { AgGridReact } from 'ag-grid-react'
import { useTranslation } from 'react-i18next'
import { splitQuickFilter } from './filters'
import { gridTheme } from './grid-setup'
import type { DownloadRow } from '../data/types'

type DownloadsGridProps = {
  columnDefs: ColDef<DownloadRow>[]
  rows: DownloadRow[]
  doesExternalFilterPass: DoesExternalFilterPass<DownloadRow>
  isExternalFilterPresent: IsExternalFilterPresent<DownloadRow>
  lastUpdatedAt?: number
  onGridReady: (event: GridReadyEvent<DownloadRow>) => void
  quickFilterText: string
}

const defaultColDef: ColDef<DownloadRow> = {
  flex: 1,
  filter: false,
  resizable: true,
  sortable: true,
  suppressHeaderMenuButton: true,
}

export function DownloadsGrid({
  columnDefs,
  doesExternalFilterPass,
  isExternalFilterPresent,
  lastUpdatedAt,
  onGridReady,
  quickFilterText,
  rows,
}: DownloadsGridProps) {
  const { i18n, t } = useTranslation()
  const rtl = i18n.dir() === 'rtl'
  const lastUpdatedLabel = lastUpdatedAt
    ? new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(lastUpdatedAt))
    : undefined

  return (
    <section aria-label="Downloads table" className="downloads-grid-shell">
      <AgGridReact<DownloadRow>
        animateRows={false}
        cacheQuickFilter
        className="downloads-grid"
        columnDefs={columnDefs}
        defaultColDef={defaultColDef}
        enableRtl={rtl}
        ensureDomOrder
        key={rtl ? 'rtl' : 'ltr'}
        getRowId={({ data }) => data.id}
        headerHeight={38}
        includeHiddenColumnsInQuickFilter
        doesExternalFilterPass={doesExternalFilterPass}
        isExternalFilterPresent={isExternalFilterPresent}
        localeText={{
          firstPage: t('table.firstPage'),
          lastPage: t('table.lastPage'),
          nextPage: t('table.nextPage'),
          of: t('table.of'),
          page: t('table.page'),
          pageSizeSelectorLabel: t('table.pageSizeSelectorLabel'),
          previousPage: t('table.previousPage'),
          to: t('table.to'),
        }}
        onGridReady={onGridReady}
        pagination
        paginationPageSize={20}
        paginationPageSizeSelector={[15, 20, 25, 50, 100]}
        quickFilterParser={splitQuickFilter}
        quickFilterText={quickFilterText}
        rowData={rows}
        rowHeight={34}
        suppressCellFocus
        suppressDragLeaveHidesColumns
        theme={gridTheme}
        tooltipHideDelay={10000}
        tooltipInteraction
        tooltipMouseTrack
        tooltipShowDelay={1}
        tooltipShowMode="standard"
        tooltipSwitchShowDelay={1}
        tooltipTrigger="hover"
      />
      {lastUpdatedLabel ? (
        <p className="downloads-grid__last-updated">
          {t('table.lastUpdated', { date: lastUpdatedLabel })}
        </p>
      ) : null}
    </section>
  )
}
