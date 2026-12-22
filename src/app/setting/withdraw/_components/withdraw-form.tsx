"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { PasswordField } from "@/shared/components/password-field";
import { CtaButton } from "@/shared/components/cta-button";
import { ConfirmModal } from "@/shared/components/confirm-modal";
import { useOverlayFlag } from "@/shared/hooks/useOverlayFlag";
import { useLogout } from "@/shared/hooks/useLogout";
import { isApiError } from "@/shared/lib/api-error";

// 안내 문구(docs/spec/setting.md · 회원 탈퇴-일반 계정).
const MAIN = "본인 확인을 위해 비밀번호를 입력해 주세요";
const SUB = "회원 탈퇴를 위해 현재 사용 중인 비밀번호를 입력해 주세요";
// 비밀번호 인풋 placeholder는 로그인 화면과 동일한 기존 문구를 재사용한다.
const PASSWORD_PLACEHOLDER = "비밀번호를 작성해 주세요";
const CTA = "회원 탈퇴";

// 탈퇴 확인 모달(Figma node 814-3702). 본문·버튼 문구는 요청값 그대로.
// 제목은 피그마에서 확인되지 않아 화면·버튼과 맞춰 임시로 "회원 탈퇴"를 쓴다.
// 소셜 계정 탈퇴(SocialWithdrawForm)도 같은 모달을 쓴다.
export const MODAL_TITLE = "회원 탈퇴";
export const MODAL_DESCRIPTION =
  "탈퇴 시 계정 정보 및 서비스 이용 기록이 모두 삭제되며 복구할 수 없습니다. 소셜 로그인의 경우 연동이 해제됩니다.";
export const MODAL_CONFIRM = "회원 탈퇴";

// 비밀번호 불일치 토스트. n은 백엔드가 센 실패 횟수로 치환한다.
const failMessage = (n: number) =>
  `5회 중 ${n}번을 실패 하셨습니다. 비밀번호를 확인해 주세요`;
// 5번 틀려 잠겼거나(429) 서버 오류처럼 비밀번호와 무관한 실패.
const RETRY_LATER = "잠시 후 다시 시도해 주세요";

interface WithdrawFormProps {
  withdraw: (password: string) => Promise<void>;
  isWithdrawing: boolean;
  /** 요청 실패를 알린다. 토스트는 WithdrawFlow가 띄운다. */
  onFail: (message: string) => void;
  /** 실패 토스트가 떠 있는 동안 인풋과 aria-describedby로 연결할 id. */
  errorToastId?: string;
}

/**
 * 회원 탈퇴 폼(일반 계정). 비밀번호 입력 → "회원 탈퇴" CTA로 확인 모달을 띄우고, 모달에서
 * 한 번 더 확정해야 탈퇴 요청이 나간다. 응답이 실패(비밀번호 불일치 등)면 인풋
 * 테두리를 에러색으로 바꾸고 토스트로 알린다(docs/spec/common-ui.md · 인풋 3, 토스트).
 *
 * 실패 횟수는 화면에서 세지 않고 응답의 attemptCount를 쓴다. 백엔드가 5분 동안
 * 이어서 세므로, 화면을 나갔다 오거나 다른 기기에서 틀린 횟수도 맞아야 한다.
 */
export function WithdrawForm({
  withdraw,
  isWithdrawing,
  onFail,
  errorToastId,
}: WithdrawFormProps) {
  const router = useRouter();
  const { logout } = useLogout();
  // 확인 모달 열림 상태를 URL에 저장하되 히스토리에는 쌓지 않는다.
  // 모달은 백드롭·Esc·취소로 닫으며 뒤로가기로 닫지 않는다(mobile.md).
  const [confirmOpen, setConfirmOpen] = useOverlayFlag("confirm");

  const [password, setPassword] = React.useState("");
  // 요청 실패 시 인풋 테두리에 에러색을 넣는다. 값을 고치면 걷어낸다.
  const [submitFailed, setSubmitFailed] = React.useState(false);
  // 탈퇴 성공 후 쿠키 정리·이동이 끝날 때까지 CTA 로딩을 이어 둔다.
  const [isFinishing, setIsFinishing] = React.useState(false);

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    // 값을 고치면 직전 요청 실패 테두리를 즉시 걷어낸다.
    if (submitFailed) setSubmitFailed(false);
  };

  // CTA 클릭: 바로 탈퇴하지 않고 확인 모달을 먼저 띄운다.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setConfirmOpen(true);
  };

  // 모달에서 한 번 더 확정했을 때 실제 탈퇴 요청을 보낸다.
  const handleConfirm = async () => {
    setSubmitFailed(false);
    try {
      await withdraw(password);
    } catch (error) {
      // 세션이 끊긴 경우(401)는 WithdrawFlow가 로그인 유도 화면으로 바꾼다.
      if (isApiError(error) && error.status === 401) return;

      const attemptCount = isApiError(error) ? error.attemptCount : null;
      setSubmitFailed(true);
      onFail(attemptCount === null ? RETRY_LATER : failMessage(attemptCount));
      return;
    }

    // 탈퇴 성공: 남은 httpOnly 쿠키를 지운 뒤 홈으로 보낸다. 성공 후 화면 스펙이
    // 없어 홈으로 보낸다(로그아웃과 동일한 귀착점).
    setIsFinishing(true);
    try {
      await logout();
    } catch {
      // 쿠키는 로그아웃 라우트가 요청 실패와 무관하게 지운다. 다음 조회에서
      // 서버 기준(비로그인)으로 맞춰지므로 여기서는 그대로 이동한다.
    }
    router.replace("/");
  };

  return (
    <>
      <div className="flex flex-1 flex-col px-4 pt-4 pb-5">
        <h2 className="text-h1 text-foreground">{MAIN}</h2>
        <p className="mt-2.5 text-sm font-medium break-keep text-muted-foreground">
          {SUB}
        </p>
        <form
          onSubmit={handleSubmit}
          className="mt-10 flex flex-1 flex-col"
          noValidate
        >
          <PasswordField
            label="비밀번호"
            hideLabel
            autoComplete="current-password"
            enterKeyHint="done"
            placeholder={PASSWORD_PLACEHOLDER}
            value={password}
            onChange={handlePasswordChange}
            // 요청 실패 시 에러 테두리 + 토스트와 연결(문구는 토스트가 안내).
            aria-invalid={submitFailed || undefined}
            aria-describedby={submitFailed ? errorToastId : undefined}
          />
          <CtaButton
            type="submit"
            disabled={!password}
            isLoading={isWithdrawing || isFinishing}
            className={cn(
              "mt-auto text-foreground",
              password ? "hover:cursor-pointer" : "cursor-not-allowed",
            )}
          >
            {CTA}
          </CtaButton>
        </form>
      </div>

      {/* 탈퇴 확인 모달: 확정해야 실제 탈퇴 요청이 나간다. */}
      <ConfirmModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={MODAL_TITLE}
        description={MODAL_DESCRIPTION}
        confirmLabel={MODAL_CONFIRM}
        onConfirm={handleConfirm}
      />
    </>
  );
}
