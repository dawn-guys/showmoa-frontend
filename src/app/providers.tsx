"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { useState } from "react";
import { PushSync } from "./_components/push-sync";
import { createQueryClient } from "@/shared/lib/query-client";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <PushSync />
      <NuqsAdapter>
        {/* 여기서 앱 전체를 Suspense로 감싸지 않는다. nuqs의 useQueryState는
            useSearchParams를 써서, 정적 화면을 빌드할 때 가장 가까운 Suspense까지
            HTML에서 빠진다. 전체를 감싸면 HTML이 통째로 비어 JS가 실행될 때까지
            빈 화면이 된다. URL 상태를 읽는 컴포넌트가 각자 로딩 상태를 fallback으로
            둔 경계를 갖고, 경계를 빠뜨리면 프로덕션 빌드가 실패한다. */}
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </NuqsAdapter>
    </QueryClientProvider>
  );
}
