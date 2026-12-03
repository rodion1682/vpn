import { createI18n } from 'vue-i18n'
import ru from './locales/ru.json'

export const i18n = createI18n({
  legacy: false,
  locale: 'ru',
  fallbackLocale: 'ru',
  messages: { ru },
  pluralRules: {
    ru(count) {
      const category = new Intl.PluralRules('ru').select(count)
      return category === 'one' ? 0 : category === 'few' ? 1 : 2
    },
  },
})
