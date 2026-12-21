import { queryOptions } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api";
import { queryKeys } from "@/shared/lib/query-keys";
import type { WishlistCalendarResponse } from "../_types";

/**
 * 한 달 치 찜 캘린더 쿼리(GET /api/wishlists/calendar). 캘린더 화면, 앞뒤 달
 * 프리패치, 홈 "오늘 나의 공연"이 같은 캐시를 쓰도록 한 곳에서 정의한다.
 *
 * @param month 조회할 달(yyyy-MM). 형식이 어긋나면 서버가 400을 준다.
 */
export function calendarMonthOptions(month: string) {
  return queryOptions({
    queryKey: queryKeys.calendar.month(month),
    queryFn: ({ signal }) =>
      apiFetch<WishlistCalendarResponse[]>("/api/wishlists/calendar", {
        searchParams: { month },
        signal,
      }),
  });
}
