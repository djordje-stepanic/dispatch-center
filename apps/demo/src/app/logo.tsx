// currentColor, so the logo follows the brand color and dark mode.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M9 25v-7a7 7 0 0 1 14 0v7z" fill="currentColor" />
      <rect x="6" y="25" width="20" height="3" rx="1.5" fill="currentColor" />
      <path
        d="M16 4v4M6.1 8.1l2.8 2.8M25.9 8.1l-2.8 2.8M2.5 17h3.5M26 17h3.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
