// The site's languages. Kept apart from the translations themselves so the app
// can load one language at a time (see setup.ts).

export const locales = [
  'en',
  'zh-Hans',
  'zh-Hant',
  'es',
  'fr',
  'de',
  'pt-BR',
  'ja',
  'ko',
  'ar',
  'hi',
  'ru',
] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

export const isLocale = (value: string): value is Locale => locales.includes(value as Locale)

// The site language for a language tag like "de-AT", "zh-TW" or "pt".
export const matchLocale = (tag: string): Locale | undefined => {
  if (isLocale(tag)) {
    return tag
  }

  const [language, ...rest] = tag.toLowerCase().split(/[-_]/)

  if (language === 'zh') {
    return rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part)) ? 'zh-Hant' : 'zh-Hans'
  }

  if (language === 'pt') {
    return 'pt-BR'
  }

  return locales.find((locale) => locale === language)
}
