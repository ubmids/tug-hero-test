import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tug hero test (demo copy)",
  description: "A runnable copy of the tughq.com hero, with both versions behind a Flagsmith flag.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
