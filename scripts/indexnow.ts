/**
 * Tells search engines that support IndexNow (Bing, Yandex, Seznam, Naver...)
 * which pages a deploy added or changed, so they don't wait for a crawl.
 * Uses only Node built-ins, so CI can run it without installing packages.
 *
 *   node scripts/indexnow.ts snapshot <file>         save the live site's sitemap entries
 *   node scripts/indexnow.ts changes <file> <dist>   list new or changed pages of the build
 *   node scripts/indexnow.ts submit <file>           send that list to IndexNow
 *
 * The key is public by design: search engines check it at /<key>.txt.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const SITE = 'https://nvidiavgpuarchive.github.io'
const KEY = 'bffb9ac8e6299c92902e6555ab4264a6'
const ENDPOINT = 'https://api.indexnow.org/indexnow'
const MAX_URLS_PER_REQUEST = 10_000

// "url lastmod" lines from sitemap XML.
const entriesOf = (xml: string) =>
  [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(
    ([, url, lastmod]) => `${url} ${lastmod ?? ''}`.trim(),
  )

async function snapshot(file: string) {
  const fetchText = async (url: string) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) })

    return response.ok ? response.text() : ''
  }
  const index = await fetchText(`${SITE}/sitemap.xml`)
  const sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url)
  const entries = (await Promise.all(sitemaps.map(fetchText))).flatMap(entriesOf)

  await writeFile(file, entries.join('\n'))
  console.log(`[indexnow] ${entries.length} pages on the live site`)
}

async function changes(previousFile: string, dist: string) {
  const previous = new Set((await readFile(previousFile, 'utf8').catch(() => '')).split('\n'))
  const sitemapFiles = (await readdir(dist)).filter((name) => /^sitemap-.+\.xml$/.test(name))
  const current = (
    await Promise.all(sitemapFiles.map((name) => readFile(path.join(dist, name), 'utf8')))
  ).flatMap(entriesOf)
  const changed = current
    .filter((entry) => !previous.has(entry))
    .map((entry) => entry.split(' ')[0])

  console.log(changed.join('\n'))
  console.error(`[indexnow] ${changed.length} of ${current.length} pages are new or changed`)
}

// IndexNow answers 403 until it can fetch the key file, which can take a
// little while after a deploy (the first deploy's submission failed so), and
// 429 / 5xx when busy: retry those a few times, waiting longer each time.
const RETRY_WAITS_SECONDS = [30, 60, 120, 240]
const RETRY_STATUSES = new Set([403, 429, 500, 502, 503, 504])

async function post(urlList: string[]) {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(ENDPOINT, {
      body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      method: 'POST',
      signal: AbortSignal.timeout(60_000),
    })

    console.log(`[indexnow] ${urlList.length} URLs: ${response.status} ${response.statusText}`)
    if (
      response.ok ||
      !RETRY_STATUSES.has(response.status) ||
      attempt >= RETRY_WAITS_SECONDS.length
    ) {
      return response.ok
    }
    console.log(`[indexnow] retrying in ${RETRY_WAITS_SECONDS[attempt]} s`)
    await new Promise((resolve) => setTimeout(resolve, RETRY_WAITS_SECONDS[attempt] * 1000))
  }
}

async function submit(file: string) {
  const urls = (await readFile(file, 'utf8')).split('\n').filter(Boolean)

  if (urls.length === 0) {
    console.log('[indexnow] nothing new to submit')
  }
  for (let start = 0; start < urls.length; start += MAX_URLS_PER_REQUEST) {
    if (!(await post(urls.slice(start, start + MAX_URLS_PER_REQUEST)))) {
      process.exitCode = 1
    }
  }
}

const [command, ...args] = process.argv.slice(2)

if (command === 'snapshot') {
  await snapshot(args[0])
} else if (command === 'changes') {
  await changes(args[0], args[1])
} else if (command === 'submit') {
  await submit(args[0])
} else {
  console.error('usage: node scripts/indexnow.ts snapshot|changes|submit ...')
  process.exitCode = 2
}
