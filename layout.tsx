import type { Metadata } from "next";
import "./style.css";

export const metadata: Metadata = {
  title: "aymen CINEMA PLUS",
  description: "مكتبتك الخاصة للأفلام والمسلسلات والأنمي"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
