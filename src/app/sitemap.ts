import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kanaflick.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${siteUrl}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/play`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/ranks`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/install`, lastModified, changeFrequency: "monthly", priority: 0.7 },
  ];
}
