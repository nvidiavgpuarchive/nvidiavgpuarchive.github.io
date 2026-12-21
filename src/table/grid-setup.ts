// AG Grid setup: only the modules this table uses (AllCommunityModule would
// ship every feature), and the Quartz theme in the site's colours through the
// Theming API (no ag-grid.css / theme CSS files).
import {
  ClientSideRowModelModule,
  ColumnApiModule,
  CsvExportModule,
  ExternalFilterModule,
  LocaleModule,
  ModuleRegistry,
  PaginationModule,
  QuickFilterModule,
  TooltipModule,
  ValidationModule,
  themeQuartz,
} from 'ag-grid-community'

ModuleRegistry.registerModules([
  ClientSideRowModelModule,
  ColumnApiModule, // setColumnsVisible
  CsvExportModule,
  ExternalFilterModule, // the filter chips (category, product family, link type, fields)
  LocaleModule, // localeText
  PaginationModule,
  QuickFilterModule, // the search box
  TooltipModule,
  // In development, explains misconfigured options and missing modules.
  ...(import.meta.env.DEV ? [ValidationModule] : []),
])

export const gridTheme = themeQuartz.withParams({
  accentColor: 'var(--nv-green)',
  backgroundColor: '#fff',
  borderColor: 'var(--border)',
  cellHorizontalPadding: 6,
  fontFamily: 'var(--font-ui)',
  fontSize: 14,
  foregroundColor: 'var(--text)',
  headerBackgroundColor: '#fff',
  headerColumnBorder: false,
  headerFontWeight: 700,
  headerTextColor: 'var(--text)',
  oddRowBackgroundColor: '#fff',
  rowBorder: { color: 'var(--border)', style: 'solid', width: 1 },
  rowHoverColor: '#f4f4f4',
  selectedRowBackgroundColor: '#edf7dc',
  wrapperBorder: false,
  wrapperBorderRadius: 0,
})
