export function StegnogramLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="28" height="28" rx="3" stroke="currentColor" strokeWidth="2" />
      <line x1="16" y1="2" x2="16" y2="30" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.3" />
      <line x1="2" y1="16" x2="30" y2="16" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.3" />
      <rect x="6" y="6" width="6" height="6" fill="currentColor" />
      <rect x="20" y="20" width="6" height="6" fill="currentColor" />
      <rect x="20" y="6" width="6" height="6" fill="#B8FF00" />
      <rect x="6" y="20" width="6" height="6" fill="currentColor" fillOpacity="0.22" />
    </svg>
  );
}
