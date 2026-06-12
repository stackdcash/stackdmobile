// Maps the string icon keys stored on categories (Tabler icon names, shared
// with the web app's database rows) to their React Native components.

import {
  IconBarbell,
  IconBolt,
  IconBook,
  IconBrandNetflix,
  IconBrandSpotify,
  IconBuildingStore,
  IconBus,
  IconCar,
  IconCoffee,
  IconDeviceGamepad2,
  IconDeviceMobile,
  IconDots,
  IconGift,
  IconHeart,
  IconHome2,
  IconMoon,
  IconMusic,
  IconPaw,
  IconPizza,
  IconPlane,
  IconReceipt,
  IconShoppingBag,
  IconShoppingCart,
  IconToolsKitchen2,
  IconWallet,
  IconWifi,
} from '@tabler/icons-react-native';
import { colors } from './theme';

export type TablerIconComponent = React.ComponentType<{
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
}>;

const ICONS: Record<string, TablerIconComponent> = {
  'tools-kitchen-2': IconToolsKitchen2,
  'device-gamepad-2': IconDeviceGamepad2,
  bus: IconBus,
  'shopping-bag': IconShoppingBag,
  'shopping-cart': IconShoppingCart,
  coffee: IconCoffee,
  car: IconCar,
  pizza: IconPizza,
  'building-store': IconBuildingStore,
  book: IconBook,
  barbell: IconBarbell,
  plane: IconPlane,
  music: IconMusic,
  gift: IconGift,
  heart: IconHeart,
  bolt: IconBolt,
  wifi: IconWifi,
  'device-mobile': IconDeviceMobile,
  receipt: IconReceipt,
  wallet: IconWallet,
  'home-2': IconHome2,
  moon: IconMoon,
  paw: IconPaw,
  'brand-spotify': IconBrandSpotify,
  'brand-netflix': IconBrandNetflix,
  dots: IconDots,
};

interface CategoryIconProps {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Render a Tabler icon by its stored string key (falls back to dots). */
export function CategoryIcon({
  name,
  size = 22,
  color = colors.white,
  strokeWidth = 1.9,
}: CategoryIconProps) {
  const Icon = ICONS[name] ?? IconDots;
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}
