import { NavLink } from 'react-router-dom';
import {
  IconCalendarMonth,
  IconChartBar,
  IconHome2,
  IconListDetails,
  IconPlus,
  IconSettings,
  IconTarget,
  type TablerIcon,
} from '@tabler/icons-react';
import { Logo } from '../shared/Logo';
import { useAuthStore } from '../../store/useAuthStore';

interface NavItem {
  to: string;
  label: string;
  Icon: TablerIcon;
}

const NAV: NavItem[] = [
  { to: '/home', label: 'Home', Icon: IconHome2 },
  { to: '/trends', label: 'Trends', Icon: IconChartBar },
  { to: '/calendar', label: 'Calendar', Icon: IconCalendarMonth },
  { to: '/goals', label: 'Goals', Icon: IconTarget },
  { to: '/activity', label: 'Activity', Icon: IconListDetails },
  { to: '/settings', label: 'Settings', Icon: IconSettings },
];

function SidebarLink({ to, label, Icon }: NavItem) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${
          isActive
            ? 'bg-accent-soft text-accent'
            : 'text-muted hover:bg-white/5 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={20} stroke={isActive ? 2.2 : 1.8} />
          {label}
        </>
      )}
    </NavLink>
  );
}

/** Persistent desktop navigation rail (hidden on mobile — see BottomNav). */
export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const initial = (
    user?.first_name?.trim()?.[0] ??
    user?.email?.[0] ??
    'U'
  ).toUpperCase();

  return (
    <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-hairline px-4 py-5 md:flex">
      <div className="px-2">
        <Logo />
      </div>

      <NavLink
        to="/add"
        className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-[15px] font-semibold text-ink transition hover:bg-accent-strong active:scale-[0.99]"
      >
        <IconPlus size={20} stroke={2.4} />
        Log expense
      </NavLink>

      <nav className="mt-4 space-y-1">
        {NAV.map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
      </nav>

      <NavLink
        to="/settings"
        className="mt-auto flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/5"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-medium text-white">
            {user?.first_name ?? 'You'}
          </p>
          <p className="truncate text-[12px] capitalize text-faint">
            {user?.plan ?? 'free'} plan
          </p>
        </div>
      </NavLink>
    </aside>
  );
}
