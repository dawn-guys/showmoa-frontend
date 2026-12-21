/**
 * 로그인한 뒤 돌아갈 화면(/login?next=...)을 다룬다. 로그인 화면으로 보내는 쪽과
 * 로그인을 마치는 쪽(로그인 화면, 소셜 로그인 라우트)이 함께 쓴다.
 */

declare global {
  interface Window {
    /** Navigation API. TypeScript 타입에 아직 없어 쓰는 부분만 선언한다. */
    navigation?: {
      readonly currentEntry: NavigationHistoryEntry | null;
      entries(): NavigationHistoryEntry[];
    };
  }
}

/** 로그인 뒤 돌아갈 경로를 담는 쿼리 이름. proxy.ts는 같은 값을 따로 적어 둔다. */
export const LOGIN_NEXT_PARAM = "next";

// 상대 경로를 해석할 때만 쓰는 가짜 출처. 실제로 요청하지 않는다.
const INTERNAL_ORIGIN = "http://internal.invalid";

/**
 * 앱 안의 경로면 그대로, 아니면 null. next는 누구나 링크로 만들 수 있는 값이라
 * 이동에 쓰기 전에 반드시 거친다(오픈 리다이렉트 방지).
 *
 * 문자열 앞부분만 보면 "/\evil.com"이나 "/(탭)/evil.com"처럼 브라우저가 외부
 * 주소로 읽는 값을 놓친다. 브라우저와 같은 규칙(URL)으로 해석한 결과로 판단한다.
 */
export function toSafeNextPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;

  let url: URL;
  try {
    url = new URL(value, INTERNAL_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== INTERNAL_ORIGIN) return null;
  // 로그인 화면으로 되돌아오면 로그인하고도 그 자리에 머문다.
  if (url.pathname === "/login") return null;

  const path = `${url.pathname}${url.search}${url.hash}`;
  // "/.//evil.com"은 같은 출처로 읽히지만 정리하면 "//evil.com"이 된다.
  return path.startsWith("//") ? null : path;
}

/** 로그인 화면 주소. next가 있으면 로그인한 뒤 그 경로로 돌아온다. */
export function loginPath(next: string | null): string {
  return next
    ? `/login?${LOGIN_NEXT_PARAM}=${encodeURIComponent(next)}`
    : "/login";
}

/** 지금 보고 있는 화면의 경로. 브라우저에서만 부른다(이벤트 핸들러). */
export function currentPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}

/**
 * 히스토리에서 바로 앞 화면이 path인지 본다. 브라우저에서만 부른다.
 *
 * Navigation API가 없는 브라우저에서는 false다. 이때는 앞 화면으로 되돌아가는
 * 대신 새로 이동하므로 뒤로가기 한 번이 늘 뿐이다.
 */
export function isPreviousPage(path: string): boolean {
  const { navigation } = window;
  const index = navigation?.currentEntry?.index;
  if (!navigation || index === undefined) return false;

  const previousUrl = navigation.entries()[index - 1]?.url;
  if (!previousUrl) return false;

  const { pathname, search } = new URL(previousUrl);
  return `${pathname}${search}` === path;
}
