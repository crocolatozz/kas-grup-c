import React from 'react';
import type { CategoryColorKey, CategoryIconKey } from '../../types/kas';

export const CATEGORY_COLOR_MAP: Record<
  CategoryColorKey,
  {
    bg: string;
    border: string;
    text: string;
    pillActive: string;
    pillIdle: string;
    dot: string;
  }
> = {
  emerald: {
    bg: 'bg-emerald-400/14',
    border: 'border-emerald-400/35',
    text: 'text-emerald-300',
    pillActive: 'border-emerald-400/65 bg-emerald-400/18 text-emerald-200',
    pillIdle: 'border-emerald-400/20 bg-emerald-400/5 text-emerald-300/80 hover:border-emerald-400/40',
    dot: 'bg-emerald-400',
  },
  yellow: {
    bg: 'bg-yellow-400/14',
    border: 'border-yellow-400/35',
    text: 'text-yellow-300',
    pillActive: 'border-yellow-400/65 bg-yellow-400/18 text-yellow-200',
    pillIdle: 'border-yellow-400/20 bg-yellow-400/5 text-yellow-300/80 hover:border-yellow-400/40',
    dot: 'bg-yellow-400',
  },
  violet: {
    bg: 'bg-violet-400/14',
    border: 'border-violet-400/35',
    text: 'text-violet-300',
    pillActive: 'border-violet-400/65 bg-violet-400/18 text-violet-200',
    pillIdle: 'border-violet-400/20 bg-violet-400/5 text-violet-300/80 hover:border-violet-400/40',
    dot: 'bg-violet-400',
  },
  blue: {
    bg: 'bg-blue-400/14',
    border: 'border-blue-400/35',
    text: 'text-blue-300',
    pillActive: 'border-blue-400/65 bg-blue-400/18 text-blue-200',
    pillIdle: 'border-blue-400/20 bg-blue-400/5 text-blue-300/80 hover:border-blue-400/40',
    dot: 'bg-blue-400',
  },
  slate: {
    bg: 'bg-slate-400/12',
    border: 'border-slate-400/28',
    text: 'text-slate-300',
    pillActive: 'border-slate-300/55 bg-slate-400/18 text-slate-100',
    pillIdle: 'border-slate-400/20 bg-slate-400/5 text-slate-300/80 hover:border-slate-400/40',
    dot: 'bg-slate-400',
  },
  cyan: {
    bg: 'bg-sky-400/12',
    border: 'border-sky-400/30',
    text: 'text-sky-300',
    pillActive: 'border-sky-400/65 bg-sky-400/18 text-sky-200',
    pillIdle: 'border-sky-400/20 bg-sky-400/5 text-sky-300/80 hover:border-sky-400/40',
    dot: 'bg-sky-400',
  },
  amber: {
    bg: 'bg-amber-400/12',
    border: 'border-amber-400/30',
    text: 'text-amber-300',
    pillActive: 'border-amber-400/65 bg-amber-400/18 text-amber-200',
    pillIdle: 'border-amber-400/20 bg-amber-400/5 text-amber-300/80 hover:border-amber-400/40',
    dot: 'bg-amber-400',
  },
  rose: {
    bg: 'bg-rose-400/12',
    border: 'border-rose-400/30',
    text: 'text-rose-300',
    pillActive: 'border-rose-400/65 bg-rose-400/18 text-rose-200',
    pillIdle: 'border-rose-400/20 bg-rose-400/5 text-rose-300/80 hover:border-rose-400/40',
    dot: 'bg-rose-400',
  },
  indigo: {
    bg: 'bg-indigo-400/12',
    border: 'border-indigo-400/30',
    text: 'text-indigo-300',
    pillActive: 'border-indigo-400/65 bg-indigo-400/18 text-indigo-200',
    pillIdle: 'border-indigo-400/20 bg-indigo-400/5 text-indigo-300/80 hover:border-indigo-400/40',
    dot: 'bg-indigo-400',
  },
  teal: {
    bg: 'bg-teal-400/12',
    border: 'border-teal-400/30',
    text: 'text-teal-300',
    pillActive: 'border-teal-400/65 bg-teal-400/18 text-teal-200',
    pillIdle: 'border-teal-400/20 bg-teal-400/5 text-teal-300/80 hover:border-teal-400/40',
    dot: 'bg-teal-400',
  },
};

