import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { getAppUrl } from "@/lib/env";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const appUrl = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TECHLURA ExamHub | Anna University B.Tech & Placement Mock Tests",
    template: "%s | TECHLURA ExamHub",
  },
  description:
    "TECHLURA ExamHub is an online examination and placement preparation platform for Anna University B.E./B.Tech. engineering students and school learners (Classes 6–12).",
  keywords: [
    "Anna University engineering exam preparation",
    "B.Tech online mock tests",
    "engineering semester practice tests",
    "engineering question bank",
    "placement preparation online",
    "TECHLURA ExamHub",
  ],
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/techlura-logo.png",
    shortcut: "/techlura-logo.png",
    apple: "/techlura-logo.png",
  },
  openGraph: {
    type: "website",
    url: appUrl,
    siteName: "TECHLURA ExamHub",
    title: "TECHLURA ExamHub | Prepare Smarter. Perform Better.",
    description:
      "Branch-wise Anna University practice tests, semester model examinations, school quizzes (Classes 6–12), and placement prep.",
    images: [
      {
        url: "/techlura-logo.png",
        width: 512,
        height: 512,
        alt: "TECHLURA ExamHub Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "TECHLURA ExamHub | Engineering & School Mock Tests",
    description:
      "Timed mock tests, branch question banks, performance analytics, and placement preparation by TECHLURA.",
    images: ["/techlura-logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased">
        {children}
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
