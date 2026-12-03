import '@fontsource-variable/inter/wght.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { createI18n } from 'vue-i18n'
import App from './App.vue'
import { vDisclosure } from './directives/disclosure'
import { vEnterView } from './directives/enterView'
import './assets/main.css'
import './assets/public-pages.css'
import './assets/cabinet.css'
import ru from './locales/ru.json'
import { router } from './router'

const pinia = createPinia()
const i18n = createI18n({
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
document.documentElement.lang = 'ru'

createApp(App)
  .directive('disclosure', vDisclosure)
  .directive('enter-view', vEnterView)
  .use(pinia)
  .use(i18n)
  .use(router)
  .mount('#app')
