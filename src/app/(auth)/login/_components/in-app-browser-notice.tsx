"use client";

import * as React from "react";
import { cn } from "cn";
import { copyText } from "@/shared/lib/copy-text";
import {
  externalBrowserUrl,
  inAppBrowserName,
} from "@/shared/lib/in-app-browser";
import { loginPath } from "@/shared/lib/login-next";

interface InAppBrowserNoticeProps {
  /** 로그인한 뒤 돌아갈 경로. 다른 브라우저에서 로그인해도 그 화면으로 간다. */
  next: string | null;
  /** 주소 복사를 마쳤을 때. 성공 여부를 넘긴다. */
  onCopy: (ok: boolean) => void;
  className?: string;
}

const ACTION_CLASS =
  "flex h-11 flex-1 items-center justify-center rounded-sm bg-secondary text-sm font-medium text-foreground outline-none hover:cursor-pointer focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px";

// User-Agent는 바뀌지 않으므로 구독할 것이 없다.
const subscribe = () => () => {};

/**
 * 카카오톡 같은 인앱 브라우저에서만 보이는 Google 로그인 안내. 실제로 막히는지는 앱과
 * 버전마다 달라 Google 버튼은 그대로 두고, 막혔을 때 빠져나갈 길을 알려준다.
 */
export function InAppBrowserNotice({
  next,
  onCopy,
  className,
}: InAppBrowserNoticeProps) {
  // 서버는 null로 그려, 하이드레이션 뒤 브라우저에서만 판별한다.
  const userAgent = React.useSyncExternalStore(
    subscribe,
    () => navigator.userAgent,
    () => null,
  );
  const appName = userAgent && inAppBrowserName(userAgent);
  if (!appName) return null;

  const url = `${window.location.origin}${loginPath(next)}`;
  const openUrl = externalBrowserUrl(userAgent, url);

  return (
    <section
      aria-label="Google 로그인 안내"
      className={cn("rounded-sm border border-border p-3", className)}
    >
      <p className="text-body2 font-medium text-foreground">
        {appName}에서는 Google 로그인이 안 될 수 있어요
      </p>
      <p className="mt-0.5 text-body3 text-foreground/70">
        {openUrl
          ? "안 되면 다른 브라우저에서 열어 주세요"
          : "안 되면 주소를 복사해 Safari에서 열어 주세요"}
      </p>
      <div className="mt-3 flex gap-2">
        {openUrl && (
          <a href={openUrl} className={ACTION_CLASS}>
            브라우저에서 열기
          </a>
        )}
        <button
          type="button"
          onClick={async () => onCopy(await copyText(url))}
          className={ACTION_CLASS}
        >
          주소 복사하기
        </button>
      </div>
    </section>
  );
}
