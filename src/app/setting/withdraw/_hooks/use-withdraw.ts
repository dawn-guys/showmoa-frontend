"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api";
import { hasErrorType } from "@/shared/lib/api-error";
import { resetUserScopedQueries } from "@/shared/lib/query-client";
import { queryKeys } from "@/shared/lib/query-keys";

/**
 * 회원 탈퇴 요청 계층.
 *
 * DELETE /api/users/me를 호출한다(계약: body { password }, 성공 200).
 * 일반 계정은 본인 확인용 현재 비밀번호를 담고, 비밀번호 불일치 등 실패는
 * ApiError로 올라가 화면이 토스트로 안내한다. 소셜 계정은 비밀번호 없이 빈
 * 바디를 보내며, 백엔드가 직전 이메일 인증(purpose WITHDRAWAL) 통과 여부로
 * 본인을 확인한다. 인증이 없으면 400 email-not-verified가 온다.
 *
 * 성공하면 계정이 사라지므로 로그아웃과 동일하게 현재 사용자와 사용자별
 * 캐시를 비운다.
 * 남은 httpOnly 쿠키 정리는 화면이 로그아웃 라우트로 처리한다.
 *
 * 비밀번호를 5번 틀리면 429 withdrawal-locked가 오고 백엔드가 이 계정의 세션을
 * 끊는다. 401이 아니라 전역 처리(query-client.ts)에 걸리지 않으므로 여기서 내
 * 정보를 다시 확인한다.
 */
export function useWithdraw() {
  const queryClient = useQueryClient();

  const withdraw = useMutation({
    // password가 없으면 JSON 직렬화에서 빠져 빈 바디({})가 된다(소셜 계정).
    mutationFn: (password?: string) =>
      apiFetch<void>("/api/users/me", { method: "DELETE", body: { password } }),
    onSuccess: async () => {
      queryClient.setQueryData(queryKeys.auth.me(), null);
      resetUserScopedQueries(queryClient);
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
    onError: (error) => {
      if (!hasErrorType(error, "withdrawal-locked")) return;
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });

  return {
    withdraw: withdraw.mutateAsync,
    isWithdrawing: withdraw.isPending,
    isWithdrawn: withdraw.isSuccess,
  };
}
