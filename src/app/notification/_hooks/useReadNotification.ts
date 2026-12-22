import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api";
import { queryKeys } from "@/shared/lib/query-keys";
import type { AppNotification, UnreadCountResponse } from "../_types";

/** 되돌리기용 스냅샷. 요청 전 목록과 안 읽은 개수를 그대로 담는다. */
interface ReadNotificationSnapshot {
  list: AppNotification[] | undefined;
  unread: UnreadCountResponse | undefined;
}

/**
 * 알림 한 건 읽음 처리. PATCH /api/notifications/{id}/read (204)
 *
 * 알림 행을 누르면 부른다(docs/spec/notification.md 5번). 전체 읽음(read-all)은
 * 쓰지 않는다. 알림함에 들어오기만 해도 전부 읽으면 새로 온 알림을 색으로
 * 구분할 수 없기 때문이다.
 *
 * 낙관적 업데이트를 쓴다. 누르는 즉시 행을 읽음 색상으로 바꾸고 헤더의 안 읽은
 * 개수를 줄인다. 행을 누르면 곧바로 공연 상세로 넘어가므로, 콜백은 화면이
 * 사라져도 실행되는 useMutation 옵션에 둔다(mutate 두 번째 인자의 콜백은
 * 컴포넌트가 사라지면 불리지 않는다).
 *
 * 실패하면(남의 알림·없는 알림의 404 NOTIFICATION_NOT_FOUND 포함) 되돌리고,
 * 성공·실패와 무관하게 서버 기준으로 다시 맞춘다.
 */
export function useReadNotification() {
  const queryClient = useQueryClient();
  const listKey = queryKeys.notifications.list();
  const unreadKey = queryKeys.notifications.unread();

  const { mutate } = useMutation({
    mutationFn: (notificationId: number) =>
      apiFetch<void>(`/api/notifications/${notificationId}/read`, {
        method: "PATCH",
      }),

    onMutate: async (notificationId): Promise<ReadNotificationSnapshot> => {
      // 진행 중인 재조회가 돌아와 낙관적 값을 덮어쓰지 않도록 먼저 멈춘다.
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: unreadKey }),
      ]);

      const snapshot: ReadNotificationSnapshot = {
        list: queryClient.getQueryData<AppNotification[]>(listKey),
        unread: queryClient.getQueryData<UnreadCountResponse>(unreadKey),
      };

      // 목록에서 안 읽은 상태였을 때만 개수를 줄인다(이미 읽은 알림을 다시 눌러도
      // 개수가 줄지 않게).
      const wasUnread = snapshot.list?.some(
        (notification) =>
          notification.id === notificationId && !notification.read,
      );

      queryClient.setQueryData<AppNotification[]>(listKey, (old) =>
        old?.map((notification) =>
          notification.id === notificationId
            ? { ...notification, read: true }
            : notification,
        ),
      );

      if (wasUnread) {
        queryClient.setQueryData<UnreadCountResponse>(unreadKey, (old) =>
          old ? { count: Math.max(0, old.count - 1) } : old,
        );
      }

      return snapshot;
    },

    onError: (_error, _notificationId, snapshot) => {
      if (!snapshot) return;
      queryClient.setQueryData(listKey, snapshot.list);
      queryClient.setQueryData(unreadKey, snapshot.unread);
    },

    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.all(),
      });
    },
  });

  return {
    /** 안 읽은 알림을 읽음으로 바꾼다. 이미 읽은 알림이면 부르지 않는다. */
    markRead: (notificationId: number) => mutate(notificationId),
  };
}
