import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { STALE_TIME } from "@/shared/constants/stale-time";
import { isApiError } from "./api-error";
import { queryKeys } from "./query-keys";

/**
 * 4xx는 다시 보내도 결과가 같으므로 바로 실패시키고, 5xx와 네트워크 오류만
 * 한 번 더 시도한다.
 */
function shouldRetry(failureCount: number, error: Error): boolean {
  if (isApiError(error) && error.status < 500) return false;
  return failureCount < 1;
}

/**
 * 앱 전체가 쓰는 QueryClient. 데이터별 staleTime은 각 훅이 STALE_TIME으로 덮어쓴다.
 *
 * 창 포커스마다 재조회하는 기본 동작은 끈다. 모바일에서는 다른 앱에 갔다 올
 * 때마다 포커스가 바뀐다.
 */
export function createQueryClient(): QueryClient {
  // 화면은 로그인 여부를 캐시된 내 정보로 판단한다. 그 사이 세션이 끝나면 다른
  // API가 먼저 401을 받으므로, 그때 내 정보를 다시 확인해 화면을 비로그인
  // 상태로 맞춘다. useAuth는 401을 에러로 던지지 않아 반복되지 않는다.
  const recheckSession = (error: Error) => {
    if (!isApiError(error) || error.status !== 401) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
  };

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: recheckSession }),
    mutationCache: new MutationCache({ onError: recheckSession }),
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME.default,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
    },
  });

  return queryClient;
}

/**
 * 계정에 따라 응답이 달라지는 쿼리를 비운다. 로그인·로그아웃·탈퇴처럼 사용자가
 * 바뀌는 순간에 부른다.
 *
 * 지우지 않으면 staleTime 동안 이전 계정의 찜 목록과 하트가 다음 사용자에게
 * 보인다. 화면에 떠 있는 쿼리는 비운 뒤 새 계정으로 다시 조회한다.
 */
export function resetUserScopedQueries(queryClient: QueryClient): void {
  const userScopedKeys = [
    queryKeys.home.liked(),
    queryKeys.detail.all(),
    queryKeys.wishlist.all(),
    queryKeys.calendar.all(),
    queryKeys.theatrePerformances.all(),
    queryKeys.notifications.all(),
  ];

  for (const queryKey of userScopedKeys) {
    void queryClient.resetQueries({ queryKey });
  }
}
