import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HELOC vs HELOAN — Renovation Loan Modeler",
  description:
    "Model and compare HELOC and Home Equity Loan repayment scenarios with live rate data.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
