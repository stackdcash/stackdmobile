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

interface TabItemProps {
  to: string;
  label: string;
  Icon: TablerIcon;
}

function TabItem({ to, label, Icon }: TabItemProps) {
  return (
    <NavLink
      to={to}
      className="flex min-h-[48px] flex-col items-center justify-center gap-1"
    >
      {({ isActive }) => (
        <>
          <Icon
            size={24}
            stroke={isActive ? 2.2 : 1.8}
            className={isActive ? 'text-accent' : 'text-faint'}
          />
          <span
            className={`text-[11px] font-medium ${
              isActive ? 'text-accent' : 'text-faint'
            }`}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

export function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-ink/90 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-7 items-end px-1 pt-2 pb-1.5">
        <TabItem to="/home" label="Home" Icon={IconHome2} />
        <TabItem to="/trends" label="Trends" Icon={IconChartBar} />
        <TabItem to="/calendar" label="Calendar" Icon={IconCalendarMonth} />

        <div className="flex justify-center">
          <NavLink
            to="/add"
            aria-label="Add transaction"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-ink shadow-lg shadow-accent/30 transition-transform active:scale-95"
          >
            <IconPlus size={28} stroke={2.4} />
          </NavLink>
        </div>

        <TabItem to="/goals" label="Goals" Icon={IconTarget} />
        <TabItem to="/activity" label="Activity" Icon={IconListDetails} />
        <TabItem to="/settings" label="Settings" Icon={IconSettings} />
      </div>
    </nav>
  );
}
