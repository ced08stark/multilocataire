import { Atkinson_Hyperlegible, Inter, Merriweather } from "next/font/google";

// Liste fermée de polices (tokens.font.family) : chacune expose --font-<famille>, lue par @careers/ui.
const inter = Inter({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-inter", preload: false, display: "swap" });
const merriweather = Merriweather({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-merriweather", preload: false, display: "swap" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson", preload: false, display: "swap" });

export const fontVariables = [inter.variable, merriweather.variable, atkinson.variable].join(" ");
