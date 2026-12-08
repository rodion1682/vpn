import { shallowRef } from 'vue'
import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { cancelSectionScroll, scrollToSection } from './utils/sectionScroll'
import { sessionToken } from '@/storage/apiSession'
import HomePage from './pages/HomePage/HomePage.vue'

const authPage = () => import('./pages/AuthPage/AuthPage.vue')
const paymentPage = () => import('./pages/PaymentPage/PaymentPage.vue')

const routeLoadRetryKey = 'tunnel.routeLoadRetry'
const routeModuleError =
  /dynamically imported module|importing a module script failed|unable to preload css/i

export const failedRoute = shallowRef(null)

let pendingRoute

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    {
      path: '/faq',
      name: 'faq',
      component: () => import('./pages/HelpPage/FaqPage.vue'),
    },
    {
      path: '/how-it-works',
      name: 'guide',
      component: () => import('./pages/HelpPage/GuidePage.vue'),
    },
    {
      path: '/contacts',
      name: 'contacts',
      component: () => import('./pages/HelpPage/ContactsPage.vue'),
    },
    ...[
      'login',
      'register',
      'verify-email',
      'forgot-password',
      'reset-password',
    ].map(name => ({
      path: '/' + name,
      name,
      component: authPage,
    })),
    {
      path: '/account',
      component: () => import('./pages/AccountPage/CabinetLayout.vue'),
      meta: { auth: true, cabinet: true },
      children: [
        {
          path: '',
          name: 'account',
          component: () => import('./pages/AccountPage/AccountPage.vue'),
        },
        {
          path: 'buy',
          name: 'buy',
          component: () => import('./pages/AccountPage/PlanBuilder.vue'),
        },
        {
          path: '/checkout',
          name: 'checkout',
          component: () => import('./pages/CheckoutPage/CheckoutPage.vue'),
        },
        {
          path: 'more',
          name: 'more',
          component: () => import('./pages/AccountPage/CabinetMore.vue'),
        },
        {
          path: 'subscription/upgrade',
          redirect: to => ({
            name: 'account-subscription',
            query: { ...to.query, view: 'upgrade' },
          }),
        },
        ...[
          'connect',
          'countries',
          'devices',
          'traffic',
          'subscription',
          'top-ups',
          'referrals',
          'profile',
        ].map(section => ({
          path: section,
          name: 'account-' + section,
          props: { section },
          component: () => import('./pages/AccountPage/CabinetSection.vue'),
        })),
      ],
    },
    ...['success-payment', 'fail-payment', 'pending-payment'].map(name => ({
      path: '/' + name,
      name,
      component: paymentPage,
      meta: { auth: true },
    })),
    {
      path: '/:slug([a-z0-9-]+)',
      name: 'policy',
      component: () => import('./pages/HelpPage/PolicyPage.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('./components/help/MissingPage.vue'),
    },
  ],
  scrollBehavior(to, from, saved) {
    cancelSectionScroll()
    if (saved) return saved
    if (!to.hash) return { top: 0 }
    const section = document.getElementById(to.hash.slice(1))
    if (section) scrollToSection(section, { animate: from !== START_LOCATION })
    return false
  },
})

function requireSession(to) {
  if (to.meta.auth && !sessionToken())
    return { name: 'login', query: { next: to.fullPath } }
}

router.beforeEach(prepareNavigation)
router.beforeResolve(requireSession)
router.afterEach(clearRouteLoadRetry)
router.onError(recoverRouteLoad)

function prepareNavigation(to) {
  pendingRoute = to
  failedRoute.value = null

  const redirect = requireSession(to)
  if (redirect) return redirect

  if (to.name === 'home' && typeof to.query.ref === 'string') {
    sessionStorage.setItem('tunnel.referral', to.query.ref.slice(0, 32))
  }
  if (to.name === 'account' && to.query.connect === '1')
    return { name: 'account-connect', replace: true }
}

function clearRouteLoadRetry(_to, _from, failure) {
  if (!failure) sessionStorage.removeItem(routeLoadRetryKey)
}

function recoverRouteLoad(error, to) {
  if (!routeModuleError.test(error?.message)) {
    console.error(error)
    return
  }
  if (to !== pendingRoute) return

  const destination = new URL(
    router.resolve(to.fullPath).href,
    window.location.origin,
  )
  if (destination.origin !== window.location.origin) return

  if (!navigator.onLine || sessionStorage.getItem(routeLoadRetryKey)) {
    failedRoute.value = destination.href
    return
  }

  sessionStorage.setItem(routeLoadRetryKey, '1')
  window.location.assign(destination.href)
}

export function retryRouteLoad() {
  if (failedRoute.value) window.location.assign(failedRoute.value)
}

export function afterAuth(next) {
  if (
    typeof next === 'string' &&
    next.startsWith('/') &&
    !next.startsWith('//')
  ) {
    if (router.resolve(next).meta.auth) return next
  }
  return '/account'
}
