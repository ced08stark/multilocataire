import type { HeroVariant } from "@careers/tenant-schema";
import { cx } from "../cx";
import { Button } from "./Button";
import styles from "./Hero.module.css";

export interface HeroProps {
  variant: HeroVariant;
  title: string;
  subtitle: string;
  action?: { href: string; label: string };
  /** Visuel de marque affiché par la variante `split` (décoratif). */
  mediaSrc?: string;
}

export function Hero({ variant, title, subtitle, action, mediaSrc }: HeroProps) {
  // Sur un fond de couleur primaire, le bouton passe en `inverse` pour rester visible.
  const buttonVariant = variant === "split" ? "primary" : "inverse";
  return (
    <section className={cx(styles.hero, styles[variant])} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.text}>
          <h1 id="hero-title" className={styles.title}>
            {title}
          </h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {action && (
            <Button href={action.href} variant={buttonVariant}>
              {action.label}
            </Button>
          )}
        </div>
        {variant === "split" && mediaSrc && (
          <div className={styles.media}>
            <img src={mediaSrc} alt="" />
          </div>
        )}
      </div>
    </section>
  );
}
