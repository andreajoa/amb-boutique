// Endereço canônico único da loja. O Google já indexa e o <link rel="canonical"> já aponta para o www
// (NEXT_PUBLIC_SITE_URL); sitemap, robots, llms.txt e dados estruturados precisam dizer o mesmo host.
export const SITE_URL = "https://www.ambboutique.online";
export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);
