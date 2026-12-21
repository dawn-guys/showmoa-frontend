import { queryOptions } from "@tanstack/react-query";
import type {
  PerformanceListResponse,
  PerformanceResponse,
  PerformanceStatus,
} from "@/app/(tabs)/_types";
import { STALE_TIME } from "@/shared/constants/stale-time";
import { apiFetch } from "@/shared/lib/api";
import { queryKeys } from "@/shared/lib/query-keys";

/**
 * 공연 상세 쿼리(GET /api/performances/{id}). 상세 화면의 조회와 카드의
 * 프리패치가 같은 캐시를 쓰도록 한 곳에서 정의한다.
 */
export function performanceDetailOptions(id: string | number) {
  return queryOptions({
    queryKey: queryKeys.detail.byId(id),
    queryFn: () => apiFetch<PerformanceResponse>(`/api/performances/${id}`),
    staleTime: STALE_TIME.performanceDetail,
  });
}

/**
 * 상세 응답이 오기 전에 먼저 보여줄 값. 누른 카드가 이미 갖고 있는 것만 담는다.
 *
 * 상세 쿼리의 placeholderData로 넣지 않는다. 목록 응답에는 찜 여부·출연진·
 * 상영 시간이 없어, 빈 값으로 채우면 "출연진 없음"처럼 틀린 정보가 보인다.
 * 목록마다 응답 필드가 달라 제목·포스터 말고는 선택이다.
 */
export interface PerformancePreview {
  name: string;
  posterUrl: string;
  theatreName?: string;
  genre?: string | null;
  state?: PerformanceStatus;
  /** 공연 시작일 yyyy-MM-dd. 상태 문구("N월 N일 오픈")에 쓴다. */
  startDate?: string;
}

/** 공연 목록 항목이나 상세 응답에서 미리 보여줄 값만 뽑는다. */
export function toPerformancePreview(
  performance: PerformanceListResponse | PerformanceResponse,
): PerformancePreview {
  return {
    name: performance.name,
    posterUrl: performance.posterUrl,
    theatreName: performance.theatre.name,
    genre: performance.genre,
    state: performance.state,
    startDate: performance.startDate,
  };
}
