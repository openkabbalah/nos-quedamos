import type { NextConfig } from "next"
const config: NextConfig = {
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
}
export default config
