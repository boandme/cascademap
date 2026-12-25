export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="4" fill="#14594b" />
      <rect x="4.5" y="6" width="8" height="8" rx="1" fill="#fff" />
      <circle cx="23.5" cy="10" r="4.2" fill="#fff" />
      <path d="M12.5 10h6.8M16 10v8" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16" cy="22.5" r="4.4" fill="#97cddb" />
    </svg>
  );
}
