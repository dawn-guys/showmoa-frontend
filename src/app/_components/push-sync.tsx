"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PUSH_RECEIVED_MESSAGE } from "@/shared/constants/push";
import { useAuth } from "@/shared/hooks/useAuth";
import { usePushUserId } from "@/shared/hooks/usePushUserId";
import { syncPush } from "@/shared/lib/push";
import { queryKeys } from "@/shared/lib/query-keys";

const RESYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * 웹 푸시의 화면 밖 일을 맡는다. 그리는 것은 없다.
 *
 * - 푸시가 오면 알림함과 안 읽은 개수를 새로 받는다. 토스트는 띄우지 않는다.
 * - 알림을 켠 기기면 사이트를 열 때마다 토큰을 다시 등록한다. 켜지 않은 기기에서는
 *   내 정보 조회와 Firebase SDK 다운로드가 생기지 않게 컴포넌트를 나눈다.
 */
export function PushSync() {
  const queryClient = useQueryClient();
  const pushUserId = usePushUserId();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type !== PUSH_RECEIVED_MESSAGE) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.all(),
      });
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [queryClient]);

  return pushUserId === null ? null : <DeviceSync />;
}

/** 로그인한 채 열었을 때, 소셜 로그인에서 돌아왔을 때 등록한다. */
function DeviceSync() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (userId === undefined) return;

    let lastSyncedAt = 0;
    const sync = () => {
      lastSyncedAt = Date.now();
      void syncPush(userId);
    };
    // 새로고침 없이 오래 열어 둔 탭·홈 화면 앱도 14일 안에 다시 등록되게 한다.
    const handleVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastSyncedAt >= RESYNC_INTERVAL_MS) sync();
    };

    sync();
    document.addEventListener("visibilitychange", handleVisible);
    return () =>
      document.removeEventListener("visibilitychange", handleVisible);
  }, [userId]);

  return null;
}
