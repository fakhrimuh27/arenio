import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARENIO — Katalog Sepatu Pria UMKM",
  description:
    "Katalog produk UMKM sepatu pria ARENIO. Desain minimalis, modern, dan elegan dengan penyimpanan database PostgreSQL.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen bg-white text-[#14171C] antialiased selection:bg-[#6E4226] selection:text-white">
        {children}
      </body>
    </html>
  );
}
