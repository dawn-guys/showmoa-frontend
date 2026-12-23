import { useSyncExternalStore } from "react";
import { getPushUserId, subscribePush } from "@/shared/lib/push";

/** 이 기기에서 웹 푸시를 켠 계정의 id. 꺼져 있으면 null. */
export function usePushUserId() {
  return useSyncExternalStore(subscribePush, getPushUserId, () => null);
}
