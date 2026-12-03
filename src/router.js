import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { cancelSectionScroll, scrollToSection } from './utils/sectionScroll'
import { sessionToken } from './api/client'
import HomePage from './pages/HomePage/HomePage.vue'

const authPage = () => import('./pages/AuthPage/AuthPage.vue')
const paymentPage = () => import('./pages/PaymentPage/PaymentPage.vue')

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
          component: () =>
            import('./pages/AccountPage/builder/PlanBuilder.vue'),
        },
        {
          path: '/checkout',
          name: 'checkout',
          component: () => import('./pages/CheckoutPage/CheckoutPage.vue'),
        },
        {
          path: 'more',
          name: 'more',
          component: () =>
            import('./pages/AccountPage/components/CabinetMore.vue'),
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
      component: () => import('./pages/MissingPage/MissingPage.vue'),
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

router.beforeEach(to => {
  if (to.name === 'home' && typeof to.query.ref === 'string') {
    sessionStorage.setItem('tunnel.referral', to.query.ref.slice(0, 32))
  }
  if (to.meta.auth && !sessionToken())
    return { name: 'login', query: { next: to.fullPath } }
  if (to.name === 'account' && to.query.connect === '1')
    return { name: 'account-connect', replace: true }
})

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
