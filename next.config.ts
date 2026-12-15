import type { NextConfig } from "next";
const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  // Ship Flenjo's fonts with the cover-image route (app/e/[slug]/cover).
  outputFileTracingIncludes: {
    "/e/[slug]/cover": [
      "./node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff",
      "./node_modules/@fontsource/fraunces/files/fraunces-latin-500-italic.woff",
      "./node_modules/@fontsource/fraunces/files/fraunces-latin-ext-600-normal.woff",
      "./node_modules/@fontsource/manrope/files/manrope-latin-400-normal.woff",
      "./node_modules/@fontsource/manrope/files/manrope-latin-700-normal.woff",
    ],
  },
};
export default config;
