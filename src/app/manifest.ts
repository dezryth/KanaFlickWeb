import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "KanaFlick — 10-key kana typing game",
    short_name: "KanaFlick",
    description:
      "Practice Japanese kana with your flick keyboard, race the 60-kana ranked sprint, and challenge friends with shareable result cards.",
    lang: "en",
    dir: "ltr",
    start_url: "/play?mode=ranked",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#f8f1e5",
    theme_color: "#bb402a",
    categories: ["games", "education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Ranked sprint",
        short_name: "Ranked",
        description: "Race the 60-kana ranked sprint",
        url: "/play?mode=ranked",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "How ranks work",
        short_name: "Ranks",
        description: "See the rank ladder and CPM thresholds",
        url: "/ranks",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
