/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit a pure static site (HTML/CSS/JS) into ./out — this is what
  // Azure Static Web Apps serves. No Node server, no middleware, no
  // route handlers.
  output: "export",

  // Azure Static Web Apps has no Next.js image optimizer.
  images: {
    unoptimized: true,
  },

  // Emit /route/index.html instead of /route.html so SWA's static
  // file server resolves clean URLs without extra rewrite rules.
  trailingSlash: true,
};

export default nextConfig;
