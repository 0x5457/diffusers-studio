import type { SVGProps } from "react";

export function GitHubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97 0 1.96.13 2.87.39 2.18-1.49 3.14-1.18 3.14-1.18.63 1.59.24 2.76.12 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}


/** The studio mark: a four-point diffusion spark with a warm gradient. */
export function LogoMark({ className = "size-9", idSuffix = "a" }: { className?: string; idSuffix?: string }) {
  const id = `logo-grad-${idSuffix}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="0.5" stopColor="#f472b6" />
          <stop offset="1" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="18" fill="#0d0d1a" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="17.5" fill="none" stroke={`url(#${id})`} strokeOpacity="0.45" strokeWidth="1.5" />
      <path
        d="M32 9.5c2.3 11.3 9.2 18.2 20.5 20.5v4C41.2 36.3 34.3 43.2 32 54.5h-4C25.7 43.2 18.8 36.3 7.5 34v-4C18.8 27.7 25.7 20.8 28 9.5h4Z"
        fill={`url(#${id})`}
      />
      <circle cx="48" cy="16" r="3.2" fill="#fff" fillOpacity="0.92" />
      <circle cx="16.5" cy="46.5" r="2" fill="#fff" fillOpacity="0.7" />
      <circle cx="49.5" cy="47" r="1.5" fill="#fff" fillOpacity="0.5" />
    </svg>
  );
}
