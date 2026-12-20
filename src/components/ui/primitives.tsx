"use client";

import React from "react";
import { Loader2 } from "lucide-react";

/* ---------------- BUTTON ---------------- */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] text-[#FAF5EE] font-semibold border border-[#E6D3B8]/30 hover:opacity-95 shadow-sm shadow-[#9333EA]/25",
  secondary:
    "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)]",
  outline:
    "bg-transparent text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-surface)] hover:border-[var(--border-hover)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-white/[0.06] hover:text-[var(--text-primary)]",
  destructive:
    "bg-rose-500/12 text-rose-400 border border-rose-500/25 hover:bg-rose-500/20 hover:border-rose-500/40",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-[10px] gap-1.5",
  md: "h-9 px-4 text-sm rounded-[12px] gap-2",
  lg: "h-11 px-5 text-sm rounded-[12px] gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-heading font-bold tracking-[-0.01em] transition-all duration-150 select-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.99] ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}

/* ---------------- FORM CONTROLS ---------------- */
interface FieldWrapperProps {
  label?: string;
  helper?: string;
  error?: string | null;
  htmlFor?: string;
  children: React.ReactNode;
}

export function FieldWrapper({ label, helper, error, htmlFor, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={htmlFor} className="block type-label text-[#939FB3]">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-rose-400" role="alert">
          {error}
        </p>
      ) : helper ? (
        <p className="text-[11px] text-[#647188]">{helper}</p>
      ) : null}
    </div>
  );
}

const INPUT_BASE =
  "w-full rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-[#A855F7]/20 disabled:opacity-50";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = "", ...props }, ref) {
    return <input ref={ref} className={`h-9 ${INPUT_BASE} ${className}`} {...props} />;
  }
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className = "", ...props }, ref) {
    return <textarea ref={ref} className={`${INPUT_BASE} py-2.5 ${className}`} {...props} />;
  }
);

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = "", children, ...props }, ref) {
    return (
      <select ref={ref} className={`h-9 ${INPUT_BASE} cursor-pointer ${className}`} {...props}>
        {children}
      </select>
    );
  }
);

/* ---------------- BADGE ---------------- */
export type BadgeTone = "neutral" | "accent" | "violet" | "cyan" | "success" | "warning" | "danger";

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral: "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  accent: "bg-[#9333EA]/15 text-[var(--accent-primary)] border-[#A855F7]/30",
  violet: "bg-[#C084FC]/15 text-[var(--accent-lavender)] border-[#C084FC]/30",
  cyan: "bg-[#E6D3B8]/18 text-[var(--accent-cyan)] border-[#D6BFA3]/35",
  success: "bg-[#E6D3B8]/18 text-[var(--accent-cyan)] border-[#D6BFA3]/35",
  warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  danger: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-tech text-[11px] leading-none ${BADGE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ---------------- CARD ---------------- */
export function Card({
  variant = "surface",
  className = "",
  children,
}: {
  variant?: "surface" | "elevated" | "interactive" | "glass";
  className?: string;
  children: React.ReactNode;
}) {
  const cls =
    variant === "elevated"
      ? "aki-surface-elevated"
      : variant === "interactive"
        ? "aki-card"
        : variant === "glass"
          ? "aki-glass-panel"
          : "aki-surface";
  return <div className={`${cls} ${className}`}>{children}</div>;
}

/* ---------------- TABS ---------------- */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className = "",
}: {
  items: Array<{ id: T; label: string; count?: number; icon?: React.ReactNode }>;
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-heading text-xs font-bold tracking-[-0.01em] transition-colors cursor-pointer ${
              active
                ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] font-extrabold shadow-sm"
                : "text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="font-mono-tech text-[10px] text-[#647188]">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- PROGRESS BAR ---------------- */
export function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  label,
}: {
  value: number;
  max?: number;
  tone?: "primary" | "violet" | "cyan";
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  const fill =
    tone === "cyan"
      ? "bg-[#E6D3B8]"
      : tone === "violet"
        ? "bg-[#C084FC]"
        : "bg-[#A855F7]";

  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]"
    >
      <div
        className={`aki-progress-shimmer relative h-full overflow-hidden rounded-full transition-all duration-500 ${fill}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ---------------- EMPTY STATE & SKELETON ---------------- */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="aki-surface flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--accent-primary)]">
          {icon}
        </div>
      )}
      <h3 className="type-card">{title}</h3>
      <p className="mt-1 max-w-md type-support">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "h-24 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-white/[0.05] ${className}`} />;
}

/* ---------------- SHARED PAGE HEADER ---------------- */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-end">
      <div className="space-y-1">
        {eyebrow && <div className="type-meta uppercase tracking-[0.14em] text-[var(--accent-primary)]">{eyebrow}</div>}
        <h1 className="type-page">{title}</h1>
        {description && <p className="max-w-2xl type-support">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
