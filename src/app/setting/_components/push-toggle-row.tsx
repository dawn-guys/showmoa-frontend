"use client";

import { Switch } from "@base-ui/react/switch";
import { isPushSupported } from "@/shared/lib/push";
import { usePushToggle } from "../_hooks/use-push-toggle";

const DESCRIPTION =
  "찜한 공연이 시작하기 하루 전과 끝나기 3일 전에 이 기기로 알려 드려요";
const UNSUPPORTED = "이 브라우저에서는 알림을 받을 수 없어요";
const UNSUPPORTED_IOS = "홈 화면에 추가한 쇼모아 앱에서 켤 수 있어요";

const LABEL_ID = "push-toggle-label";
const DESCRIPTION_ID = "push-toggle-description";

// iPadOS Safari는 Mac으로 자신을 알리므로 터치 지원으로 구분한다.
function isIos() {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

interface PushToggleRowProps {
  userId: number;
  onFail: (message: string) => void;
}

/**
 * "공연 알림 받기" 스위치. 이 기기의 웹 푸시만 켜고 끄며 알림함에는 영향이 없다.
 * 로그인한 사용자를 확인한 뒤(클라이언트)에만 그리므로 브라우저 기능을 바로 읽는다.
 */
export function PushToggleRow({ userId, onFail }: PushToggleRowProps) {
  const { checked, isPending, toggle } = usePushToggle({ userId, onFail });
  const supported = isPushSupported();
  const unsupportedMessage = isIos() ? UNSUPPORTED_IOS : UNSUPPORTED;

  return (
    <label className="flex min-h-11 items-center justify-between gap-4 py-1">
      <span className="flex flex-col gap-1">
        <span id={LABEL_ID} className="text-body1 font-[300] text-foreground">
          공연 알림 받기
        </span>
        <span
          id={DESCRIPTION_ID}
          className="text-xs break-keep text-muted-foreground"
        >
          {supported ? DESCRIPTION : unsupportedMessage}
        </span>
      </span>
      <Switch.Root
        checked={checked}
        onCheckedChange={(next) => toggle(next)}
        disabled={!supported || isPending}
        aria-labelledby={LABEL_ID}
        aria-describedby={DESCRIPTION_ID}
        className="flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-input transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-primary data-disabled:cursor-default data-disabled:opacity-50"
      >
        <Switch.Thumb className="block size-6 translate-x-0.5 rounded-full bg-white transition-transform data-checked:translate-x-[22px]" />
      </Switch.Root>
    </label>
  );
}
