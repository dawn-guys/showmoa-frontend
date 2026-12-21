import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * 로그인 여부에 따른 화면 접근 가드.
 *
 * - 로그인이 필요한 화면: 리프레시 토큰 쿠키가 없으면 세션이 없는 것으로 보고
 *   /login으로 보낸다. 가려던 경로를 ?next=로 넘겨 로그인한 뒤 돌아오게 한다.
 * - 비로그인 전용 화면(로그인·회원가입·비밀번호 찾기): 이미 로그인한 상태면
 *   보여줄 이유가 없어 홈으로 보낸다. 비밀번호 변경은 /password/update가 맡는다.
 *
 * accessToken이 아니라 refreshToken으로 판정하는 이유: accessToken은 수명이 짧아
 * 만료된 상태에서도 갱신으로 세션이 이어지는데, 그것까지 로그아웃 처리하면 안 된다.
 *
 * 이것은 UX 게이트이고 보안 경계가 아니다. 실제 차단은 백엔드의 401이다.
 */

// backend.server.ts와 값이 같아야 한다. 프록시는 공용 모듈에 의존하지 않는 것이
// 권장되므로(Next.js 문서) 상수를 여기에 둔다.
const REFRESH_TOKEN_COOKIE = "sm_rt";
// login-next.ts의 LOGIN_NEXT_PARAM과 값이 같아야 한다.
const LOGIN_NEXT_PARAM = "next";

/** 비로그인 사용자만 쓰는 화면. */
const GUEST_ONLY_PATHS = ["/login", "/signup", "/password/find"];

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(REFRESH_TOKEN_COOKIE);
  const { pathname, search } = request.nextUrl;

  if (GUEST_ONLY_PATHS.includes(pathname)) {
    return hasSession
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next();
  }

  if (hasSession) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set(LOGIN_NEXT_PARAM, `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/password/find",
    "/notification",
    "/password/update",
    "/setting/withdraw",
  ],
};
