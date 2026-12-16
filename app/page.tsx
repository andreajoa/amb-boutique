import { homeMetadata } from "./country-metadata";
import { renderHomePage } from "./home-page";

// 01/12/2026: layout de fim de ano até 01/01/2027; Valentine's Day de 02/01 a 14/02/2027; home padrão a partir de 15/02/2027.
// Regenera a cada 10 minutos sozinha, sem novo deploy.
export const revalidate = 600;

// hreflang recíproco com as lojas /ca, /uk, /au, /nz.
export const metadata = homeMetadata("US");

export default function Home() {
  return renderHomePage("US");
}
