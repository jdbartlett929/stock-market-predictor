import type { NextConfig } from "next";

const pages = process.env.PROJECT_PAGES === "1";

const nextConfig: NextConfig = {
  ...(pages ? { output: "export", basePath: "/stock-market-predictor", trailingSlash: true } : {}),
  env: { NEXT_PUBLIC_PREDICTION_SNAPSHOT: pages ? "1" : "" },
};

export default nextConfig;
