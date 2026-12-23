"use client";

import { useMutation } from "@tanstack/react-query";
import { usePushUserId } from "@/shared/hooks/usePushUserId";
import { disablePush, enablePush } from "@/shared/lib/push";

// 안내 문구(docs/spec/setting.md · 설정-로그인).
const PERMISSION_DENIED = "브라우저 설정에서 알림을 허용해 주세요";
const FAILED = "알림 설정을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요";

interface UsePushToggleOptions {
  userId: number;
  onFail: (message: string) => void;
}

/** 이 기기의 공연 알림(웹 푸시)을 켜고 끈다. */
export function usePushToggle({ userId, onFail }: UsePushToggleOptions) {
  const isEnabled = usePushUserId() === userId;

  const { mutate, isPending, variables } = useMutation({
    mutationFn: async (next: boolean) => {
      if (!next) return disablePush();

      // 사용자가 누른 직후에 요청해야 하므로(Safari) 다른 비동기 작업보다 먼저 부른다.
      const permission = await Notification.requestPermission();
      if (permission === "denied") onFail(PERMISSION_DENIED);
      // 고르지 않고 닫으면(default) 꺼진 상태로 둔다.
      if (permission === "granted") await enablePush(userId);
    },
    onError: () => onFail(FAILED),
  });

  return {
    /** 처리하는 동안에는 누른 값을 먼저 보여준다. */
    checked: isPending ? variables : isEnabled,
    isPending,
    toggle: mutate,
  };
}
