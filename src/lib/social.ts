/** Share-intent URLs. Kept framework-free so they can be unit-tested. */

export interface SocialTarget {
  id: "x" | "line" | "facebook" | "whatsapp";
  label: string;
  href: string;
}

export function buildSocialTargets(url: string, text: string): SocialTarget[] {
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  return [
    {
      id: "x",
      label: "Share on X",
      href: `https://x.com/intent/post?text=${encodedText}&url=${encodedUrl}`,
    },
    {
      id: "line",
      label: "Share on LINE",
      href: `https://social-plugins.line.me/lineit/share?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      id: "facebook",
      label: "Share on Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
    },
    {
      id: "whatsapp",
      label: "Share on WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    },
  ];
}
