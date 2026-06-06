interface LoadingSpinnerProps {
  size?: number;
  className?: string;
}

export function LoadingSpinner({ size = 24, className = '' }: LoadingSpinnerProps) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-hairline border-t-accent ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function FullScreenLoader() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-ink">
      <LoadingSpinner size={32} />
    </div>
  );
}
