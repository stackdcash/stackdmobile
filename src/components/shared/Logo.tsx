interface LogoProps {
  /** Show the "Stackd" wordmark next to the mark. */
  withWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const MARK_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

const TEXT_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
};

export function Logo({ withWordmark = true, size = 'md', className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span
        className={`flex flex-col justify-center gap-[3px] rounded-xl bg-surface-2 px-1.5 ${MARK_SIZE[size]}`}
        aria-hidden="true"
      >
        <i className="h-[3px] rounded-full bg-accent" />
        <i className="h-[3px] rounded-full bg-accent/70" />
        <i className="h-[3px] rounded-full bg-accent/40" />
      </span>
      {withWordmark && (
        <span className={`font-bold tracking-tight text-white ${TEXT_SIZE[size]}`}>
          Stackd
        </span>
      )}
    </div>
  );
}
