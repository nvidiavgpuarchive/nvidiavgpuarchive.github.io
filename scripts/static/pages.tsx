// The static pages, as React components rendered to HTML at build time.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { formatBytes, formatDate } from '../../src/format'
import {
  absoluteUrl,
  catalogHref,
  detailHref,
  isIndexedDetail,
  topicHref,
  type StaticContext,
  type StaticRow,
  type Topic,
} from './context'
import { translateWith } from './translate'

const STYLE = `
body { color: #1a1a1a; font: 14px/1.5 Arial, Helvetica, sans-serif; margin: 0; }
header, main, footer { margin: 0 auto; max-width: 1180px; padding: 24px; }
header { border-bottom: 1px solid #ddd; }
footer { border-top: 1px solid #ddd; color: #555; }
a { color: #167000; }
table { border-collapse: collapse; width: 100%; }
th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: start; vertical-align: top; }
th { background: #f4f4f4; font-weight: 700; }
nav a { display: inline-block; margin: 0 4px 8px 0; padding: 4px 8px; }
nav [aria-current='page'] { color: #111; font-weight: 700; text-decoration: none; }
pre { background: #f7f7f7; overflow: auto; padding: 12px; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; }
.language-footer { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; line-height: 1.2; }
.language-footer__links { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.language-footer a, .language-footer [aria-current='true'] { display: inline-flex; align-items: center; min-height: 32px; padding: 0 8px; }
.language-footer [aria-current='true'] { color: #111; font-weight: 700; }
`

// The columns of the static tables.
const TABLE_COLUMNS: Array<{ key: keyof StaticRow; labelKey: string }> = [
  { key: 'category', labelKey: 'table.columns.category' },
  { key: 'name', labelKey: 'table.columns.name' },
  { key: 'description', labelKey: 'table.columns.description' },
  { key: 'productFamily', labelKey: 'table.columns.productFamily' },
  { key: 'productVersion', labelKey: 'table.columns.productVersion' },
  { key: 'platform', labelKey: 'table.columns.platform' },
  { key: 'platformVersion', labelKey: 'table.columns.platformVersion' },
  { key: 'releaseDate', labelKey: 'table.columns.releaseDate' },
  { key: 'linkType', labelKey: 'details.linkType' },
  { key: 'downloadType', labelKey: 'details.downloadType' },
]

export const renderPage = (page: ReactNode) => `<!doctype html>\n${renderToStaticMarkup(page)}\n`

// A path of the same page in each language.
type PathForContext = (ctx: StaticContext) => string

type DocumentProps = {
  ctx: StaticContext
  contexts?: StaticContext[]
  pathFor?: PathForContext
  title: string
  description: string
  canonicalHref: string
  head?: ReactNode
  jsonLd?: unknown
  // Kept out of search results (still followed for links).
  noindex?: boolean
  children: ReactNode
}

function Document({
  ctx,
  contexts = [],
  pathFor,
  title,
  description,
  canonicalHref,
  head,
  jsonLd,
  noindex = false,
  children,
}: DocumentProps) {
  const canonicalUrl = absoluteUrl(canonicalHref)

  return (
    <html dir={ctx.dir} lang={ctx.locale}>
      <head>
        <meta charSet="UTF-8" />
        <meta content="width=device-width, initial-scale=1.0" name="viewport" />
        <title>{title}</title>
        <meta content={description} name="description" />
        {noindex ? <meta content="noindex, follow" name="robots" /> : null}
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        <meta content={title} property="og:title" />
        <meta content={description} property="og:description" />
        <meta content="website" property="og:type" />
        <meta content={canonicalUrl} property="og:url" />
        <meta content="summary" name="twitter:card" />
        <meta content={title} name="twitter:title" />
        <meta content={description} name="twitter:description" />
        <link href={canonicalUrl} rel="canonical" />
        <link href="/catalog/" rel="contents" />
        {head}
        {pathFor && !noindex
          ? [
              ...contexts.map((alternate) => (
                <link
                  href={absoluteUrl(pathFor(alternate))}
                  hrefLang={alternate.locale}
                  key={alternate.locale}
                  rel="alternate"
                />
              )),
              <link
                href={absoluteUrl(pathFor(contexts[0]))}
                hrefLang="x-default"
                key="x-default"
                rel="alternate"
              />,
            ]
          : null}
        {jsonLd ? (
          <script
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll('<', '\\u003c') }}
            type="application/ld+json"
          />
        ) : null}
        <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      </head>
      <body>
        {children}
        {pathFor ? <LanguageFooter contexts={contexts} ctx={ctx} pathFor={pathFor} /> : null}
      </body>
    </html>
  )
}

