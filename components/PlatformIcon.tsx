"use client";

/**
 * Ikon platform digambar sendiri sebagai bentuk geometris/letterform
 * sederhana dengan warna brand masing-masing. Tanpa aset eksternal
 * dan tanpa dependensi tambahan.
 */
export default function PlatformIcon({
  slug,
  title,
  size = 40,
}: {
  slug: string;
  title: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    role: "img" as const,
    "aria-label": `Ikon ${title}`,
    style: { flexShrink: 0, display: "block" },
  };

  switch (slug) {
    case "twitter":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#000" />
          <path d="M14 12l20 24M34 12L14 36" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...common}>
          <defs>
            <linearGradient id="ig-grad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#feda75" />
              <stop offset=".5" stopColor="#d62976" />
              <stop offset="1" stopColor="#4f5bd5" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="12" fill="url(#ig-grad)" />
          <rect x="13" y="13" width="22" height="22" rx="7" fill="none" stroke="#fff" strokeWidth="3" />
          <circle cx="24" cy="24" r="5.5" fill="none" stroke="#fff" strokeWidth="3" />
          <circle cx="32.5" cy="15.5" r="2" fill="#fff" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#010101" />
          <path d="M30 10v18.5a7 7 0 1 1-5.6-6.9" fill="none" stroke="#25f4ee" strokeWidth="4" strokeLinecap="round" transform="translate(-1.5 1)" />
          <path d="M30 10v18.5a7 7 0 1 1-5.6-6.9" fill="none" stroke="#fe2c55" strokeWidth="4" strokeLinecap="round" transform="translate(1.5 -1)" />
          <path d="M30 10c.8 4.5 3.4 7.4 8 8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#1f1f1f" />
          <rect x="7" y="14" width="34" height="20" rx="6" fill="#ff0033" />
          <path d="M21 19.5v9l8-4.5z" fill="#fff" />
        </svg>
      );
    case "spotify":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#121212" />
          <circle cx="24" cy="24" r="15" fill="#1db954" />
          <path d="M16 20.5c5.5-1.8 11-1.4 16 1M17 25c4.6-1.4 9-1.1 13 .8M18 29.3c3.7-1 7.2-.8 10.4.7" fill="none" stroke="#121212" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#1877f2" />
          <text x="24" y="39" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="34" fontWeight="700" fill="#fff">f</text>
        </svg>
      );
    case "pinterest":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#e60023" />
          <text x="24" y="37" textAnchor="middle" fontFamily="Georgia, serif" fontSize="30" fontWeight="700" fill="#fff">P</text>
        </svg>
      );
    case "reddit":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#ff4500" />
          <circle cx="24" cy="27" r="11" fill="#fff" />
          <path d="M25 17l5-6 5 1.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="36" cy="12" r="3" fill="#fff" />
          <circle cx="19.5" cy="26" r="2" fill="#ff4500" />
          <circle cx="28.5" cy="26" r="2" fill="#ff4500" />
          <path d="M19 31.5c3 2 7 2 10 0" fill="none" stroke="#ff4500" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "soundcloud":
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#ff5500" />
          <path d="M13 33V21M18 33V17M23 33V14" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M27 33h7a5.5 5.5 0 0 0 .8-10.9A8 8 0 0 0 27 17z" fill="#fff" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect width="48" height="48" rx="12" fill="#3f3f46" />
          <path d="M24 13v14m0 0l-6-6m6 6l6-6M15 35h18" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
