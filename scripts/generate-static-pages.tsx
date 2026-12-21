/**
 * Writes the static pages into dist/ after the Vite build: a catalogue, one
 * page per category, product family and platform, and one page per download,
 * in every language, plus the sitemaps and robots.txt. They are plain HTML
 * (React components rendered at build time, see static/pages.tsx), for search
 * engines and visitors without JavaScript.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { SitemapIndexStream, SitemapStream, streamToPromise } from 'sitemap'
import { toDownloadRow } from '../src/data/normalize'
import type { DataFile } from '../src/data/types'
import { locales } from '../src/i18n/resources'
import {
  absoluteUrl,
  catalogHref,
  createContext,
  detailHref,
  siteUrl,
  slugPart,
  topicHref,
  type StaticContext,
  type StaticRow,
  type Topic,
} from './static/context'
import { CatalogPage, DetailPage, NotFoundPage, TopicPage, renderPage } from './static/pages'

const distDir = path.resolve('dist')
const dataFile = path.resolve('src/generated/downloads.json')
const PAGE_SIZE = Number(process.env.STATIC_CATALOG_PAGE_SIZE ?? 50)
const generatedAt = new Date().toISOString()

type SitemapUrl = {
  url: string
  changefreq: 'daily' | 'weekly'
  priority: number
  lastmod?: string
}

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

async function loadRows(): Promise<StaticRow[]> {
  const data = JSON.parse(await readFile(dataFile, 'utf8')) as DataFile
  const used = new Map<string, number>()

  return data.records.map(toDownloadRow).map((row) => {
    const base = slugPart(row.id || row.filename || row.description) || 'download'
    const count = (used.get(base) ?? 0) + 1

    used.set(base, count)

    return { ...row, slug: count === 1 ? base : `${base}-${count}` }
  })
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
) {
  const urls: SitemapUrl[] =
    ctx.prefix === '' ? [{ url: '/', changefreq: 'daily', priority: 1 }] : []
  const catalogPages = pagesOf(rows)

  for (const page of catalogPages) {
    const href = catalogHref(ctx, page.number)

    await writePage(
      href,
      renderPage(
        <CatalogPage
          contexts={contexts}
          ctx={ctx}
          generatedAt={generatedAt}
          page={page.number}
          pageCount={catalogPages.length}
          rows={page.items}
          topics={topics}
          total={rows.length}
        />,
      ),
    )
    urls.push({ url: href, changefreq: 'daily', priority: page.number === 1 ? 0.9 : 0.8 })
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
            generatedAt={generatedAt}
            page={page.number}
            pageCount={topicPages.length}
            rows={page.items}
            topic={topic}
          />,
        ),
      )
      urls.push({ url: href, changefreq: 'daily', priority: page.number === 1 ? 0.75 : 0.65 })
    }
  }

  await forEachLimited(rows, 16, async (row) => {
    await writePage(
      detailHref(ctx, row),
      renderPage(<DetailPage contexts={contexts} ctx={ctx} generatedAt={generatedAt} row={row} />),
    )
  })
  urls.push(
    ...rows.map((row) => ({
      url: detailHref(ctx, row),
      changefreq: 'weekly' as const,
      priority: 0.7,
      lastmod: row.releaseDate || undefined,
    })),
  )

  log(`[${ctx.locale}] ${catalogPages.length} catalogue, ${urls.length} pages in all`)

  return urls
}

async function writeSitemaps(sitemaps: Array<[StaticContext, SitemapUrl[]]>) {
  const index = []

  for (const [ctx, urls] of sitemaps) {
    const filename = `sitemap-${ctx.locale}.xml`
    const xml = await streamToPromise(
      Readable.from(urls).pipe(new SitemapStream({ hostname: siteUrl })),
    )

    await writeFile(path.join(distDir, filename), xml)
    index.push({ url: absoluteUrl(`/${filename}`), lastmod: generatedAt })
  }

  const xml = await streamToPromise(Readable.from(index).pipe(new SitemapIndexStream()))

  await writeFile(path.join(distDir, 'sitemap.xml'), xml)
}

// The app's index.html links to the catalogue, for search engines and for
// visitors without JavaScript.
async function linkCatalogFromApp() {
  const indexPath = path.join(distDir, 'index.html')
  const html = await readFile(indexPath, 'utf8')

  await writeFile(
    indexPath,
    html
      .replace(
        '</head>',
        '  <link rel="contents" href="/catalog/">\n    <link rel="alternate" type="text/html" href="/catalog/" title="Static download catalogue">\n  </head>',
      )
      .replace(
        '<div id="root"></div>',
        '<noscript><p><a href="/catalog/">Browse static download catalogue</a></p></noscript>\n    <div id="root"></div>',
      ),
  )
}

async function main() {
  await readFile(path.join(distDir, 'index.html')) // the Vite build has run

  const rows = await loadRows()
  const topics = buildTopics(rows)
  const contexts = await Promise.all(locales.map(createContext))

  log(`${rows.length} downloads, ${topics.length} topics, ${contexts.length} languages`)

  const sitemaps: Array<[StaticContext, SitemapUrl[]]> = []

  for (const ctx of contexts) {
    sitemaps.push([ctx, await writeLanguage(ctx, contexts, rows, topics)])
  }

  await writeSitemaps(sitemaps)
  await writeFile(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
  )
  await writeFile(
    path.join(distDir, '404.html'),
    renderPage(<NotFoundPage ctx={contexts[0]} generatedAt={generatedAt} />),
  )
  await linkCatalogFromApp()

  log(`Done: ${sitemaps.reduce((count, [, urls]) => count + urls.length, 0)} pages in the sitemaps`)
}

await main()
