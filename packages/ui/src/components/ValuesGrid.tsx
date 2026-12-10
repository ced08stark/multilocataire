import type { ValuesVariant } from "@careers/tenant-schema";
import { cx } from "../cx";
import styles from "./ValuesGrid.module.css";

export interface ValueItem {
  title: string;
  text: string;
}

export interface ValuesGridProps {
  variant: ValuesVariant;
  title: string;
  items: ValueItem[];
}

export function ValuesGrid({ variant, title, items }: ValuesGridProps) {
  return (
    <section className={cx(styles.section, styles[variant])} aria-labelledby="values-title">
      <div className={styles.inner}>
        <h2 id="values-title" className={styles.title}>
          {title}
        </h2>
        <ul className={styles.items}>
          {items.map((item) => (
            <li key={item.title} className={styles.item}>
              <h3 className={styles.itemTitle}>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
