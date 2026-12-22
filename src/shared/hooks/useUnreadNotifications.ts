import { useQuery } from "@tanstack/react-query";
import type { UnreadCountResponse } from "@/app/notification/_types";
import { apiFetch } from "@/shared/lib/api";
import { queryKeys } from "@/shared/lib/query-keys";

interface UseUnreadNotificationsOptions {
  /** 비로그인 상태에서는 조회하지 않도록 false로 끈다. 기본값 true. */
  enabled?: boolean;
}

/**
 * GET /api/notifications/unread-count 로 읽지 않은 알림 개수를 조회한다.
 * 헤더 종 아이콘의 알림 점 노출 여부를 판단하는 데 쓴다.
 */
export function useUnreadNotifications({
  enabled = true,
}: UseUnreadNotificationsOptions = {}) {
  const { data: unreadCount = 0 } = useQuery({
    queryKey: queryKeys.notifications.unread(),
    enabled,
    queryFn: ({ signal }) =>
      apiFetch<UnreadCountResponse>("/api/notifications/unread-count", {
        signal,
      }),
    select: (response) => response.count,
  });

  return { unreadCount };
}
