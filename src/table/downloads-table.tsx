import type {
  DoesExternalFilterPass,
  GridApi,
  GridReadyEvent,
  IsExternalFilterPresent,
} from 'ag-grid-community'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DownloadRow } from '../data/types'
import { formatDate } from '../format'
import { ChecksumsDialog } from '../ui/checksums-dialog'
import { DetailsDialog } from '../ui/details-dialog'
import type { DownloadActionPanel } from '../ui/download-actions'
import { useOutsidePointerDown } from '../ui/use-outside-pointer-down'
import { ZipContentDialog } from '../ui/zip-content-dialog'
import { columns, csvColumns, defaultVisibleColumns, type ColumnField } from './columns'
import { DownloadsGrid } from './downloads-grid'
import { DownloadsToolbar } from './downloads-toolbar'
import {
  appendSearchTerm,
  appendTextFilter,
  buildFilterChips,
  buildFilterOptions,
  emptyFilters,
  rowMatchesTableFilterModel,
  tableFilterModelHasFilters,
  textFilterConfigs,
  type FilterKey,
  type MultiFiltersState,
  type SearchScopeKey,
  type TableFilterModel,
  type TextFilter,
} from './filters'
import { createGridColumns } from './grid-columns'

type DownloadsTableProps = {
  rows: DownloadRow[]
  lastUpdatedAt?: number
}

type ActiveDialog = {
  panel: DownloadActionPanel
  row: DownloadRow
}

