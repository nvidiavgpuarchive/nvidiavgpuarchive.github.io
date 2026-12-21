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

export type StaticRow = DownloadRow & { slug: string }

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

export const slugPart = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
