// Maps the string icon keys stored on categories (Tabler icon names) to their
// React components. Static catalogs live in catalog.ts so this file only
// exports a component (keeps Fast Refresh happy).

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
  type TablerIcon,
} from '@tabler/icons-react';

const ICONS: Record<string, TablerIcon> = {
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
  stroke?: number;
  className?: string;
}

/** Render a Tabler icon by its stored string key (falls back to dots). */
export function CategoryIcon({
  name,
  size = 22,
  stroke = 1.9,
  className,
}: CategoryIconProps) {
  const Icon = ICONS[name] ?? IconDots;
  return <Icon size={size} stroke={stroke} className={className} />;
}
