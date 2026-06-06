import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { Logo } from '../shared/Logo';

interface TopBarProps {
  /** Show the Stackd logo on the left (Home). */
  showLogo?: boolean;
  /** Page title on the left (other tabs). */
  title?: string;
  /** Optional override for the right-hand slot (defaults to the avatar). */
  right?: ReactNode;
}

function AvatarLink() {
  const user = useAuthStore((s) => s.user);
  const initial = (
    user?.first_name?.trim()?.[0] ??
    user?.email?.[0] ??
    'U'
  ).toUpperCase();

  return (
    <Link
      to="/settings"
      aria-label="Settings"
      className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent"
    >
      {initial}
    </Link>
  );
}

export function TopBar({ showLogo = false, title, right }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-ink/80 px-5 py-3 backdrop-blur-md md:py-4">
      <div className="flex items-center gap-2">
        {showLogo && (
          <span className="md:hidden">
            <Logo />
          </span>
        )}
        {title && (
          <h1
            className={`text-xl font-bold text-white md:text-2xl ${
              showLogo ? 'hidden md:block' : ''
            }`}
          >
            {title}
          </h1>
        )}
      </div>
      {/* Custom right content always shows; the default avatar is mobile-only
          since the desktop sidebar carries the user chip. */}
      {right ?? (
        <div className="md:hidden">
          <AvatarLink />
        </div>
      )}
    </header>
  );
}
