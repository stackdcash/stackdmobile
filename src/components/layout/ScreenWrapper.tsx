import type { ReactNode } from 'react';

interface ScreenWrapperProps {
  children: ReactNode;
  className?: string;
}

/** Standard horizontal padding + entry animation for a page's content. */
export function ScreenWrapper({ children, className = '' }: ScreenWrapperProps) {
  return <div className={`animate-slide-in px-5 ${className}`}>{children}</div>;
}
