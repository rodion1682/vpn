import {
  AndroidIcon,
  LaptopIcon,
  PhoneIcon,
  TerminalIcon,
  WindowsIcon,
} from '@/components/icons'

export const platforms = {
  ios: { name: 'iOS', icon: PhoneIcon, devicesKey: 'platformNames.iosDevices' },
  android: {
    name: 'Android',
    icon: AndroidIcon,
    devicesKey: 'platformNames.androidDevices',
  },
  windows: {
    name: 'Windows',
    icon: WindowsIcon,
    devicesKey: 'platformNames.computers',
  },
  macos: {
    name: 'macOS',
    icon: LaptopIcon,
    devicesKey: 'platformNames.macDevices',
  },
  linux: {
    name: 'Linux',
    icon: TerminalIcon,
    devicesKey: 'platformNames.linuxDevices',
  },
}
