import type { ReactNode } from 'react';

// Small inline icons for the library's own controls. Decorative: the button has the name.
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const ChevronLeftIcon = () => (
  <Icon>
    <path d="m15 18-6-6 6-6" />
  </Icon>
);
export const ChevronRightIcon = () => (
  <Icon>
    <path d="m9 18 6-6-6-6" />
  </Icon>
);
export const ChevronFirstIcon = () => (
  <Icon>
    <path d="m17 18-6-6 6-6M7 6v12" />
  </Icon>
);
export const ChevronLastIcon = () => (
  <Icon>
    <path d="m7 18 6-6-6-6M17 6v12" />
  </Icon>
);
export const ArrowUpIcon = () => (
  <Icon>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
export const ArrowDownIcon = () => (
  <Icon>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icon>
);
export const SortIcon = () => (
  <Icon>
    <path d="m8 9 4-4 4 4M8 15l4 4 4-4" />
  </Icon>
);
