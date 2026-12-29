interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#1D4ED8" />
      <rect x="9" y="8" width="18" height="20" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M14 18.5L17 21.5L22.5 14.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14.5 11.5H21.5" stroke="#BFDBFE" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
