import {
  CabinetGridIcon,
  CartIcon,
  ShoppingBagIcon,
  LinkIcon,
  GlobeIcon,
  LaptopIcon,
  ChartIcon,
  StarIcon,
  WalletIcon,
  GiftIcon,
  UserIcon,
  MoreIcon,
} from '@/components/icons'

export const cabinetNav = [
  { path: '/account', key: 'overview', icon: CabinetGridIcon },
  { path: '/account/buy', key: 'buy', icon: ShoppingBagIcon },
  { path: '/account/connect', key: 'connect', icon: LinkIcon },
  { path: '/account/countries', key: 'countries', icon: GlobeIcon },
  { path: '/account/devices', key: 'devices', icon: LaptopIcon },
  { path: '/account/traffic', key: 'traffic', icon: ChartIcon },
  { path: '/account/subscription', key: 'subscription', icon: StarIcon },
  { path: '/checkout', key: 'cart', icon: CartIcon },
  { path: '/account/top-ups', key: 'topups', icon: WalletIcon },
  { path: '/account/referrals', key: 'referrals', icon: GiftIcon },
  { path: '/account/profile', key: 'profile', icon: UserIcon },
]

function sectionsByKey(keys) {
  return keys.map(key => cabinetNav.find(item => item.key === key))
}

export const mobileNav = [
  ...sectionsByKey(['overview', 'buy', 'connect', 'topups']),
  { path: '/account/more', key: 'more', icon: MoreIcon },
]

export const moreNav = sectionsByKey([
  'subscription',
  'countries',
  'devices',
  'traffic',
  'cart',
  'referrals',
  'profile',
])
