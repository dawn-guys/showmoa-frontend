import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // 공연 포스터(KOPIS). 백엔드가 http URL로 내려준다.
      { protocol: "http", hostname: "www.kopis.or.kr" },
    ],
  },
};

export default nextConfig;
