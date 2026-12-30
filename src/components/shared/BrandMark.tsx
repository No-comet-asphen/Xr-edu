export function BrandMark({ className = 'w-6 h-6 text-primary' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18M3 12h18" opacity="0.35" />
      <circle cx="12" cy="12" r="3.5" />
    </svg>
  );
}
