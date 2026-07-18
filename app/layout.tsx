import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yak AI – ICAR NRC on Yak | Himalayan Vet Portal",
  description: "AI-powered RAG assistant for Himalayan yak research, veterinary care, and livestock management — powered by ICAR-NRCY, Dirang, Arunachal Pradesh.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
