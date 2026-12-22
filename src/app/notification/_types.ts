// Contract: NotificationResponse, UnreadCountResponse (백엔드 docs/notification-plan.md "프론트와 맞출 것")

/**
 * 알림 종류. 찜한 공연이 내일 시작할 때(START_REMINDER)와 3일 뒤 끝날 때
 * (END_REMINDER) 두 가지뿐이다. 예매 오픈 알림은 없다.
 */
export type NotificationType = "START_REMINDER" | "END_REMINDER";

/**
 * 알림함에 노출되는 알림 한 건. GET /api/notifications 응답 배열의 원소다.
 * 서버가 최근 90일 알림을 최신순으로 최대 200개까지 한 번에 내려준다.
 */
export interface AppNotification {
  id: number;
  type: NotificationType;
  /** 클릭 시 이동할 공연 상세 id (url: /detail/:id) */
  performanceId: number;
  /** 안 읽은 알림에서 주조색으로 강조되는 공연명 부분 */
  performanceName: string;
  /** 공연명 뒤에 이어지는 문구(예: "공연이 내일 시작해요.") */
  message: string;
  /** 읽음 여부. 읽어도 비활성화되지 않고 색상만 달라진다. */
  read: boolean;
  /** 알림 생성 시각(KST 오프셋 포함 ISO 8601). 날짜별 그룹핑 기준이 된다. */
  createdAt: string;
}

/** GET /api/notifications/unread-count 응답. 목록과 같이 최근 90일 안의 알림만 센다. */
export interface UnreadCountResponse {
  count: number;
}
