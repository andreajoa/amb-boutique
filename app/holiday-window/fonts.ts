import { Bodoni_Moda, Jost } from "next/font/google";

// Fontes do layout de fim de ano (mesmas da prévia aprovada). Carregadas só nas páginas que as usam.
export const holidayDisplay = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], weight: ["400", "500"], variable: "--font-holiday-display", display: "swap" });
export const holidaySans = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-holiday-sans", display: "swap" });
export const holidayFontClass = `${holidayDisplay.variable} ${holidaySans.variable}`;