function LanguageFooter({
  ctx,
  contexts,
  pathFor,
}: {
  ctx: StaticContext
  contexts: StaticContext[]
  pathFor: PathForContext
}) {
  const label = ctx.t('static.footer.languageVariants')

  return (
    <footer aria-label={label} className="language-footer">
      <span>{label}</span>
      <nav className="language-footer__links">
        {contexts.map((alternate) =>
          alternate.locale === ctx.locale ? (
            <span aria-current="true" key={alternate.locale}>
              {ctx.t(`localeNames.${alternate.locale}`)}
            </span>
          ) : (
            <a href={pathFor(alternate)} key={alternate.locale}>
              {ctx.t(`localeNames.${alternate.locale}`)}
            </a>
          ),
        )}
      </nav>
    </footer>
  )
}

function SnapshotNotice({
  ctx,
  scope,
  generatedAt,
}: {
  ctx: StaticContext
  scope: string
  generatedAt: string
}) {
  return (
    <p>
      {translateWith(
        ctx,
        'static.snapshotNotice',
        {
          date: new Date(generatedAt).toLocaleDateString(ctx.locale, {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
          scope,
        },
        { dynamicSearchLink: <a href="/">{ctx.t('static.actions.dynamicSearchApp')}</a> },
      )}
    </p>
  )
}

function Pagination({
  ctx,
  page,
  pageCount,
  hrefFor,
}: {
  ctx: StaticContext
  page: number
  pageCount: number
  hrefFor: (page: number) => string
}) {
  return (
    <nav aria-label={ctx.t('static.pagination.label')}>
      {page > 1 ? (
        <a href={hrefFor(page - 1)} rel="prev">
          {ctx.t('static.pagination.previous')}
        </a>
      ) : null}
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
        <a aria-current={number === page ? 'page' : undefined} href={hrefFor(number)} key={number}>
          {number}
        </a>
      ))}
      {page < pageCount ? (
        <a href={hrefFor(page + 1)} rel="next">
          {ctx.t('static.pagination.next')}
        </a>
      ) : null}
    </nav>
  )
}

function PrevNextLinks({
  page,
  pageCount,
  hrefFor,
}: {
  page: number
  pageCount: number
  hrefFor: (page: number) => string
}) {
  return (
    <>
      {page > 1 ? <link href={hrefFor(page - 1)} rel="prev" /> : null}
      {page < pageCount ? <link href={hrefFor(page + 1)} rel="next" /> : null}
    </>
  )
}

