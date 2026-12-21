import { useQueryClient } from "@tanstack/react-query";
import type { PerformancePreview } from "@/shared/lib/performance-detail";
import { queryKeys } from "@/shared/lib/query-keys";

/**
 * 누른 카드(PerformanceLink)가 남긴 제목·포스터 등을 꺼낸다. 주소로 바로 들어온
 * 경우처럼 없으면 undefined이고, 화면은 스켈레톤을 보여준다.
 *
 * 이동하기 전에 한 번 저장되고 바뀌지 않으므로 구독하지 않고 읽기만 한다.
 */
export function usePerformancePreview(id: string) {
  const queryClient = useQueryClient();

  return queryClient.getQueryData<PerformancePreview>(
    queryKeys.performancePreview.byId(id),
  );
}
