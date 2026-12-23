"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryState } from "nuqs";
import { ConfirmModal } from "@/shared/components/confirm-modal";
import {
  LocationTermsContent,
  PrivacyPolicyContent,
} from "@/shared/components/legal-content";
import { LegalDrawer } from "@/shared/components/legal-drawer";
import { AnimatedToast } from "@/shared/components/toast";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { IS_PUSH_CONFIGURED } from "@/shared/constants/push";
import { useAuth } from "@/shared/hooks/useAuth";
import { useLogout } from "@/shared/hooks/useLogout";
import {
  overlayUrlOptions,
  useOverlayFlag,
} from "@/shared/hooks/useOverlayFlag";
import type { UserResponse } from "@/shared/types/auth";
import { PushToggleRow } from "./push-toggle-row";
import { SettingRow } from "./setting-row";

/**
 * 설정 화면 본문. 로그인 여부(useAuth)에 따라 계정 섹션을 분기한다.
 * 운영 정책 드로워와 로그아웃 모달 모두 열림 상태를 URL에 저장하되,
 * 히스토리에는 쌓지 않는다.
 */
export function SettingList() {
  return (
    <Suspense fallback={<SettingContent isLoading />}>
      <SettingWithOverlays />
    </Suspense>
  );
}

/** URL의 policy·logout을 읽어 드로워와 모달을 함께 그리는 설정 목록. */
function SettingWithOverlays() {
  const router = useRouter();
  // 드로워 열림 상태(개인정보=privacy, 위치약관=location). 문자열이라 공통 옵션을 그대로 쓴다.
  const [policy, setPolicy] = useQueryState("policy", overlayUrlOptions);
  // 로그아웃 모달 열림 상태(공통 훅으로 히스토리 미누적).
  // 모달은 백드롭·Esc·취소로 닫으며 뒤로가기로 닫지 않는다.
  const [logoutOpen, setLogoutOpen] = useOverlayFlag("logout");

  // 헤더와 동일하게 useAuth로 로그인 여부를 판별한다(세션 확인 중 깜빡임 방지).
  const { user: currentUser, isLoggedIn, isLoading } = useAuth();
  const { logout } = useLogout();

  // 로그아웃 후 홈으로 떠나는 동안 붙잡아 둔 사용자. 훅이 사용자 쿼리를 홈 이동보다
  // 먼저 비우므로, 그 사이 비로그인 화면이 깜빡이지 않게 계정 섹션을 그대로 유지한다.
  const [leavingUser, setLeavingUser] = useState<UserResponse | null>(null);
  const user = leavingUser ?? currentUser;
  const showAccount = leavingUser !== null || isLoggedIn;

  // 알림 설정 실패 토스트. 3초 뒤 닫는다.
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLogout = async () => {
    setLeavingUser(currentUser);
    try {
      await logout();
    } catch {
      // 요청이 실패해도 라우트 핸들러가 쿠키를 지우고, 훅이 사용자 쿼리를 비운다.
      // 로그아웃을 못 하는 상태에 갇히지 않도록 그대로 홈으로 보낸다.
    }
    // 뒤로가기로 로그아웃한 설정 화면에 돌아오지 않도록 replace로 이동한다.
    router.replace("/");
  };

  return (
    <>
      <SettingContent
        isLoading={isLoading}
        // 계정 섹션을 보여줄 때만 사용자를 넘긴다(비로그인이면 로그인·회원가입).
        user={showAccount ? user : null}
        onOpenPolicy={setPolicy}
        onOpenLogout={() => setLogoutOpen(true)}
        onPushFail={setToast}
      />

      <AnimatedToast open={!!toast} message={toast ?? ""} variant="error" />

      {/* 로그아웃 모달 */}
      <ConfirmModal
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="로그 아웃"
        description="로그 아웃을 하면 특정 서비스를 사용하실 수 없습니다. 로그아웃 하시겠습니까?"
        confirmLabel="로그아웃"
        onConfirm={handleLogout}
      />

      {/* 운영 정책 드로워 */}
      <LegalDrawer
        open={policy === "privacy"}
        onOpenChange={(open) => setPolicy(open ? "privacy" : null)}
        title="개인 정보 처리 방침"
      >
        <PrivacyPolicyContent />
      </LegalDrawer>
      <LegalDrawer
        open={policy === "location"}
        onOpenChange={(open) => setPolicy(open ? "location" : null)}
        title="위치 정보 서비스 이용 약관"
      >
        <LocationTermsContent />
      </LegalDrawer>
    </>
  );
}

