"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sessionFetch } from "@/shared/lib/api";
import { syncPush } from "@/shared/lib/push";
import { resetUserScopedQueries } from "@/shared/lib/query-client";
import { queryKeys } from "@/shared/lib/query-keys";
import type { LoginRequest, UserResponse } from "@/shared/types/auth";

/**
 * 로그인 요청 계층. 로그인 화면과 회원가입 완료 화면(자동 로그인)이 함께 쓴다.
 *
 * 토큰은 응답 본문으로 오지 않는다. 전용 라우트 핸들러(/api/auth/login)가
 * 백엔드의 TokenResponse를 httpOnly 쿠키에 심고 204만 돌려주므로, 성공하면
 * 현재 사용자 쿼리를 무효화해 화면을 로그인 상태로 바꾼다. 비로그인으로 받아 둔
 * 상세(isWished=false) 같은 사용자별 캐시도 함께 비운다.
 */
export function useLogin() {
  const queryClient = useQueryClient();

  const login = useMutation({
    mutationFn: (body: LoginRequest) =>
      sessionFetch("/api/auth/login", { body }),
    onSuccess: async () => {
      resetUserScopedQueries(queryClient);
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });

      // 세션이 끊긴 줄 모르던 화면에서 같은 계정으로 다시 로그인하면 사용자 id가 그대로라
      // PushSync가 다시 등록하지 않는다. 서버는 로그인 전에 등록된 토큰을 버리므로 여기서도
      // 등록한다.
      const user = queryClient.getQueryData<UserResponse | null>(
        queryKeys.auth.me(),
      );
      if (user) void syncPush(user.id);
    },
  });

  return { login: login.mutateAsync, isLoggingIn: login.isPending };
}
