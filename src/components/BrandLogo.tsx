export function BrandLogo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Compass / Location Pin Outer Silhouette */}
      <path
        d="M20 3C11.7157 3 5 9.71573 5 18C5 26.8 14.2 35.1 18.6 38.6C19.4 39.2 20.6 39.2 21.4 38.6C25.8 35.1 35 26.8 35 18C35 9.71573 28.2843 3 20 3Z"
        fill="#0F172A"
      />
      {/* Compass Inner Ring */}
      <circle cx="20" cy="17.5" r="10.5" stroke="#D97706" strokeWidth="1.5" />
      {/* Minimalist Scale of Justice */}
      <path d="M20 10.5V24.5" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M13 14.5H27" stroke="#D97706" strokeWidth="1.75" strokeLinecap="round" />
      {/* Left Scale Pan */}
      <path
        d="M13 14.5L10.75 19.5H15.25L13 14.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Right Scale Pan */}
      <path
        d="M27 14.5L24.75 19.5H29.25L27 14.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Scale Base */}
      <path d="M16.5 24.5H23.5" stroke="#D97706" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
