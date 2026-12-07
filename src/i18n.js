import { createI18n } from 'vue-i18n'
import ru from './locales/ru.json'
import en from './locales/en.json'

const languageStorageKey = 'tunnel.language'
const messages = { ru, en }
const savedLanguage = globalThis.localStorage?.getItem(languageStorageKey)

export const i18n = createI18n({
  legacy: false,
  locale: Object.hasOwn(messages, savedLanguage) ? savedLanguage : 'ru',
  fallbackLocale: 'ru',
  messages,
  pluralRules: {
    ru(count) {
      const category = new Intl.PluralRules('ru').select(count)
      return category === 'one' ? 0 : category === 'few' ? 1 : 2
    },
  },
})

export function selectLanguage(language) {
  if (!Object.hasOwn(messages, language)) return

  i18n.global.locale.value = language
  localStorage.setItem(languageStorageKey, language)
}
