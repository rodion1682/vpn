import {
  AndroidIcon,
  LaptopIcon,
  PhoneIcon,
  TerminalIcon,
  WindowsIcon,
} from '@/components/icons'

export const platforms = {
  ios: {
    name: 'iOS',
    icon: PhoneIcon,
    devicesKey: 'platform_names_ios_devices',
  },
  android: {
    name: 'Android',
    icon: AndroidIcon,
    devicesKey: 'platform_names_android_devices',
  },
  windows: {
    name: 'Windows',
    icon: WindowsIcon,
    devicesKey: 'platform_names_computers',
  },
  macos: {
    name: 'macOS',
    icon: LaptopIcon,
    devicesKey: 'platform_names_mac_devices',
  },
  linux: {
    name: 'Linux',
    icon: TerminalIcon,
    devicesKey: 'platform_names_linux_devices',
  },
}
