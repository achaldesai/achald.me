import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain files in out/, hosted on S3 and CloudFront (see infra/).
  output: "export",
};

export default nextConfig;
