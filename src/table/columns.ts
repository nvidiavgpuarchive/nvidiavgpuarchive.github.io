// The download list's columns, for the grid, the column menu, CSV export and
// the static pages.
import type { DownloadRow } from '../data/types'

export type ColumnField =
  | 'category'
  | 'name'
  | 'description'
  | 'productFamily'
  | 'productVersion'
  | 'platform'
  | 'platformVersion'
  | 'releaseDate'
  | 'linkType'
  | 'downloadType'

export type ColumnSpec = {
  field: ColumnField & keyof DownloadRow
  labelKey: string
  defaultVisible: boolean
  flex: number
  minWidth: number
}

export const columns: ColumnSpec[] = [
  {
    field: 'category',
    labelKey: 'table.columns.category',
    defaultVisible: true,
    flex: 2,
    minWidth: 96,
  },
  { field: 'name', labelKey: 'table.columns.name', defaultVisible: false, flex: 3, minWidth: 220 },
  {
    field: 'description',
    labelKey: 'table.columns.description',
    defaultVisible: true,
    flex: 5,
    minWidth: 360,
  },
  {
    field: 'productFamily',
    labelKey: 'table.columns.productFamily',
    defaultVisible: true,
    flex: 2,
    minWidth: 120,
  },
  {
    field: 'productVersion',
    labelKey: 'table.columns.productVersion',
    defaultVisible: true,
    flex: 2,
    minWidth: 120,
  },
  {
    field: 'platform',
    labelKey: 'table.columns.platform',
    defaultVisible: true,
    flex: 3,
    minWidth: 180,
  },
  {
    field: 'platformVersion',
    labelKey: 'table.columns.platformVersion',
    defaultVisible: true,
    flex: 2,
    minWidth: 150,
  },
  {
    field: 'releaseDate',
    labelKey: 'table.columns.releaseDate',
    defaultVisible: true,
    flex: 2,
    minWidth: 132,
  },
  {
    field: 'linkType',
    labelKey: 'details.linkType',
    defaultVisible: false,
    flex: 2,
    minWidth: 120,
  },
  {
    field: 'downloadType',
    labelKey: 'details.downloadType',
    defaultVisible: false,
    flex: 2,
    minWidth: 120,
  },
]

export const labelKeyOf = (field: ColumnField) =>
  columns.find((column) => column.field === field)?.labelKey ?? field

export const defaultVisibleColumns = Object.fromEntries(
  columns.map((column) => [column.field, column.defaultVisible]),
) as Record<ColumnField, boolean>

// CSV export: the columns in the order and with the names of NVIDIA's own
// licensing portal export.
export const csvColumns: Array<{ field: ColumnField; header: string }> = [
  { field: 'linkType', header: 'linkType' },
  { field: 'downloadType', header: 'downloadType' },
  { field: 'name', header: 'name' },
  { field: 'description', header: 'description' },
  { field: 'category', header: 'category' },
  { field: 'productFamily', header: 'productFamilies' },
  { field: 'productVersion', header: 'version' },
  { field: 'platform', header: 'platformName' },
  { field: 'platformVersion', header: 'platformVersion' },
  { field: 'releaseDate', header: 'releaseDate' },
]