function RowsTable({ ctx, rows }: { ctx: StaticContext; rows: StaticRow[] }) {
  return (
    <table>
      <thead>
        <tr>
          {TABLE_COLUMNS.map((column) => (
            <th key={column.key} scope="col">
              {ctx.t(column.labelKey)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.slug}>
            {TABLE_COLUMNS.map((column) =>
              column.key === 'description' ? (
                <td key={column.key}>
                  <a href={detailHref(ctx, row)}>{row.description || titleOf(row)}</a>
                </td>
              ) : (
                <td key={column.key}>
                  {column.key === 'releaseDate'
                    ? formatDate(row.releaseDate, ctx.locale)
                    : String(row[column.key] ?? '')}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export const titleOf = (row: StaticRow) => row.description || row.name || row.filename || row.id

// Catalogue
// ---------

const TOPIC_HEADINGS: Array<[Topic['kind'], string]> = [
  ['category', 'static.catalogue.categories'],
  ['product-family', 'static.catalogue.productFamilies'],
  ['platform', 'table.columns.platform'],
]

export function CatalogPage(props: {
  ctx: StaticContext
  contexts: StaticContext[]
  total: number
  rows: StaticRow[]
  page: number
  pageCount: number
  topics: Topic[]
  generatedAt: string
}) {
  const { ctx, contexts, total, rows, page, pageCount, topics, generatedAt } = props
  const title = ctx.t('static.catalogue.title')
  const hrefFor = (number: number) => catalogHref(ctx, number)

  return (
    <Document
      canonicalHref={hrefFor(page)}
      contexts={contexts}
      ctx={ctx}
      description={ctx.t('static.meta.catalogueDescription', { page, pageCount })}
      head={<PrevNextLinks hrefFor={hrefFor} page={page} pageCount={pageCount} />}
      pathFor={(alternate) => catalogHref(alternate, page)}
      title={page === 1 ? title : `${title} - ${page}`}
    >
      <header>
        <h1>{title}</h1>
        <p>{ctx.t('static.catalogue.downloadsIndexed', { count: total })}</p>
        <SnapshotNotice
          ctx={ctx}
          generatedAt={generatedAt}
          scope={ctx.t('static.scopes.catalogue')}
        />
      </header>
      <main>
        {page === 1
          ? TOPIC_HEADINGS.map(([kind, heading]) => (
              <section key={kind}>
                <h2>{ctx.t(heading)}</h2>
                <ul>
                  {topics
                    .filter((topic) => topic.kind === kind)
                    .sort((a, b) => a.label.localeCompare(b.label))
                    .map((topic) => (
                      <li key={topic.slug}>
                        <a href={topicHref(ctx, topic)}>{topic.label}</a> ({topic.rows.length})
                      </li>
                    ))}
                </ul>
              </section>
            ))
          : null}
        <Pagination ctx={ctx} hrefFor={hrefFor} page={page} pageCount={pageCount} />
        <RowsTable ctx={ctx} rows={rows} />
        <Pagination ctx={ctx} hrefFor={hrefFor} page={page} pageCount={pageCount} />
      </main>
    </Document>
  )
}

// Topic pages: one category, product family or platform
// ------------------------------------------------------

const topicTitle = (ctx: StaticContext, topic: Topic) =>
  ctx.t(
    {
      category: 'static.topics.categoryTitle',
      'product-family': 'static.topics.productFamilyTitle',
      platform: 'static.topics.platformTitle',
    }[topic.kind],
    { value: topic.label },
  )

export function TopicPage(props: {
  ctx: StaticContext
  contexts: StaticContext[]
  topic: Topic
  rows: StaticRow[]
  page: number
  pageCount: number
  generatedAt: string
}) {
  const { ctx, contexts, topic, rows, page, pageCount, generatedAt } = props
  const title = topicTitle(ctx, topic)
  const description = ctx.t(
    topic.kind === 'category'
      ? 'static.meta.topicDescriptionCategory'
      : 'static.meta.topicDescription',
    { count: topic.rows.length, value: topic.label },
  )
  const hrefFor = (number: number) => topicHref(ctx, topic, number)

  return (
    <Document
      canonicalHref={hrefFor(page)}
      contexts={contexts}
      ctx={ctx}
      description={description}
      head={<PrevNextLinks hrefFor={hrefFor} page={page} pageCount={pageCount} />}
      pathFor={(alternate) => topicHref(alternate, topic, page)}
      title={page === 1 ? title : `${title} - ${page}`}
    >
      <header>
        <p>
          <a href={catalogHref(ctx)}>{ctx.t('static.actions.returnToCatalogue')}</a>
        </p>
        <h1>{title}</h1>
        <p>{description}</p>
        <SnapshotNotice
          ctx={ctx}
          generatedAt={generatedAt}
          scope={ctx.t('static.scopes.topicCataloguePage', { value: topic.label })}
        />
      </header>
      <main>
        <Pagination ctx={ctx} hrefFor={hrefFor} page={page} pageCount={pageCount} />
        <RowsTable ctx={ctx} rows={rows} />
        <Pagination ctx={ctx} hrefFor={hrefFor} page={page} pageCount={pageCount} />
      </main>
    </Document>
  )
}

// Download detail pages
// ---------------------

const summaryOf = (row: StaticRow) =>
  [
    row.description,
    row.productFamily,
    row.productVersion,
    row.platform,
    row.platformVersion,
    row.releaseDate,
  ]
    .filter(Boolean)
    .join(' - ')

export function DetailPage({
  ctx,
  contexts,
  row,
  generatedAt,
}: {
  ctx: StaticContext
  contexts: StaticContext[]
  row: StaticRow
  generatedAt: string
}) {
  const details: Array<[string, string]> = [
    [ctx.t('details.fileName'), row.filename],
    [ctx.t('details.fileSize'), formatBytes(row.size, ctx.locale)],
    [ctx.t('details.category'), row.category],
    [ctx.t('details.name'), row.name],
    [ctx.t('details.description'), row.description],
    [ctx.t('details.productFamily'), row.productFamily],
    [ctx.t('details.productVersion'), row.productVersion],
    [ctx.t('details.platformName'), row.platform],
    [ctx.t('details.platformVersion'), row.platformVersion],
    [ctx.t('details.releaseDate'), formatDate(row.releaseDate, ctx.locale)],
    [ctx.t('details.linkType'), row.linkType],
    [ctx.t('details.downloadType'), row.downloadType],
    [ctx.t('details.downloadId'), row.downloadId],
    [ctx.t('details.archiveIdentifier'), row.id],
  ]
  const href = detailHref(ctx, row)

  return (
    <Document
      canonicalHref={href}
      contexts={contexts}
      ctx={ctx}
      description={summaryOf(row)}
      jsonLd={{
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        applicationCategory: row.category || undefined,
        datePublished: row.releaseDate || undefined,
        description: summaryOf(row),
        downloadUrl: row.fileUrl,
        fileSize: row.size ? formatBytes(row.size) : undefined,
        identifier: row.downloadId || row.id,
        name: row.title,
        operatingSystem: [row.platform, row.platformVersion].filter(Boolean).join(' ') || undefined,
        sameAs: row.archiveUrl,
        softwareVersion: row.productVersion || undefined,
        url: absoluteUrl(href),
      }}
      noindex={!isIndexedDetail(ctx)}
      pathFor={(alternate) => detailHref(alternate, row)}
      title={`${row.title} | ${ctx.t('static.meta.titleSuffix')}`}
    >
      <header>
        <p>
          <a href={catalogHref(ctx)}>{ctx.t('static.actions.returnToCatalogue')}</a>
        </p>
        <h1>{row.title}</h1>
        <SnapshotNotice
          ctx={ctx}
          generatedAt={generatedAt}
          scope={ctx.t('static.detail.snapshotScope')}
        />
      </header>
      <main>
        <section>
          <h2>{ctx.t('actions.details')}</h2>
          <table>
            <tbody>
              {details
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{value}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
        <section>
          <h2>{ctx.t('details.downloads')}</h2>
          <p className="actions">
            <a href={row.fileUrl} rel="noreferrer" target="_blank">
              {ctx.t('static.actions.downloadFile')}
            </a>
            <a href={row.torrentUrl} rel="noreferrer" target="_blank">
              {ctx.t('static.actions.downloadTorrent')}
            </a>
            <a href={row.archiveUrl} rel="noreferrer" target="_blank">
              {ctx.t('actions.internetArchive')}
            </a>
          </p>
        </section>
        {row.checksums.length > 0 ? (
          <section>
            <h2>{ctx.t('actions.checksums')}</h2>
            <table>
              <tbody>
                {row.checksums.map((checksum) => (
                  <tr key={checksum.format}>
                    <th scope="row">{checksum.format}</th>
                    <td>
                      <code>{checksum.value}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
        {row.zipContent.length > 0 ? (
          <section>
            <h2>{ctx.t('actions.zipContent')}</h2>
            <pre>
              <code>{row.zipContent.join('\n')}</code>
            </pre>
          </section>
        ) : null}
      </main>
    </Document>
  )
}

// 404
// ---

export function NotFoundPage({ ctx }: { ctx: StaticContext }) {
  const title = ctx.t('static.detail.notFoundTitle')

  return (
    <Document
      canonicalHref="/404.html"
      ctx={ctx}
      description={ctx.t('static.meta.notFoundDescription')}
      title={`${title} | ${ctx.t('static.meta.titleSuffix')}`}
    >
      <header>
        <h1>{title}</h1>
        <p>{ctx.t('static.detail.notFoundDescription')}</p>
      </header>
      <main>
        <p>
          {translateWith(
            ctx,
            'static.detail.notFoundHelp',
            {},
            {
              catalogueLink: (
                <a href={catalogHref(ctx)}>{ctx.t('static.footer.browseCatalogue')}</a>
              ),
              dynamicSearchLink: <a href="/">{ctx.t('static.actions.dynamicSearchApp')}</a>,
            },
          )}
        </p>
      </main>
    </Document>
  )
}

// The app's home page (/) is a JavaScript app; this part of it is in the HTML
// itself, so search engines and visitors without JavaScript see what the
// site is and where to go.
export function HomeIntro({
  ctx,
  rows,
  topics,
}: {
  ctx: StaticContext
  rows: StaticRow[]
  topics: Topic[]
}) {
  const categories = topics
    .filter((topic) => topic.kind === 'category')
    .sort((a, b) => b.rows.length - a.rows.length)
  const oldest = rows.reduce(
    (year, row) => (row.releaseDate && row.releaseDate < year ? row.releaseDate : year),
    '9999',
  )

  return (
    <header className="site-intro">
      <h1>NVIDIA GPU Driver Archive</h1>
      <p>
        {rows.length.toLocaleString('en')} NVIDIA vGPU, data center and cloud gaming driver packages
        and tools released since {oldest.slice(0, 4)}, preserved on the Internet Archive with their
        checksums. Search them below, or <a href={catalogHref(ctx)}>browse the catalogue</a>:{' '}
        {categories.map((topic, index) => (
          <span key={topic.slug}>
            {index > 0 ? ' · ' : null}
            <a href={topicHref(ctx, topic)}>{topic.label}</a> ({topic.rows.length})
          </span>
        ))}
        .
      </p>
      <details>
        <summary>Newest releases</summary>
        <ul>
          {rows.slice(0, 10).map((row) => (
            <li key={row.slug}>
              <a href={detailHref(ctx, row)}>{row.title}</a> (
              {formatDate(row.releaseDate, ctx.locale)})
            </li>
          ))}
        </ul>
      </details>
    </header>
  )
}
