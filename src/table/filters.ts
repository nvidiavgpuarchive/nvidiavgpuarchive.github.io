// The table's filters. The search box itself is AG Grid's quick filter (see
// downloads-table.tsx); this file is the rest: value filters (chips) for
// category, product family and link type, and searches within one field.
import type { DownloadRow } from '../data/types'
import { labelKeyOf } from './columns'

export type FilterKey = 'category' | 'productFamilies' | 'linkType'
export type TextFilterKey =
  'description' | 'name' | 'platform' | 'platformVersion' | 'productVersion' | 'releaseDate'
export type SearchScopeKey = 'global' | TextFilterKey
export type TextFilter = {
  key: TextFilterKey
  value: string
}
export type FilterChip = {
  key: FilterKey
  selectedCount: number
  selectedValue: string
}

export type MultiFiltersState = Record<FilterKey, string[]>

// Everything AG Grid's external filter checks.
export type TableFilterModel = {
  filters: MultiFiltersState
  textFilters: TextFilter[]
  // What is being typed while searching within one field.
  liveSearch: string
  searchScope: SearchScopeKey
}

export const filterConfigs: Array<{
  key: FilterKey
  labelKey: string
  getValues: (row: DownloadRow) => string[]
}> = [
  { key: 'category', labelKey: labelKeyOf('category'), getValues: (row) => [row.category] },
  {
    key: 'productFamilies',
    labelKey: labelKeyOf('productFamily'),
    getValues: (row) => row.productFamilies,
  },
  { key: 'linkType', labelKey: labelKeyOf('linkType'), getValues: (row) => [row.linkType] },
]

const textFilterKeys: TextFilterKey[] = [
  'description',
  'name',
  'platform',
  'platformVersion',
  'productVersion',
  'releaseDate',
]

export const textFilterConfigs = textFilterKeys.map((key) => ({
  key,
  labelKey: labelKeyOf(key),
  getValue: (row: DownloadRow) => row[key],
}))

export const emptyFilters: MultiFiltersState = {
  category: [],
  productFamilies: [],
  linkType: [],
}

export const buildFilterOptions = (rows: DownloadRow[]) =>
  Object.fromEntries(
    filterConfigs.map((config) => {
      const values = new Set(rows.flatMap(config.getValues).filter(Boolean))

      return [config.key, [...values].sort((a, b) => a.localeCompare(b))]
    }),
  ) as Record<FilterKey, string[]>

export const buildFilterChips = (filters: MultiFiltersState): FilterChip[] =>
  filterConfigs.flatMap((config) => {
    const selected = filters[config.key]

    return selected.length === 0
      ? []
      : [
          {
            key: config.key,
            selectedCount: selected.length,
            selectedValue: selected.length === 1 ? selected[0] : '',
          },
        ]
  })

// Searches are comma-separated terms that must all match ("comma means AND").
export const splitSearchTerms = (search: string) =>
  search
    .toLowerCase()
    .split(',')
    .map((term) => term.trim())
    .filter(Boolean)

// The same split for AG Grid's quick filter, which upper-cases the text (and
// each row's text) itself.
export const splitQuickFilter = (search: string) =>
  search
    .split(',')
    .map((term) => term.trim())
    .filter(Boolean)

export const appendSearchTerm = (current: string, next: string) =>
  current && next ? `${current},${next}` : current || next

export const valueMatchesSearch = (value: string, search: string) => {
  const normalizedValue = value.toLowerCase()

  return splitSearchTerms(search).every((term) => normalizedValue.includes(term))
}

const rowMatchesFilters = (row: DownloadRow, filters: MultiFiltersState) =>
  filterConfigs.every((config) => {
    const selected = filters[config.key]
    const rowValues = config.getValues(row)

    return selected.length === 0 || selected.some((value) => rowValues.includes(value))
  })

const textFilterValue = (row: DownloadRow, key: TextFilterKey) =>
  textFilterConfigs.find((config) => config.key === key)?.getValue(row) ?? ''

export const tableFilterModelHasFilters = ({
  filters,
  liveSearch,
  textFilters,
}: TableFilterModel) =>
  liveSearch !== '' ||
  textFilters.length > 0 ||
  Object.values(filters).some((values) => values.length > 0)

export const rowMatchesTableFilterModel = (
  row: DownloadRow,
  { filters, liveSearch, searchScope, textFilters }: TableFilterModel,
) =>
  rowMatchesFilters(row, filters) &&
  textFilters.every((filter) =>
    valueMatchesSearch(textFilterValue(row, filter.key), filter.value),
  ) &&
  (!liveSearch ||
    searchScope === 'global' ||
    valueMatchesSearch(textFilterValue(row, searchScope), liveSearch))

export const appendTextFilter = (filters: TextFilter[], key: TextFilterKey, value: string) =>
  filters.some((filter) => filter.key === key)
    ? filters.map((filter) =>
        filter.key === key ? { ...filter, value: appendSearchTerm(filter.value, value) } : filter,
      )
    : [...filters, { key, value }]

export const toggleFilterValue = (
  filters: MultiFiltersState,
  key: FilterKey,
  value: string,
): MultiFiltersState => ({
  ...filters,
  [key]: filters[key].includes(value)
    ? filters[key].filter((item) => item !== value)
    : [...filters[key], value],
})
