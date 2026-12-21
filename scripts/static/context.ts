// What every static page needs: the language, its translations, and URLs.
import i18next, { type TFunction } from 'i18next'
import type { DownloadRow } from '../../src/data/types'
import { defaultLocale, resources, type Locale } from '../../src/i18n/resources'

export const siteUrl = (process.env.SITE_URL ?? 'https://nvidiavgpuarchive.github.io').replace(
  /\/+$/,
  '',
)

export type StaticContext = {
  locale: Locale
  dir: 'ltr' | 'rtl'
  // URL path segment for the language ('' for the default one).
  prefix: '' | Locale
  t: TFunction
}

export async function createContext(locale: Locale): Promise<StaticContext> {
  const instance = i18next.createInstance()

  await instance.init({
    fallbackLng: defaultLocale,
    interpolation: { escapeValue: false }, // React escapes
    lng: locale,
    resources,
  })

  return {
    dir: instance.dir(locale),
    locale,
    prefix: locale === defaultLocale ? '' : locale,
    t: instance.getFixedT(locale),
  }
}

export type StaticRow = DownloadRow & {
  // The page's URL segment, from the file name (stable across re-uploads).
  slug: string
  // The page title: the description, made unique with version or file name.
  title: string
}

export type TopicKind = 'category' | 'platform' | 'product-family'

export type Topic = {
  kind: TopicKind
  label: string
  slug: string
  rows: StaticRow[]
}

export const absoluteUrl = (href: string) => `${siteUrl}${href}`

const localePath = (ctx: StaticContext) => (ctx.prefix ? `/${ctx.prefix}` : '')

const paged = (root: string, page: number) => (page <= 1 ? root : `${root}page/${page}/`)

export const catalogHref = (ctx: StaticContext, page = 1) =>
  paged(`/catalog${localePath(ctx)}/`, page)

export const topicHref = (ctx: StaticContext, topic: Topic, page = 1) =>
  paged(`/catalog${localePath(ctx)}/${topic.kind}/${topic.slug}/`, page)

export const detailHref = (ctx: StaticContext, row: StaticRow) =>
  `/downloads${localePath(ctx)}/${row.slug}/`

// Only English detail pages are indexed: the other languages only translate
// the labels around NVIDIA's English data, so search engines would see 11
// near-identical copies of each page.
export const isIndexedDetail = (ctx: StaticContext) => ctx.prefix === ''

export const slugPart = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