export function DownloadsTable({ rows, lastUpdatedAt }: DownloadsTableProps) {
  const { i18n, t } = useTranslation()
  const gridApiRef = useRef<GridApi<DownloadRow> | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchScope, setSearchScope] = useState<SearchScopeKey>('global')
  const [textFilters, setTextFilters] = useState<TextFilter[]>([])
  const [filters, setFilters] = useState<MultiFiltersState>(emptyFilters)
  const [filterMenuOpen, setFilterMenuOpen] = useState(false)
  const [activeFilterKey, setActiveFilterKey] = useState<FilterKey | null>(null)
  const [columnMenuOpen, setColumnMenuOpen] = useState(false)
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns)
  const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null)
  const searchControlRef = useRef<HTMLFormElement>(null)
  // Filtering follows typing without holding the input back.
  const liveSearch = useDeferredValue(searchInput.trim())

  const openActionPanel = useCallback((row: DownloadRow, panel: DownloadActionPanel) => {
    setActiveDialog({ panel, row })
  }, [])
  const columnDefs = useMemo(
    () => createGridColumns(openActionPanel, t, i18n.language, visibleColumns),
    [i18n.language, openActionPanel, t, visibleColumns],
  )
  const columnOptions = useMemo(
    () => columns.map((column) => ({ field: column.field, label: t(column.labelKey) })),
    [t],
  )
  const filterOptions = useMemo(() => buildFilterOptions(rows), [rows])
  // The search box (all fields) is AG Grid's quick filter; field searches and
  // value filters go through the external filter.
  const quickFilterText =
    searchScope === 'global' ? appendSearchTerm(globalSearch, liveSearch) : globalSearch
  const tableFilterModel = useMemo<TableFilterModel>(
    () => ({
      filters,
      liveSearch: searchScope === 'global' ? '' : liveSearch,
      searchScope,
      textFilters,
    }),
    [filters, liveSearch, searchScope, textFilters],
  )
  const filterModelRef = useRef(tableFilterModel)

  const activeFilterChips = useMemo(() => buildFilterChips(filters), [filters])
  const hasActiveFilters =
    activeFilterChips.length > 0 || globalSearch !== '' || textFilters.length > 0
  const hasClearableSearch = hasActiveFilters || searchInput !== ''
  const searchScopeLabel = t(
    textFilterConfigs.find((config) => config.key === searchScope)?.labelKey ?? 'filters.global',
  )

  const clearFilters = () => {
    setSearchInput('')
    setGlobalSearch('')
    setSearchScope('global')
    setActiveFilterKey(null)
    setTextFilters([])
    setFilters(emptyFilters)
  }

  const commitSearch = () => {
    const value = searchInput.trim()

    if (!value) {
      return
    }

    if (searchScope === 'global') {
      setGlobalSearch((current) => appendSearchTerm(current, value))
    } else {
      setTextFilters((current) => appendTextFilter(current, searchScope, value))
      setSearchScope('global')
    }

    setSearchInput('')
    setActiveFilterKey(null)
  }

  const selectSearchScope = (key: SearchScopeKey) => {
    setSearchScope(key)
    setActiveFilterKey(null)
    setFilterMenuOpen(false)
  }

  const isExternalFilterPresent = useCallback<IsExternalFilterPresent<DownloadRow>>(
    () => tableFilterModelHasFilters(filterModelRef.current),
    [],
  )

  const doesExternalFilterPass = useCallback<DoesExternalFilterPass<DownloadRow>>(
    (node) => (node.data ? rowMatchesTableFilterModel(node.data, filterModelRef.current) : false),
    [],
  )

  const exportCsv = () => {
    gridApiRef.current?.exportDataAsCsv({
      columnKeys: csvColumns.map((column) => column.field),
      fileName: 'downloads.csv',
      processCellCallback: ({ column, value }) =>
        column.getColId() === 'releaseDate'
          ? formatDate(String(value ?? ''), 'en-US')
          : String(value ?? ''),
      processHeaderCallback: ({ column }) =>
        csvColumns.find((csvColumn) => csvColumn.field === column.getColId())?.header ?? '',
    })
  }

  useEffect(() => {
    filterModelRef.current = tableFilterModel
    gridApiRef.current?.onFilterChanged()
  }, [tableFilterModel])

  useEffect(() => {
    gridApiRef.current?.paginationGoToFirstPage()
  }, [tableFilterModel, quickFilterText])

  const closeFilterMenu = useCallback(() => setFilterMenuOpen(false), [])
  const closeColumnMenu = useCallback(() => setColumnMenuOpen(false), [])

  useOutsidePointerDown(searchControlRef, filterMenuOpen, closeFilterMenu)

  return (
    <main className="downloads-page">
      <DownloadsToolbar
        activeFilterChips={activeFilterChips}
        activeFilterKey={activeFilterKey}
        columnMenuOpen={columnMenuOpen}
        columnOptions={columnOptions}
        filterMenuOpen={filterMenuOpen}
        filterOptions={filterOptions}
        filters={filters}
        globalSearch={globalSearch}
        hasClearableSearch={hasClearableSearch}
        onClearAll={clearFilters}
        onClearFilterKey={(key) => setFilters((current) => ({ ...current, [key]: [] }))}
        onClearGlobalSearch={() => setGlobalSearch('')}
        onClearTextFilter={(key) =>
          setTextFilters((current) => current.filter((filter) => filter.key !== key))
        }
        onColumnMenuClose={closeColumnMenu}
        onColumnMenuToggle={() => setColumnMenuOpen((open) => !open)}
        onColumnVisibilityChange={(field: ColumnField, visible: boolean) =>
          setVisibleColumns((current) => ({ ...current, [field]: visible }))
        }
        onCommitSearch={commitSearch}
        onExport={exportCsv}
        onFilterChange={(nextFilters) => {
          setFilters(nextFilters)
          setSearchScope('global')
        }}
        onFilterMenuToggle={() => setFilterMenuOpen((open) => !open)}
        onSearchInputChange={setSearchInput}
        onSearchScopeSelect={selectSearchScope}
        onSetActiveFilterKey={setActiveFilterKey}
        searchControlRef={searchControlRef}
        searchInput={searchInput}
        searchScope={searchScope}
        searchScopeLabel={searchScopeLabel}
        textFilters={textFilters}
        visibleColumns={visibleColumns}
      />

      <DownloadsGrid
        columnDefs={columnDefs}
        doesExternalFilterPass={doesExternalFilterPass}
        isExternalFilterPresent={isExternalFilterPresent}
        lastUpdatedAt={lastUpdatedAt}
        onGridReady={(event: GridReadyEvent<DownloadRow>) => {
          gridApiRef.current = event.api
          event.api.onFilterChanged()
        }}
        quickFilterText={quickFilterText}
        rows={rows}
      />

      {activeDialog?.panel === 'details' ? (
        <DetailsDialog onClose={() => setActiveDialog(null)} row={activeDialog.row} />
      ) : null}
      {activeDialog?.panel === 'checksums' ? (
        <ChecksumsDialog onClose={() => setActiveDialog(null)} row={activeDialog.row} />
      ) : null}
      {activeDialog?.panel === 'zipContent' ? (
        <ZipContentDialog onClose={() => setActiveDialog(null)} row={activeDialog.row} />
      ) : null}
    </main>
  )
}
