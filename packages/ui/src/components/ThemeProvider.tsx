import type { CSSProperties, ReactNode } from "react";
import type { TenantTokens } from "@careers/tenant-schema";
import { tokensToCssVariables } from "../theme";
import styles from "./ThemeProvider.module.css";

export interface ThemeProviderProps {
  /** Tokens validés de l'organisation (tenant.json → tokens). */
  tokens: TenantTokens;
  children: ReactNode;
}

/** Pose les variables CSS de l'organisation sur son élément racine : tout ce qu'il contient en hérite. */
export function ThemeProvider({ tokens, children }: ThemeProviderProps) {
  return (
    <div className={styles.root} style={tokensToCssVariables(tokens) as CSSProperties} data-theme-root="">
      {children}
    </div>
  );
}

/** Texte lu par les lecteurs d'écran mais masqué à l'écran. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className={styles.visuallyHidden}>{children}</span>;
}
