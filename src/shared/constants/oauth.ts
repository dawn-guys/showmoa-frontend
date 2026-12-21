import { LOGIN_NEXT_PARAM } from "@/shared/lib/login-next";

/**
 * 소셜 로그인 경로와 실패 표시에 쓰는 값.
 *
 * 로그인 시작 URL은 계약(v3/api-docs)에 없다. 백엔드의 Spring Security 필터
 * 경로라 문서화되지 않고, 실제 동작으로 확인했다.
 * - GET {백엔드}/oauth2/authorization/{provider}?code_challenge={해시} → 구글·카카오로 302
 *   code_challenge가 없으면 로그인 후 code 대신 실패(error_code)로 돌아온다
 * - redirect_uri는 백엔드 자신({백엔드}/login/oauth2/code/{provider})이라
 *   프론트가 정할 값이 없다
 * - 실패하면 {프론트}/oauth/callback?error_code={1회용 코드} 로 되돌아온다.
 *   실패 사유는 GET {백엔드}/api/auth/oauth/error?code={코드} 로 한 번만 조회된다
 *   (백엔드 소스 OAuth2LoginFailureHandler·OAuth2ErrorController로 확인).
 *   이전 백엔드는 ?error=social_login_failed 를 보냈고, 이 경우도 일반 실패로 처리한다.
 */

/** 백엔드에 설정된 provider. naver·apple은 500이라 두 개뿐이다. */
export const OAUTH_PROVIDERS = ["google", "kakao"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

/**
 * 소셜 로그인 시작 라우트. fetch가 아니라 전체 페이지 이동으로 호출한다.
 *
 * @param next 로그인한 뒤 돌아갈 경로. 없으면 홈으로 간다.
 */
export function oauthStartPath(provider: OAuthProvider, next: string | null) {
  const path = `/api/auth/oauth/start/${provider}`;
  return next
    ? `${path}?${LOGIN_NEXT_PARAM}=${encodeURIComponent(next)}`
    : path;
}

/**
 * PKCE verifier를 보관하는 1회용 쿠키 이름. 로그인 시작 라우트가 프론트 도메인에
 * 심고 콜백 라우트가 읽어 코드 교환 요청 바디에 싣는다. 백엔드 도메인 쿠키로는
 * 배포 환경(도메인이 다름)에서 콜백에 실려 오지 않아 프론트가 직접 보관한다.
 */
export const OAUTH_CODE_VERIFIER_COOKIE = "oauth_code_verifier";

/**
 * 로그인한 뒤 돌아갈 경로를 보관하는 1회용 쿠키 이름. 구글·카카오를 거쳐 오는
 * 동안 백엔드가 next를 넘겨주지 않아 프론트가 직접 보관한다.
 */
export const OAUTH_NEXT_COOKIE = "oauth_next";

/** 백엔드가 실패 사유 조회용 1회용 코드를 실어 보내는 콜백 쿼리 이름. */
export const OAUTH_ERROR_CODE_PARAM = "error_code";

/** 실패를 로그인 화면으로 넘길 때 쓰는 쿼리. 값은 백엔드의 errorType을 그대로 쓴다. */
export const OAUTH_ERROR_PARAM = "error";
export const OAUTH_ERROR_VALUE = "social_login_failed";
/** 이메일·비밀번호로 이미 가입된 이메일이라 소셜 로그인이 거부된 경우. */
export const OAUTH_DUPLICATE_EMAIL_VALUE = "duplicate_email";
