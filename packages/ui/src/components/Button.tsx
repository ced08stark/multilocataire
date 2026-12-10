import type { ReactNode } from "react";
import { cx } from "../cx";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "inverse";

export interface ButtonProps {
  children: ReactNode;
  /** `primary` (par défaut) ; `secondary` (contour) ; `inverse` pour un fond de couleur primaire. */
  variant?: ButtonVariant;
  /** Avec `href`, le bouton est un lien (navigation) ; sans `href`, un vrai <button> (action). */
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
}

export function Button({ children, variant = "primary", href, type = "button", onClick }: ButtonProps) {
  const className = cx(styles.button, styles[variant]);
  if (href !== undefined) {
    return (
      <a className={className} href={href}>
        {children}
      </a>
    );
  }
  return (
    <button className={className} type={type} onClick={onClick}>
      {children}
    </button>
  );
}
