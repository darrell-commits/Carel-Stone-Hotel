import "./globals.css";
import localFont from "next/font/local";

const serif = localFont({
  src: [
    { path: "../public/fonts/cormorant-garamond-latin-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/cormorant-garamond-latin-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/cormorant-garamond-latin-italic.woff2", weight: "400", style: "italic" },
    { path: "../public/fonts/cormorant-garamond-latin-italic.woff2", weight: "500", style: "italic" },
  ],
  variable: "--f-serif",
  display: "swap",
});
const sans = localFont({
  src: "../public/fonts/dm-sans-latin-variable.woff2",
  weight: "100 1000",
  variable: "--f-sans",
  display: "swap",
});
export const metadata = {
  title: {
    default: "Carel Stone | A considered stay",
    template: "%s | Carel Stone",
  },
  description: "A considered boutique stay shaped by thoughtful design, genuine rest, and warm hospitality.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-scroll-behavior="smooth" className={`${serif.variable} ${sans.variable}`}><body>{children}</body></html>;
}
