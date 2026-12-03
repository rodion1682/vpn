import {
  AndroidIcon,
  LaptopIcon,
  PhoneIcon,
  TerminalIcon,
  WindowsIcon,
} from '@/components/icons'

export const platforms = {
  ios: { name: 'iOS', icon: PhoneIcon, devices: 'iPhone и iPad' },
  android: {
    name: 'Android',
    icon: AndroidIcon,
    devices: 'Смартфоны, планшеты, ТВ',
  },
  windows: {
    name: 'Windows',
    icon: WindowsIcon,
    devices: 'Компьютеры и ноутбуки',
  },
  macos: { name: 'macOS', icon: LaptopIcon, devices: 'MacBook и iMac' },
  linux: {
    name: 'Linux',
    icon: TerminalIcon,
    devices: 'Ubuntu, Debian, Fedora',
  },
}
