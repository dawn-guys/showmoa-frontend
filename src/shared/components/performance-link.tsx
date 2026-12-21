"use client";

import { useRef } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  performanceDetailOptions,
  type PerformancePreview,
} from "@/shared/lib/performance-detail";
import { queryKeys } from "@/shared/lib/query-keys";

/**
 * 손가락이 닿은 뒤 상세를 미리 받기까지 기다리는 시간(ms). 카드 위에서 스크롤을
 * 시작하면 이 안에 pointercancel이 와서, 넘겨 보기만 한 공연은 요청하지 않는다.
 */
const PREFETCH_DELAY_MS = 50;

interface PerformanceLinkProps extends Omit<
  React.ComponentProps<typeof Link>,
  "href" | "prefetch" | "onPointerDown" | "onPointerCancel" | "onClick"
> {
  performanceId: number | string;
  /** 상세 응답을 기다리는 동안 상세 화면에 먼저 보여줄 값 */
  preview?: PerformancePreview;
}

/**
 * 공연 상세로 가는 링크. 공연 카드는 모두 이 컴포넌트로 이동한다.
 *
 * 상세가 바로 뜨도록 세 가지를 미리 준비한다.
 *  - 화면에 보이면 상세 화면의 코드(prefetch). 동적 경로는 기본값으로 두면
 *    요청은 보내면서 화면 코드는 받지 않아, 누른 뒤에 받게 된다.
 *  - 누르는 순간 상세 데이터. 화면 이동을 기다리지 않고 요청한다.
 *  - 카드가 이미 가진 제목·포스터(preview)
 */
export function PerformanceLink({
  performanceId,
  preview,
  ...props
}: PerformanceLinkProps) {
  const queryClient = useQueryClient();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const prefetchDetail = () => {
    void queryClient.prefetchQuery(performanceDetailOptions(performanceId));
  };

  return (
    <Link
      {...props}
      href={`/detail/${performanceId}`}
      prefetch
      onPointerDown={() => {
        timer.current = setTimeout(prefetchDetail, PREFETCH_DELAY_MS);
      }}
      onPointerCancel={() => clearTimeout(timer.current)}
      onClick={() => {
        clearTimeout(timer.current);
        if (preview) {
          queryClient.setQueryData(
            queryKeys.performancePreview.byId(performanceId),
            preview,
          );
        }
        // 짧게 눌렀거나 키보드로 연 경우. 이미 요청했으면 다시 보내지 않는다.
        prefetchDetail();
      }}
    />
  );
}
