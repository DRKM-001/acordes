import type { Metadata, Viewport } from "next";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { SwRegister } from "@/components/sw-register";
import { TzCookie } from "@/components/tz-cookie";
import { Toaster } from "@/components/toast";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { LocaleProvider } from "@/lib/i18n/client";
import { getLocale } from "@/lib/i18n/server";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "acordes — acordes y listas de canciones para tu equipo de alabanza",
    template: "%s · acordes",
  },
  description:
    "Letras con acordes, transposición al instante y listas para tocar en vivo. Un lugar compartido para el equipo de alabanza, la célula o la banda. Song chords, transposition and set lists for worship teams.",
  applicationName: "acordes",
  keywords: [
    "acordes",
    "letras con acordes",
    "alabanza",
    "adoración",
    "set list",
    "chord sheets",
    "worship chords",
    "transposición",
    "canciones cristianas",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "acordes",
    title: "acordes",
    description: "Song chords & set lists, in one place.",
    images: [
      {
        url: "/brand/social/og-dark.png",
        width: 1200,
        height: 630,
        alt: "acordes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "acordes",
    description: "Song chords & set lists, in one place.",
    images: ["/brand/social/og-dark.png"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "acordes",
  },
  icons: {
    icon: [
      { url: "/brand/favicon/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/favicon/favicon.ico", sizes: "48x48" },
    ],
    apple: "/brand/favicon/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Let the on-screen keyboard resize the layout instead of overlaying it; stops iOS jumping the page while typing.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0c" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
      {process.env.NEXT_PUBLIC_GTM_ID && (
        <GoogleTagManager gtmId={process.env.NEXT_PUBLIC_GTM_ID} />
      )}
      <body className="min-h-dvh">
        {/* The build keeps function names via a __name() helper that inline
            scripts (the theme script) can't see; define it before they run. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "window.__name=window.__name||function(f){return f};",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "acordes",
              url: SITE_URL,
              applicationCategory: "MusicApplication",
              operatingSystem: "Web",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              inLanguage: ["es", "en"],
              description:
                "Letras con acordes, transposición y listas para tocar en vivo, para equipos de alabanza y células.",
              potentialAction: {
                "@type": "SearchAction",
                target: `${SITE_URL}/?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <SwRegister />
          <TzCookie />
          <Toaster />
          <LocaleProvider locale={locale}>{children}</LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
