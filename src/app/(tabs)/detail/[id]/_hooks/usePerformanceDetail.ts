import { useQuery } from "@tanstack/react-query";
import { performanceDetailOptions } from "@/shared/lib/performance-detail";

/**
 * id에 해당하는 공연 상세 정보를 조회한다(GET /api/performances/{id}).
 * 인증은 선택이며, 비로그인이면 isWished가 항상 false로 내려온다.
 * 카드를 눌러 들어오면 PerformanceLink가 먼저 보낸 요청을 이어받는다.
 */
export function usePerformanceDetail(id: string) {
  return useQuery(performanceDetailOptions(id));
}
