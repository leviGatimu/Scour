import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'teal' | 'quiet';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-[18px] py-2.5 text-[13px] font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60';
const variants: Record<Variant, string> = {
  // Coral uses dark text: white on coral fails contrast (MASTER.md).
  primary: 'border-coral bg-coral text-on-coral hover:border-coral-hover hover:bg-coral-hover',
  secondary: 'border-line bg-surface text-ink hover:bg-soft',
  teal: 'border-teal bg-teal text-white hover:bg-teal-dark',
  quiet: 'border-transparent bg-transparent text-teal-dark hover:bg-soft',
};

export function buttonClass(variant: Variant = 'secondary', extra = '') {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  variant = 'secondary',
  className = '',
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, className)} {...props}>
      {children}
    </Link>
  );
}
