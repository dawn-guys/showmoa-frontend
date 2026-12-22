"use client";

import { useNotifications } from "../_hooks/useNotifications";
import { useReadNotification } from "../_hooks/useReadNotification";
import { groupNotificationsByDay } from "../_lib/group-notifications";
import { NotificationItem } from "./notification-item";
import { NotificationSkeleton } from "./notification-skeleton";

/**
 * 빈 상태·조회 실패 문구 자리. 앱바(h-17 = 4.25rem) 아래 남은 영역의 가운데에
 * 둔다(찜 목록 빈 상태와 같은 결).
 */
const NOTICE_CLASS_NAME =
  "flex min-h-[calc(100dvh-4.25rem)] items-center justify-center px-4 text-center text-4.5 text-muted-foreground";

/**
 * 알림함 본문. 로딩 중에는 스켈레톤을, 조회에 실패하거나 알림이 없으면 안내
 * 문구를, 그 밖에는 날짜별로 묶은 알림 목록을 렌더한다.
 */
export function NotificationList() {
  const { data: notifications, isPending, isError } = useNotifications();
  const { markRead } = useReadNotification();

  if (isPending) return <NotificationSkeleton />;

  if (isError) {
    return (
      <p role="alert" className={NOTICE_CLASS_NAME}>
        알림을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요
      </p>
    );
  }

  if (notifications.length === 0) {
    return <p className={NOTICE_CLASS_NAME}>받은 알림이 없습니다</p>;
  }

  const groups = groupNotificationsByDay(notifications);

  return (
    <div className="flex flex-col gap-6 px-4 pt-2">
      {groups.map((group) => (
        <section
          key={group.daysAgo}
          aria-labelledby={`noti-group-${group.daysAgo}`}
        >
          <h2
            id={`noti-group-${group.daysAgo}`}
            className="text-body1 font-medium text-foreground"
          >
            {group.label}
          </h2>
          <ul className="mt-1">
            {group.items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onRead={markRead}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
