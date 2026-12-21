import i18next from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import resourcesToBackend from 'i18next-resources-to-backend'
import { initReactI18next } from 'react-i18next'
import { defaultLocale, locales, matchLocale } from './locales'
import { en } from './locales/en'

const detector = new LanguageDetector()

// The site's language links look like /#ar.
detector.addDetector({
  name: 'siteHash',
  lookup: () => matchLocale(window.location.hash.slice(1)),
})

void i18next
  .use(detector)
  // Other languages are separate chunks, loaded when chosen.
  .use(
    resourcesToBackend(async (language: string) => {
      const module = (await import(`./locales/${language}.ts`)) as Record<string, object>

      return Object.values(module)[0]
    }),
  )
  .use(initReactI18next)
  .init({
    detection: {
      caches: ['localStorage'],
      convertDetectedLanguage: (tag: string) => matchLocale(tag) ?? tag,
      order: ['siteHash', 'localStorage', 'navigator'],
    },
    fallbackLng: defaultLocale,
    interpolation: {
      escapeValue: false, // React escapes
    },
    partialBundledLanguages: true,
    resources: { en: { translation: en } },
    supportedLngs: locales,
  })

// Screen readers, fonts and right-to-left layout (Arabic) follow <html lang dir>.
const applyDocumentLanguage = (language: string) => {
  document.documentElement.lang = language
  document.documentElement.dir = i18next.dir(language)
}

i18next.on('languageChanged', applyDocumentLanguage)

window.addEventListener('hashchange', () => {
  const locale = matchLocale(window.location.hash.slice(1))

  void i18next.changeLanguage(locale ?? defaultLocale)
})

export { i18next }
