export function AbyssLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M7 27C10 18 14 11 19 8C16.5 14 15.5 21 15 29C12 29 9 28.5 7 27Z"
        fill="var(--accent)"
        fillOpacity="0.95"
      />
      <path
        d="M17.5 31C19.5 19.5 23 11 28.5 7C25.5 14.5 24 22.5 23.5 31.5C21.5 32 19.5 31.8 17.5 31Z"
        fill="var(--accent)"
        fillOpacity="0.72"
      />
      <path
        d="M26 30.5C27.8 22 30.5 15.5 34.5 12C32.5 18.5 31.5 24.5 31 30C29.4 30.8 27.6 31 26 30.5Z"
        fill="var(--accent)"
        fillOpacity="0.45"
      />
    </svg>
  );
}
