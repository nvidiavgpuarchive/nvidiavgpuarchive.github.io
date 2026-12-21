/**
 * Writes the static pages into dist/ after the Vite build: a catalogue, one
 * page per category, product family and platform, and one page per download,
 * in every language, plus the sitemaps, robots.txt and the home page's own
 * content. They are plain HTML (React components rendered at build time, see
 * static/pages.tsx), for search engines and visitors without JavaScript.
 *
 * Optional: GOOGLE_SITE_VERIFICATION / BING_SITE_VERIFICATION put the search
 * consoles' verification tags on the home page.
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { renderToStaticMarkup } from 'react-dom/server'
import { SitemapIndexStream, SitemapStream, streamToPromise } from 'sitemap'
import { toDownloadRow } from '../src/data/normalize'
import type { DataFile, DownloadRow } from '../src/data/types'
import { locales } from '../src/i18n/resources'
import {
  absoluteUrl,
  catalogHref,
  createContext,
  detailHref,
  isIndexedDetail,
  siteUrl,
  slugPart,
  topicHref,
  type StaticContext,
  type StaticRow,
  type Topic,
} from './static/context'
import {
  CatalogPage,
  DetailPage,
  HomeIntro,
  NotFoundPage,
  TopicPage,
  renderPage,
} from './static/pages'

const distDir = path.resolve('dist')
const dataFile = path.resolve('src/generated/downloads.json')
const PAGE_SIZE = Number(process.env.STATIC_CATALOG_PAGE_SIZE ?? 50)

type SitemapUrl = { url: string; lastmod?: string }

const escapeHtml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const log = (message: string) => console.log(`[static] ${new Date().toISOString()} ${message}`)

async function writePage(href: string, html: string) {
  const directory = path.join(distDir, href)

  await mkdir(directory, { recursive: true })
  await writeFile(path.join(directory, 'index.html'), html)
}

// Runs `task` for every item, a few at a time.
async function forEachLimited<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      await task(items[next++])
    }
  }

  await Promise.all(Array.from({ length: limit }, worker))
}

const pagesOf = <T,>(items: T[]) =>
  Array.from({ length: Math.max(1, Math.ceil(items.length / PAGE_SIZE)) }, (_, index) => ({
    number: index + 1,
    items: items.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
  }))

// The newest release date among `rows`, for the sitemap.
const newestDate = (rows: StaticRow[]) =>
  rows.reduce((newest, row) => (row.releaseDate > newest ? row.releaseDate : newest), '') ||
  undefined

const shortHash = (value: string) => createHash('sha1').update(value).digest('hex').slice(0, 6)

const countBy = <T,>(items: T[], key: (item: T) => string) => {
  const counts = new Map<string, number>()

  for (const item of items) {
    counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  }

  return counts
}

// URL segment from the file name, e.g. nvidia-grid-rhel-9-8-620-70-04-620-73-04-621-40;
// a file name archived more than once gets a short hash of its download ID.
function withSlugs(rows: DownloadRow[]) {
  const base = (row: DownloadRow) =>
    slugPart(row.filename.replace(/\.(zip|tar\.xz|tar\.gz|tgz|run|exe|7z|iso|ova|bin)$/i, '')) ||
    slugPart(row.description) ||
    'download'
  const counts = countBy(rows, base)

  return rows.map((row) => ({
    row,
    slug:
      counts.get(base(row))! > 1
        ? `${base(row)}-${shortHash(row.downloadId || row.id)}`
        : base(row),
  }))
}

// NVIDIA's descriptions repeat (one covers 228 downloads), so titles that are
// still shared get one more distinguishing part at a time: the version, the
// platform, the file name, the release date.
function withTitles(rows: Array<DownloadRow & { slug: string }>): StaticRow[] {
  const platform = (row: DownloadRow) =>
    [row.platform, row.platformVersion === 'All Supported' ? '' : row.platformVersion]
      .filter(Boolean)
      .join(' ')
  const steps: Array<(title: string, row: DownloadRow) => string> = [
    (title, row) =>
      row.productVersion && !title.includes(row.productVersion)
        ? `${title} (${[row.productFamilies[0], row.productVersion].filter(Boolean).join(' ')})`
        : title,
    (title, row) =>
      platform(row) && !title.includes(row.platform) ? `${title}, ${platform(row)}` : title,
    (title, row) => `${title} (${row.filename})`,
    (title, row) => `${title}, ${row.releaseDate}`,
  ]
  let titles = rows.map((row) => row.description || row.filename)

  for (const step of steps) {
    const counts = countBy(titles, (title) => title)

    titles = titles.map((title, index) =>
      counts.get(title)! > 1 ? step(title, rows[index]) : title,
    )
  }

  return rows.map((row, index) => ({ ...row, title: titles[index] }))
}

async function loadData() {
  const data = JSON.parse(await readFile(dataFile, 'utf8')) as DataFile
  const rows = withTitles(
    withSlugs(data.records.map(toDownloadRow)).map(({ row, slug }) => ({ ...row, slug })),
  )

  // The pages say when the index was last updated, so they only change when the data does.
  return { rows, updatedAt: new Date(data.indexUpdatedAt ?? Date.now()).toISOString() }
}

function buildTopics(rows: StaticRow[]): Topic[] {
  const groupings: Array<[Topic['kind'], (row: StaticRow) => string[]]> = [
    ['category', (row) => [row.category]],
    [
      'product-family',
      (row) => (row.productFamilies.length > 0 ? row.productFamilies : [row.productFamily]),
    ],
    ['platform', (row) => [row.platform]],
  ]

  return groupings.flatMap(([kind, valuesOf]) => {
    const groups = new Map<string, StaticRow[]>()

    for (const row of rows) {
      for (const value of valuesOf(row)
        .map((item) => item.trim())
        .filter(Boolean)) {
        groups.set(value, [...(groups.get(value) ?? []), row])
      }
    }

    return [...groups].map(([label, groupRows]) => ({
      kind,
      label,
      slug: slugPart(label),
      rows: groupRows,
    }))
  })
}

async function writeLanguage(
  ctx: StaticContext,
  contexts: StaticContext[],
  rows: StaticRow[],
  topics: Topic[],
  updatedAt: string,
) {
  const urls: SitemapUrl[] = ctx.prefix === '' ? [{ url: '/', lastmod: newestDate(rows) }] : []
  const catalogPages = pagesOf(rows)

  for (const page of catalogPages) {
    const href = catalogHref(ctx, page.number)

    await writePage(
      href,
      renderPage(
        <CatalogPage
          contexts={contexts}
          ctx={ctx}
          generatedAt={updatedAt}
          page={page.number}
          pageCount={catalogPages.length}
          rows={page.items}
          topics={topics}
          total={rows.length}
        />,
      ),
    )
    urls.push({ url: href, lastmod: newestDate(page.items) })
  }

  for (const topic of topics) {
    const topicPages = pagesOf(topic.rows)

    for (const page of topicPages) {
      const href = topicHref(ctx, topic, page.number)

      await writePage(
        href,
        renderPage(
          <TopicPage
            contexts={contexts}
            ctx={ctx}
            generatedAt={updatedAt}
            page={page.number}
            pageCount={topicPages.length}
            rows={page.items}
            topic={topic}
          />,
        ),
      )
      urls.push({ url: href, lastmod: newestDate(page.items) })
    }
  }

  await forEachLimited(rows, 16, async (row) => {
    await writePage(
      detailHref(ctx, row),
      renderPage(<DetailPage contexts={contexts} ctx={ctx} generatedAt={updatedAt} row={row} />),
    )
  })

  if (isIndexedDetail(ctx)) {
    urls.push(
      ...rows.map((row) => ({ url: detailHref(ctx, row), lastmod: row.releaseDate || undefined })),
    )
  }

  log(`[${ctx.locale}] ${catalogPages.length} catalogue pages, ${urls.length} pages in the sitemap`)

  return urls
}

async function writeSitemaps(sitemaps: Array<[StaticContext, SitemapUrl[]]>, updatedAt: string) {
  const index = []

  for (const [ctx, urls] of sitemaps) {
    const filename = `sitemap-${ctx.locale}.xml`
    const xml = await streamToPromise(
      Readable.from(urls).pipe(new SitemapStream({ hostname: siteUrl })),
    )

    await writeFile(path.join(distDir, filename), xml)
    index.push({ url: absoluteUrl(`/${filename}`), lastmod: updatedAt })
  }

  const xml = await streamToPromise(Readable.from(index).pipe(new SitemapIndexStream()))

  await writeFile(path.join(distDir, 'sitemap.xml'), xml)
}

// Detail pages used to be at /downloads/<Internet Archive identifier>/; those
// URLs now send visitors (and search engines) to the new ones.
async function writeOldUrlRedirects(ctx: StaticContext, rows: StaticRow[]) {
  await forEachLimited(rows, 16, async (row) => {
    const oldHref = `/downloads/${slugPart(row.id)}/`
    const newUrl = absoluteUrl(detailHref(ctx, row))

    if (oldHref !== detailHref(ctx, row)) {
      await writePage(
        oldHref,
        `<!doctype html>\n<html lang="en"><head><meta charset="UTF-8"><title>${escapeHtml(row.title)}</title>` +
          `<meta name="robots" content="noindex"><link rel="canonical" href="${newUrl}">` +
          `<meta http-equiv="refresh" content="0; url=${newUrl}"></head>` +
          `<body><a href="${newUrl}">${escapeHtml(row.title)}</a></body></html>\n`,
      )
    }
  })
}

// The home page: a real title, description and canonical URL, the search
// consoles' verification tags, and a short introduction with links into the
// catalogue, in the HTML itself.
async function completeHomePage(ctx: StaticContext, rows: StaticRow[], topics: Topic[]) {
  const indexPath = path.join(distDir, 'index.html')
  const html = await readFile(indexPath, 'utf8')
  const title = 'NVIDIA GPU Driver Archive: vGPU, data center and cloud gaming drivers'
  const description = `Search ${rows.length.toLocaleString('en')} archived NVIDIA vGPU, data center and cloud gaming driver packages and tools, with checksums and direct downloads from the Internet Archive.`
  const verification = [
    ['google-site-verification', process.env.GOOGLE_SITE_VERIFICATION],
    ['msvalidate.01', process.env.BING_SITE_VERIFICATION],
  ].filter(([, token]) => token)
  const head = renderToStaticMarkup(
    <>
      <meta content={description} name="description" />
      <link href={absoluteUrl('/')} rel="canonical" />
      <meta content={title} property="og:title" />
      <meta content={description} property="og:description" />
      <meta content="website" property="og:type" />
      <meta content={absoluteUrl('/')} property="og:url" />
      <link href="/catalog/" rel="contents" />
      {verification.map(([name, token]) => (
        <meta content={token} key={name} name={name} />
      ))}
    </>,
  )
  const intro = renderToStaticMarkup(<HomeIntro ctx={ctx} rows={rows} topics={topics} />)

  await writeFile(
    indexPath,
    html
      .replace(/<title>.*<\/title>/, `<title>${title}</title>`)
      .replace('</head>', `  ${head}\n  </head>`)
      .replace('<div id="root"></div>', `${intro}\n    <div id="root"></div>`),
  )
}

async function main() {
  await readFile(path.join(distDir, 'index.html')) // the Vite build has run

  const { rows, updatedAt } = await loadData()
  const topics = buildTopics(rows)
  const contexts = await Promise.all(locales.map(createContext))

  log(`${rows.length} downloads, ${topics.length} topics, ${contexts.length} languages`)

  const sitemaps: Array<[StaticContext, SitemapUrl[]]> = []

  for (const ctx of contexts) {
    sitemaps.push([ctx, await writeLanguage(ctx, contexts, rows, topics, updatedAt)])
  }

  await writeSitemaps(sitemaps, updatedAt)
  await writeOldUrlRedirects(contexts[0], rows)
  await writeFile(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
  )
  await writeFile(path.join(distDir, '404.html'), renderPage(<NotFoundPage ctx={contexts[0]} />))
  await completeHomePage(contexts[0], rows, topics)

  log(`Done: ${sitemaps.reduce((count, [, urls]) => count + urls.length, 0)} pages in the sitemaps`)
}

await main()
