import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EARTH//LIVE — Global Disaster Monitor",
  description: "Interactive 3D globe visualizing real-time natural disasters.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
