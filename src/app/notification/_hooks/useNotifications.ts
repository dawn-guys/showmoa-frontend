import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api";
import { queryKeys } from "@/shared/lib/query-keys";
import type { AppNotification } from "../_types";

/**
 * GET /api/notifications 로 알림함 목록을 조회한다.
 *
 * 페이지네이션 없이 최근 90일 알림을 최신순으로 한 번에 받는다(최대 200개).
 * 날짜별 묶음과 정렬은 group-notifications.ts가 맡는다.
 * 알림함은 로그인 전용 화면(proxy.ts)이라 로그인 여부로 끄지 않는다.
 */
export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications.list(),
    queryFn: ({ signal }) =>
      apiFetch<AppNotification[]>("/api/notifications", { signal }),
  });
}
