import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/noto-sans-jp";
import "./globals.css";
import { PwaProvider } from "@/components/pwa/PwaProvider";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kanaflick.com";

const title = "KanaFlick — Type kana. Chase the sun.";
const description =
  "KanaFlick is a free 10-key kana typing game for Japanese learners. Type with your own flick keyboard or IME, race a 60-kana ranked sprint, earn S rank, and challenge friends with shareable result cards.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s · KanaFlick",
  },
  description,
  applicationName: "KanaFlick",
  keywords: [
    "KanaFlick",
    "kana typing",
    "Japanese typing game",
    "flick keyboard",
    "10-key Japanese",
    "hiragana practice",
    "katakana practice",
    "Japanese learner",
    "typing speed test",
    "CPM",
  ],
  authors: [{ name: "KanaFlick" }],
  creator: "KanaFlick",
  publisher: "KanaFlick",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "KanaFlick",
    locale: "en_US",
    url: "/",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  appleWebApp: {
    capable: true,
    title: "KanaFlick",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#bb402a",
  colorScheme: "light",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
