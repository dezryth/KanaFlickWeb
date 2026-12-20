import { execFileSync } from "node:child_process";
import os from "node:os";
import type { NextConfig } from "next";

/**
 * In development, Next.js blocks its dev assets (HMR, chunks) when the page is
 * opened from another origin, such as a LAN IP or a T3 Code preview URL. That
 * leaves the page stuck as static HTML — buttons never hydrate and data never
 * loads. Allow this machine's own network hostnames in addition to localhost.
 */
function allowedDevHosts(): string[] {
  const hosts = new Set<string>();
  const hostname = os.hostname().toLowerCase();
  if (hostname) {
    hosts.add(hostname);
    if (!hostname.includes(".")) hosts.add(`${hostname}.local`);
  }
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) hosts.add(entry.address);
    }
  }
  return [...hosts];
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

function buildVersion() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (sha) return [sha, process.env.VERCEL_DEPLOYMENT_ID].filter(Boolean).join(".");
  if (process.env.VERCEL_DEPLOYMENT_ID) return process.env.VERCEL_DEPLOYMENT_ID;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "local";
  }
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_VERSION: buildVersion() },
  reactStrictMode: true,
  poweredByHeader: false,
  // Lets LAN / preview origins load dev JS so the app hydrates outside localhost.
  allowedDevOrigins: allowedDevHosts(),
  // The OG image routes read the bundled fonts from disk at request time.
  outputFileTracingIncludes: {
    "/*": ["./public/fonts/og/*", "./public/og/*"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