export function inferCategoryAppearance(name: string): {
  icon: CategoryIconKey;
  color: CategoryColorKey;
} {
  const lower = name.toLowerCase();
  if (lower.includes('kas') || lower.includes('iuran')) return { icon: 'kas', color: 'emerald' };
  if (lower.includes('konsumsi') || lower.includes('makan'))
    return { icon: 'konsumsi', color: 'yellow' };
  if (lower.includes('rekreasi') || lower.includes('hiburan') || lower.includes('olah'))
    return { icon: 'rekreasi', color: 'violet' };
  if (lower.includes('transport') || lower.includes('bbm'))
    return { icon: 'transportasi', color: 'blue' };
  if (lower.includes('operasional')) return { icon: 'operasional', color: 'teal' };
  if (lower.includes('perlengkapan') || lower.includes('alat'))
    return { icon: 'perlengkapan', color: 'indigo' };
  if (lower.includes('sehat') || lower.includes('sosial'))
    return { icon: 'kesehatan', color: 'rose' };
  return { icon: 'lainnya', color: 'slate' };
}

interface CategoryIconProps {
  icon: CategoryIconKey;
  color: CategoryColorKey;
  size?: 'sm' | 'md';
}

export const CategoryGlyph: React.FC<{ icon: CategoryIconKey; className?: string }> = ({
  icon,
  className = 'w-4 h-4',
}) => {
  switch (icon) {
    case 'kas':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" />
          <path d="M16 13h2" />
        </svg>
      );
    case 'konsumsi':
      // Sendok & garpu (Fork & Spoon)
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Fork on left */}
          <path d="M6.5 3.5v5.5a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3.5" />
          <path d="M8.5 3.5v17" />
          {/* Spoon on right */}
          <ellipse cx="16" cy="6.5" rx="2.5" ry="3.2" />
          <path d="M16 9.8v10.7" />
        </svg>
      );
    case 'rekreasi':
      // Ikon Hotel (Building with sign, windows, and entrance)
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 20h16" />
          <path d="M5.5 20V6a1.5 1.5 0 0 1 1.5-1.5h10A1.5 1.5 0 0 1 18.5 6v14" />
          <path d="M9.5 4.5V2.8h5v1.7" />
          <path d="M9 8.5h1.5M13.5 8.5H15M9 12h1.5M13.5 12H15" />
          <path d="M10.5 20v-4a1.5 1.5 0 0 1 3 0v4" />
        </svg>
      );
    case 'transportasi':
      // Ikon Taksi / Mobil yang jelas bentuk kendaraannya
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Taxi roof sign */}
          <path d="M9.5 5.5h5v-2h-5v2Z" />
          {/* Sedan car body */}
          <path d="M4.5 11.5 6.8 6.8A1.8 1.8 0 0 1 8.4 5.8h7.2a1.8 1.8 0 0 1 1.6 1l2.3 4.7" />
          <path d="M3 12.5a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 12.5v4a1 1 0 0 1-1 1h-1.2a2.2 2.2 0 0 1-4.3 0H9.5a2.2 2.2 0 0 1-4.3 0H4a1 1 0 0 1-1-1v-4Z" />
          {/* Headlights & Wheels */}
          <path d="M6 14h1.5M16.5 14H18" />
          <circle cx="7.35" cy="17.5" r="1.75" />
          <circle cx="16.65" cy="17.5" r="1.75" />
        </svg>
      );
    case 'operasional':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
        </svg>
      );
    case 'perlengkapan':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 7h16v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" />
          <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
          <path d="M4 12h16" />
        </svg>
      );
    case 'kesehatan':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" />
        </svg>
      );
    case 'tagihan':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
          <path d="M9 8h6M9 12h6" />
        </svg>
      );
    case 'donasi':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case 'lainnya':
    default:
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </svg>
      );
  }
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  icon,
  color,
  size = 'md',
}) => {
  const palette = CATEGORY_COLOR_MAP[color] ?? CATEGORY_COLOR_MAP.slate;
  const containerSize = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-10 h-10 rounded-xl';
  const glyphSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border ${containerSize} ${palette.bg} ${palette.border} ${palette.text}`}
    >
      <CategoryGlyph icon={icon} className={glyphSize} />
    </span>
  );
};
