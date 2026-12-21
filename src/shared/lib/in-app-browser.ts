/**
 * 인앱 브라우저(다른 앱 안에서 열린 웹 화면)를 다룬다. 구글은 이런 화면에서 로그인을
 * 막는 정책이 있어, 로그인 화면이 안내와 함께 다른 브라우저로 여는 길을 보여준다.
 *
 * User-Agent로 짐작하는 것이라 틀릴 수 있고, 앱마다 막히는지도 다르다. 그래서 이
 * 값으로 기능을 막지 않고 안내에만 쓴다.
 */

const IN_APP_BROWSERS: { name: string; pattern: RegExp }[] = [
  { name: "카카오톡", pattern: /KAKAOTALK/i },
  { name: "인스타그램", pattern: /Instagram/ },
  { name: "페이스북", pattern: /FBAN|FBAV|FB_IAB/ },
  { name: "네이버 앱", pattern: /NAVER\(inapp/i },
  { name: "라인", pattern: /\bLine\// },
  { name: "에브리타임", pattern: /everytimeApp/i },
];

// 안드로이드 웹뷰는 앱 이름을 밝히지 않아도 "; wv)"가 붙는다. iOS에는 이런 표시가
// 없고, 홈 화면에 추가한 웹 앱도 같은 모양이라 목록에 있는 앱만 판별한다.
const ANDROID_WEBVIEW = /; wv\)/;

/** 인앱 브라우저면 안내에 쓸 앱 이름, 아니면 null. */
export function inAppBrowserName(userAgent: string): string | null {
  const known = IN_APP_BROWSERS.find(({ pattern }) => pattern.test(userAgent));
  if (known) return known.name;
  return ANDROID_WEBVIEW.test(userAgent) ? "이 앱" : null;
}

/**
 * 누르면 기기의 브라우저에서 url을 여는 주소. 여는 방법이 없으면 null이다(iOS의
 * 카카오톡 밖 앱). 앱이 이 주소를 처리하지 않을 수 있어 주소 복사를 함께 제공한다.
 */
export function externalBrowserUrl(
  userAgent: string,
  url: string,
): string | null {
  if (/KAKAOTALK/i.test(userAgent)) {
    return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`;
  }
  if (/Android/.test(userAgent)) {
    const { host, pathname, search } = new URL(url);
    return `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
  }
  return null;
}
