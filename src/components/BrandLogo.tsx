export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="8"
        className="fill-emerald-600/15 stroke-emerald-500/70"
        strokeWidth="1.5"
      />
      {/* Minimal geometric king/rook crown silhouette */}
      <path
        d="M11 26.5H25M12.5 23.5L13.5 14.5L11 11.5H14.5V13.5H16.75V10.5H19.25V13.5H21.5V11.5H25L22.5 14.5L23.5 23.5H12.5Z"
        className="stroke-emerald-600 dark:stroke-emerald-400"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
