import '@fontsource-variable/inter/wght.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { i18n } from './i18n'
import App from './App.vue'
import { vDismissOnBackdrop } from './directives/dismissOnBackdrop'
import { vDisclosure } from './directives/disclosure'
import { vEnterView } from './directives/enterView'
import './assets/main.css'
import './assets/public-pages.css'
import './assets/cabinet.css'
import { router } from './router'

const pinia = createPinia()

document.documentElement.lang = 'ru'

createApp(App)
  .directive('dismiss-on-backdrop', vDismissOnBackdrop)
  .directive('disclosure', vDisclosure)
  .directive('enter-view', vEnterView)
  .use(pinia)
  .use(i18n)
  .use(router)
  .mount('#app')
