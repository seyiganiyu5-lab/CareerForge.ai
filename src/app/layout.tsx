import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { SESSION_HINT_HEADER, decodeHint } from "@/lib/auth/session-hint";
import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/i18n/provider";
import { locales, defaultLocale, type Locale } from "@/i18n/config";
import { AuthProvider } from "@/lib/auth/context";
import { UsageProvider } from "@/lib/usage/context";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// Fonts are in the project (src/app/fonts) so building never needs Google Fonts.
// Instrument Sans for the interface, Newsreader for large headlines, Geist Mono for figures.
const ui = localFont({
  variable: "--font-ui",
  src: [
    { path: "./fonts/instrument-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/instrument-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

const display = localFont({
  variable: "--font-display",
  src: [
    { path: "./fonts/newsreader-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/newsreader-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});

const mono = localFont({
  variable: "--font-mono-face",
  src: [
    { path: "./fonts/geist-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/geist-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hassify CV — Build your CV, write cover letters, track applications",
  description: "Create ATS-standard resumes, AI-powered cover letters, analyze job listings, and optimize your entire job application with Hassify.",
  keywords: ["resume builder", "AI resume", "cover letter", "ATS optimization", "ATS standards", "job analysis", "job application", "career platform"],
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  icons: {
    // ?v= changes when the logo does, so browsers fetch the new one instead of a cached copy
    icon: [
      { url: "/logo.svg?v=ink", type: "image/svg+xml" },
      { url: "/brand/hassify-icon-192.png?v=ink", type: "image/png", sizes: "192x192" },
    ],
    apple: "/apple-touch-icon.png?v=ink",
  },
  // Picture shown when a link to the site is shared (WhatsApp, LinkedIn, X...)
  openGraph: {
    type: "website",
    siteName: "Hassify CV",
    title: "Hassify CV — CVs that get read, letters that get replies",
    description: "ATS-ready resumes, AI cover letters and job tracking in one place.",
    images: [{ url: "/brand/og-image.png?v=2", width: 1200, height: 630, alt: "Hassify CV" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hassify CV — CVs that get read, letters that get replies",
    images: ["/brand/og-image.png?v=2"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Render the page in the visitor's saved language so the server HTML
  // matches what the browser shows (no English flash, no hydration errors)
  const saved = (await cookies()).get("cf-locale")?.value;
  const locale: Locale = locales.includes(saved as Locale) ? (saved as Locale) : defaultLocale;
  // Who is signed in (from the proxy), so the header shows the account menu at once
  const sessionHint = decodeHint((await headers()).get(SESSION_HINT_HEADER));

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={`${ui.variable} ${display.variable} ${mono.variable} antialiased bg-background text-foreground font-body`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={true}
        >
          <LocaleProvider initialLocale={locale}>
            <AuthProvider sessionHint={sessionHint}>
              <UsageProvider>
                {children}
                <Toaster />
              </UsageProvider>
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}