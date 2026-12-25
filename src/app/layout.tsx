import type { Metadata } from "next";
import { Providers } from "@/shared/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IAToms", template: "%s · IAToms" },
  description: "Mis apps y juegos",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
