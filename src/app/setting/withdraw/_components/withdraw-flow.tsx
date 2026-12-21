"use client";

import * as React from "react";
import { AppBar } from "@/app/_components/app-bar";
import { GuestGate } from "@/shared/components/guest-gate";
import { LoadingSpinner } from "@/shared/components/loading-spinner";
import { AnimatedToast } from "@/shared/components/toast";
import { useAuth } from "@/shared/hooks/useAuth";
import type { UserResponse } from "@/shared/types/auth";
import { useWithdraw } from "../_hooks/use-withdraw";
import { SocialWithdrawForm } from "./social-withdraw-form";
import { WithdrawForm } from "./withdraw-form";

const TOAST_ID = "withdraw-error-toast";

/**
 * 회원 탈퇴 분기. 현재 계정의 hasPassword(GET /api/users/me)로 나눈다.
 * 비밀번호가 있는 일반 계정은 비밀번호 확인, 소셜 계정(google·kakao)은 이메일
 * 인증으로 본인을 확인한다.
 *
 * 비밀번호를 5번 틀리면 백엔드가 세션을 끊어 폼이 로그인 유도 화면으로 바뀐다.
 * 이유를 알리는 토스트가 폼과 함께 사라지지 않도록 토스트는 여기서 띄운다.
 */
export function WithdrawFlow() {
  const { user, isLoading } = useAuth();
  const { withdraw, isWithdrawing, isWithdrawn } = useWithdraw();
  const [toast, setToast] = React.useState<string | null>(null);

  // 토스트는 잠시 후 자동으로 사라진다(비밀번호 재설정 화면과 동일).
  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // 처음 확정된 계정. 탈퇴에 성공하면 홈으로 떠나기 전에 사용자 쿼리가 먼저
  // 비워지는데, 그 사이 다른 화면이 깜빡이지 않도록 탈퇴하는 동안만 붙잡아 둔다.
  // 그 밖에 사용자가 비면 세션이 끊긴 것이다.
  const [account, setAccount] = React.useState<UserResponse | null>(null);
  if (user && account === null) setAccount(user);
  const current = user ?? (isWithdrawing || isWithdrawn ? account : null);

  // proxy.ts가 비로그인 접근을 막지만, 리프레시 쿠키가 있는데 갱신이 실패하면
  // 가드를 통과한 뒤 여기로 온다.
  const isSignedOut = !current && !isLoading;

  return (
    <>
      <AnimatedToast
        open={!!toast}
        message={toast ?? ""}
        variant="error"
        id={TOAST_ID}
      />
      {isSignedOut ? (
        // 제목(h1)은 GuestGate가 들고 있어 앱바를 두지 않는다.
        <main className="flex min-h-dvh flex-col items-center justify-center pb-safe">
          <GuestGate srHeading="회원 탈퇴" />
        </main>
      ) : (
        <div className="flex min-h-dvh flex-col pb-safe">
          <AppBar title="회원 탈퇴" />
          <main className="flex flex-1 flex-col">
            {/* 계정 유형을 알아야 화면을 고를 수 있어 세션 확인이 끝날 때까지
                기다린다(docs/spec/common-ui.md · 로딩 스피너). */}
            {!current ? (
              <div className="flex flex-1 items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : current.hasPassword ? (
              <WithdrawForm
                withdraw={withdraw}
                isWithdrawing={isWithdrawing}
                onFail={setToast}
                errorToastId={toast ? TOAST_ID : undefined}
              />
            ) : (
              <SocialWithdrawForm email={current.email} withdraw={withdraw} />
            )}
          </main>
        </div>
      )}
    </>
  );
}
