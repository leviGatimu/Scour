import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'teal' | 'quiet' | 'danger';
type Size = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60';
const sizes: Record<Size, string> = {
  md: 'min-h-11 px-[18px] py-2.5 text-[13px]',
  // Still a 40px target: workspace rows put several of these side by side.
  sm: 'min-h-10 px-3 py-1.5 text-xs',
};
const variants: Record<Variant, string> = {
  // Coral uses dark text: white on coral fails contrast (MASTER.md).
  primary: 'border-coral bg-coral text-on-coral hover:border-coral-hover hover:bg-coral-hover',
  secondary: 'border-line bg-field text-ink hover:border-field-line hover:bg-soft',
  teal: 'border-teal bg-teal text-white hover:bg-teal-dark',
  quiet: 'border-transparent bg-transparent text-teal-dark hover:bg-soft',
  danger: 'border-[#e8b8ae] bg-field text-stop-ink hover:bg-stop-bg',
};

export function buttonClass(variant: Variant = 'secondary', extra = '', size: Size = 'md') {
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, className, size)} {...props} />;
}

export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, className, size)} {...props}>
      {children}
    </Link>
  );
}
