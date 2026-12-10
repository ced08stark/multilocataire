import type { ReactNode } from "react";
import { fontVariables } from "../fonts";
import "../globals.css";

export default function PreviewLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
