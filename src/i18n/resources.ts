// Every translation, for the static page generator (the app loads them one at a time).
import { ar } from './locales/ar'
import { de } from './locales/de'
import { en } from './locales/en'
import { es } from './locales/es'
import { fr } from './locales/fr'
import { hi } from './locales/hi'
import { ja } from './locales/ja'
import { ko } from './locales/ko'
import { ptBR } from './locales/pt-BR'
import { ru } from './locales/ru'
import { zhHans } from './locales/zh-Hans'
import { zhHant } from './locales/zh-Hant'

export { defaultLocale, locales, type Locale } from './locales'

export const resources = {
  ar: {
    translation: ar,
  },
  de: {
    translation: de,
  },
  en: {
    translation: en,
  },
  es: {
    translation: es,
  },
  fr: {
    translation: fr,
  },
  hi: {
    translation: hi,
  },
  ja: {
    translation: ja,
  },
  ko: {
    translation: ko,
  },
  'pt-BR': {
    translation: ptBR,
  },
  ru: {
    translation: ru,
  },
  'zh-Hans': {
    translation: zhHans,
  },
  'zh-Hant': {
    translation: zhHant,
  },
} as const
