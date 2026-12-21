const MINUTE = 60 * 1000;

/**
 * 데이터별 staleTime. 이 시간 안에는 화면에 다시 들어와도 캐시를 그대로 쓰고
 * 요청하지 않는다.
 *
 * 공연 데이터는 백엔드가 하루 한 번(04:00) KOPIS와 동기화하므로 몇 분 묵어도
 * 내용이 달라지지 않는다. 사용자의 찜으로 바뀌는 값은 useToggleWishlist가,
 * 계정이 바뀌면 달라지는 값은 resetUserScopedQueries가 시간과 무관하게 갱신한다.
 *
 * 화면에서 쓰지 않는 쿼리는 gcTime(기본 5분)이 지나면 지워진다. 5분보다 긴
 * 값은 그 데이터를 쓰는 화면에 머무는 동안에만 의미가 있다.
 */
export const STALE_TIME = {
  /** 전역 기본값. 찜 목록·캘린더·인기 순위처럼 찜에 따라 바뀌는 데이터. */
  default: MINUTE,
  /** 공연 목록·검색·카테고리. */
  performanceList: 5 * MINUTE,
  /** 로그인 사용자 정보. 로그인·로그아웃·탈퇴는 직접 갱신한다. */
  session: 5 * MINUTE,
  /** 공연 상세, 극장별 공연 목록. */
  performanceDetail: 10 * MINUTE,
  /** 지도에 찍는 극장 위치. */
  theatres: 10 * MINUTE,
  /** 공휴일. 임시공휴일이 생길 수 있어 하루보다 길게 두지 않는다. */
  holidays: 24 * 60 * MINUTE,
  /** 시/도·구/군 목록. 새로고침 전에는 다시 받지 않는다. */
  areas: Infinity,
} as const;