interface SettingContentProps {
  /** 세션 확인 중. 계정 항목을 스켈레톤으로 대체한다. */
  isLoading: boolean;
  /** 로그인한 사용자. 없으면 로그인·회원가입 항목을 보여준다. */
  user?: UserResponse | null;
  /** 오버레이 열기. 정적 HTML(fallback)에서는 아직 동작이 없어 생략한다. */
  onOpenPolicy?: (policy: "privacy" | "location") => void;
  onOpenLogout?: () => void;
  /** 알림 설정을 바꾸지 못했을 때 보여줄 문구를 넘긴다. */
  onPushFail?: (message: string) => void;
}

function SettingContent({
  isLoading,
  user,
  onOpenPolicy,
  onOpenLogout,
  onPushFail,
}: SettingContentProps) {
  return (
    <div className="mt-[25px] flex flex-col gap-8 px-4">
      {/* 계정 */}
      <section className="flex flex-col">
        <h2 className="text-h1 font-[400] text-primary">계정</h2>
        <div className="mt-[18px] flex flex-col" aria-busy={isLoading}>
          {isLoading ? (
            // 세션 확인 중: 로그인 여부를 알 수 없어 항목을 스켈레톤으로 대체한다.
            <>
              <div className="flex min-h-11 items-center">
                <Skeleton className="h-5 w-40" aria-hidden />
              </div>
              <div className="flex min-h-11 items-center">
                <Skeleton className="h-5 w-24" aria-hidden />
              </div>
              <div className="flex min-h-11 items-center">
                <Skeleton className="h-5 w-16" aria-hidden />
              </div>
            </>
          ) : user ? (
            <>
              {/* 로그인한 본인 계정(이메일). 클릭 동작 없는 표시 항목이다. */}
              <p className="flex min-h-11 items-center text-body1 font-[300] [overflow-wrap:anywhere] text-foreground">
                {user.email}
              </p>
              {/* 소셜 계정은 비밀번호가 없어 비밀번호 변경을 지원하지 않는다. */}
              {user.hasPassword && (
                <SettingRow label="비밀번호 변경" href="/password/update" />
              )}
              <SettingRow label="회원 탈퇴" href="/setting/withdraw" />
              <SettingRow label="로그아웃" onClick={onOpenLogout} />
            </>
          ) : (
            <>
              <SettingRow label="로그인" href="/login" />
              <SettingRow label="회원가입" href="/signup" />
            </>
          )}
        </div>
      </section>

      {/* 알림. Firebase 값이 없는 환경에서는 켤 수 없어 숨긴다. */}
      {user && IS_PUSH_CONFIGURED && (
        <section className="flex flex-col">
          <h2 className="text-h1 font-[400] text-primary">알림</h2>
          <div className="mt-[18px] flex flex-col">
            <PushToggleRow
              userId={user.id}
              onFail={(message) => onPushFail?.(message)}
            />
          </div>
        </section>
      )}

      {/* 운영 정책 */}
      <section className="flex flex-col">
        <h2 className="text-h1 font-[400] text-primary">운영 정책</h2>
        <div className="mt-[18px] flex flex-col">
          <SettingRow
            label="개인 정보 처리 방침"
            onClick={() => onOpenPolicy?.("privacy")}
          />
          <SettingRow
            label="위치 정보 서비스 이용 약관"
            onClick={() => onOpenPolicy?.("location")}
          />
        </div>
      </section>
    </div>
  );
}
