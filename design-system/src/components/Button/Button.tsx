// Ported from src/components/Button.astro — markup mirrored as JSX.
//
// The pill control: one component, all variants. Renders an <a> when `href` is
// given, a <button> otherwise; any extra attributes pass through.
// House rule from the source app: no trailing arrows in labels.
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import './Button.css';

export type ButtonVariant = 'primary' | 'ghost';

type Common = {
  /** Solid ink pill, or hairline-outlined ghost. */
  variant?: ButtonVariant;
  /** When set the control renders as an anchor instead of a button. */
  href?: string;
  className?: string;
  children?: ReactNode;
};

export type ButtonProps = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common> &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common>;

export function Button({ variant = 'primary', href, className, children, ...rest }: ButtonProps) {
  const cls = ['btn', `btn-${variant}`, className].filter(Boolean).join(' ');

  if (href) {
    return (
      <a className={cls} href={href} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" className={cls} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  );
}

export default Button;
