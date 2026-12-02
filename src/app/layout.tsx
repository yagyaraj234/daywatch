import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Morning review · Daywatch",
  description: "A daily review of service traffic and reliability.",
  icons: { icon: "/daywatch.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
