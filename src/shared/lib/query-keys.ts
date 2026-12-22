import type { TheatreBoundsParams } from "@/app/(tabs)/map/_types";
import type {
  GenreCategory,
  GenreFilterOption,
} from "@/shared/constants/genre";

/** 검색 결과를 구분하는 조건. 하나라도 다르면 다른 검색으로 캐시한다. */
interface SearchPerformancesKey {
  keyword: string;
  genres: GenreCategory[];
  areas: string[];
  districts: string[];
}

/**
 * 쿼리 키를 만드는 유일한 곳. 훅과 무효화 코드는 배열을 직접 쓰지 않는다.
 *
 * all()은 그 묶음 전체에 걸리는 프리픽스다. 조회에는 쓰지 않고 무효화·취소처럼
 * 여러 키를 한 번에 가리킬 때만 쓴다.
 */
export const queryKeys = {
  auth: {
    me: () => ["auth", "me"] as const,
  },
  home: {
    featured: () => ["home", "featured"] as const,
    popularRanking: () => ["home", "popular-ranking"] as const,
    categoryPerformances: (genre: GenreFilterOption) =>
      ["home", "category-performances", genre] as const,
    /**
     * 홈 가로 슬라이드용 첫 페이지. 무한 스크롤 목록(wishlist)과 데이터 모양이
     * 달라, 낙관적 갱신이 섞이지 않도록 키를 나눈다.
     */
    liked: () => ["home", "liked"] as const,
  },
  detail: {
    all: () => ["detail"] as const,
    /** 라우트 파라미터는 문자열, API 응답의 id는 숫자라 여기서 하나로 맞춘다. */
    byId: (id: string | number) => ["detail", String(id)] as const,
  },
  /**
   * 누른 카드가 상세 화면에 넘기는 제목·포스터. 서버에서 조회하지 않고, 계정과도
   * 무관해 detail과 프리픽스를 나눈다.
   */
  performancePreview: {
    byId: (id: string | number) => ["performance-preview", String(id)] as const,
  },
  wishlist: {
    all: () => ["wishlist"] as const,
    list: () => ["wishlist", "list"] as const,
  },
  calendar: {
    all: () => ["calendar"] as const,
    /** @param month yyyy-MM */
    month: (month: string) => ["calendar", month] as const,
  },
  theatres: {
    all: () => ["theatres"] as const,
    /** 지도 마커. 지도 범위마다 따로 캐시한다. */
    inBounds: (bounds: TheatreBoundsParams | null) =>
      ["theatres", bounds] as const,
  },
  theatrePerformances: {
    all: () => ["theatre-performances"] as const,
    byTheatre: (theatreId: number | null) =>
      ["theatre-performances", theatreId] as const,
  },
  search: {
    areas: () => ["search", "areas"] as const,
    performances: (conditions: SearchPerformancesKey) =>
      ["search", "performances", conditions] as const,
  },
  holidays: {
    year: (year: number) => ["holidays", year] as const,
  },
  notifications: {
    all: () => ["notifications"] as const,
    unread: () => ["notifications", "unread"] as const,
    list: () => ["notifications", "list"] as const,
  },
};
