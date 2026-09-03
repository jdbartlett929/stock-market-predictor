import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Signal Lab | Stock Direction Research",
  description: "A leakage-aware Random Forest stock direction research dashboard.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
