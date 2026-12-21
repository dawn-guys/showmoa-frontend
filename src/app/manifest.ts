import type { MetadataRoute } from "next";

/**
 * 홈 화면에 추가했을 때의 앱 정보. /manifest.webmanifest로 나가고, Next.js가 모든
 * 화면에 연결한다.
 *
 * 아이콘은 public/favicon.svg의 S 마크로 만들었다. 안드로이드는 maskable을 기기마다
 * 다른 모양(원, 둥근 사각형)으로 잘라 쓰므로, 배경을 끝까지 채우고 마크를 가운데
 * 80% 원 안에 둔 파일을 따로 준다.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "쇼모아",
    short_name: "쇼모아",
    description: "전국 공연과 공연장을 한 곳에서",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    // 앱이 열리는 동안의 배경과 상태 표시줄 색. 앱 배경색(--background)과 같다.
    background_color: "#121212",
    theme_color: "#121212",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
