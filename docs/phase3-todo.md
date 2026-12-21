# Phase 3 — 품질·운영 고도화 Todo

> 기준일: 2026-12-20. `phase.md`의 Out of Scope 중 Phase 2에서 처리되지 않은 항목을 기준으로 잡았다.
> 각 항목은 **현재 상태 → 할 작업 → 고도화 방법 → 확인 방법** 순서로 적었다.
> **규칙: 작업에 들어가기 전에 반드시 0번(Lighthouse 기준 측정)을 먼저 하고, 각 작업이 끝날 때마다 같은 조건으로 다시 재서 비교한다.**

## Phase 1 Out of Scope 처리 현황

| 항목 | 상태 |
| --- | --- |
| 실제 API 연동, API 클라이언트 | Phase 2에서 처리 (`phase2-todo.md`) |
| 실제 인증·세션·OAuth | Phase 2에서 처리 |
| `proxy.ts` 가드 | Phase 2에서 기본 가드 처리됨 → 3번은 보완 |
| 서버 상태 튜닝 (캐시, 재시도, 프리패치) | Phase 3에서 처리 (#74, #75) |
| 소셜 로그인 인앱 브라우저 감지 | **남음** |
| 성능 최적화 | **남음** |
| PWA | **남음** |

## 작업 순서 (제안)

0. Lighthouse 기준 측정 (필수, 가장 먼저) — #72
1. 서버 상태 튜닝 → 재측정 — #74, #75
2. 성능 최적화 → 재측정 — #76, #77
3. proxy 가드 보완 — #78
4. 인앱 브라우저 감지 — #79
5. PWA → 재측정 (PWA·설치 가능 여부) — #80
6. 최종 측정 → 전후 비교표 완성 — #81

서버 상태 튜닝과 성능 최적화는 수치에 영향을 주므로 하나씩 끝내고 재야 어떤 작업이 얼마나 효과가 있었는지 분리해서 말할 수 있다.

---

## 0. Lighthouse 기준 측정 (작업 전 필수) — #72

목적: Phase 3 작업 전의 수치를 기록해 두고, 작업 후 같은 조건으로 다시 재서 개선 폭을 숫자로 보여준다. 기준값 없이 최적화를 시작하지 않는다.

### 측정 조건 (전후 모두 동일하게)

- [x] **프로덕션 빌드**로 잰다: `pnpm build && pnpm start` 또는 Vercel Preview URL. `pnpm dev`는 측정하지 않는다(개발 모드라 수치가 의미 없음).
- [x] Chrome 시크릿 창(확장 프로그램 영향 제거), DevTools → Lighthouse — Lighthouse CLI가 새 프로필로 띄운 헤드리스 Chrome으로 대신했다(확장 프로그램 없음)
- [x] 모드 Navigation, 기기 **Mobile**, 카테고리 Performance · Accessibility · Best Practices · SEO
- [x] 같은 페이지를 **3~5회** 재고 **중앙값**을 기록한다(한 번 값은 편차가 큼)
- [x] 같은 기기·같은 네트워크에서 잰다. 가능하면 CLI로 고정 — 4개 카테고리를 모두 보려고 `--preset=perf` 대신 모바일 기본 설정으로 쟀다. 명령은 `docs/lighthouse/README.md`
- [x] 로그인 필요한 화면(찜·캘린더)은 로그인 상태 쿠키가 있는 프로필로 재거나, 측정 대상에서 빼고 비로그인 화면 위주로 잰다. 어느 쪽인지 표에 적는다. — `/wishlist`는 비로그인 안내 화면으로 쟀고, `/calendar`는 재지 않았다

### 측정 대상 페이지

| 페이지 | 경로 | 이유 |
| --- | --- | --- |
| 홈 | `/` | 첫 진입, 스플래시·주목 포스터(LCP 후보) |
| 검색 | `/search` | 무한 스크롤 목록, 필터 |
| 상세 | `/detail/{id}` | 포스터 이미지, 미니맵 |
| 지도 | `/map` | 네이버 지도 스크립트 |
| 찜 / 캘린더 | `/wishlist`, `/calendar` | 로그인 상태 화면 |

### 기록할 지표

- [x] Performance 점수, **LCP, INP(또는 TBT), CLS**, FCP, Speed Index — Lighthouse 내비게이션 측정에는 INP가 없어 TBT를 적었다
- [x] Accessibility · Best Practices · SEO 점수
- [x] 번들 크기: `pnpm build` 출력의 라우트별 First Load JS — Next.js 16 빌드 출력에는 이 값이 없어 Lighthouse의 페이지별 스크립트 전송량(압축)으로 대신 적었다
- [x] 네트워크: 홈 진입 시 API 요청 수 (DevTools Network, 중복 요청 확인용) — 4건(`users/me` 401, `performances`, `performances/popular`, `performances/search`), 중복 없음
- [ ] Vercel Speed Insights 실사용 값(있으면) — 실험실 수치(Lighthouse)와 같이 본다 — GitHub에 배포 기록이 없어 아직 확인 못 함

### 기록 위치

- [x] `docs/lighthouse/` 폴더에 HTML 리포트 저장 (`<page>-before.html`, `<page>-after.html`)
- [x] 이 문서 맨 아래 **전후 비교표**에 중앙값을 채운다

### 기준 측정 결과 (2026-12-20, `e6bd509`)

- **LCP가 모든 페이지에서 13~16초다.** Pretendard 가변 폰트(2,010KB)를 `next/font/local` 기본값(`preload: true`)으로 모든 페이지가 미리 받는다. 느린 4G 조건에서 이 파일이 대역폭을 거의 다 쓴다.
  - 텍스트가 LCP인 `/search`·`/map`·`/wishlist`는 LCP 시간의 96~97%가 렌더 지연이다.
  - 페이지 전송량 2.4~2.9MB 중 약 2MB가 이 폰트다.
- **홈·상세의 LCP 요소는 포스터 뒤 흐림 배경 이미지다.** `aria-hidden`, `loading="lazy"`인 장식용 이미지이고, LCP 시간의 60~72%가 로드 지연이다.
- **Accessibility 96**: 홈·상세·찜에 `color-contrast`, 홈에 `label-content-name-mismatch`.
- **Best Practices 96**: 콘솔 오류 두 가지.
  - 비로그인 상태 `GET /api/users/me` 401
  - `/_vercel/speed-insights/script.js` 404: 로컬 서버에만 있는 오류, Vercel에서는 나지 않는다
- **CLS**는 모든 페이지 0.001 이하, **SEO**는 모두 100.
- **TBT**는 회차마다 편차가 크다(홈 193~209ms, 검색 532~691ms). 같은 PC에서 서버와 측정을 함께 돌려 일부 회차에 "CPU가 예상보다 느리다" 경고가 있었다.
- `/map`은 네이버 지도 클라이언트 ID 없이 쟀다. 지도 스크립트·공연장 요청이 없는 상태다.

→ 가장 나쁜 지표는 LCP이고, 원인은 폰트가 가장 크다. 성능 작업은 #77의 폰트 항목부터 하고, 이어서 #76(LCP 이미지)을 한다.

---

## 1. 서버 상태 튜닝 (TanStack Query) — #74, #75

**현재 상태**: `src/shared/lib/query-client.ts`가 전역 기본값과 재시도 정책을, `src/shared/constants/stale-time.ts`가 데이터별 staleTime을, `src/shared/lib/query-keys.ts`가 쿼리 키를 갖는다(#74). 공연 카드는 모두 `src/shared/components/performance-link.tsx`로 상세에 가고, 이 링크가 상세를 미리 받는다(#75).

### 할 작업

- [x] `QueryClient` 전역 기본값 설정 (`query-client.ts`)
  - `staleTime` 60초, 데이터별로 덮어쓴다
  - `gcTime`은 기본 5분을 유지한다. 화면을 떠난 뒤 5분이 지나면 staleTime이 남아 있어도 다시 받는다
  - `refetchOnWindowFocus`는 끈다. 다른 앱에 갔다 올 때마다 6건을 다시 요청했다. 다른 탭에서 로그아웃할 수 있는 내 정보만 켜 두고, staleTime이 지났을 때만 요청한다
- [x] 재시도 정책: 4xx는 바로 실패, 5xx·네트워크 오류만 1회 더 시도
- [x] 데이터별 staleTime을 각 훅에 반영

| 데이터 | 훅 | staleTime | 근거 |
| --- | --- | --- | --- |
| 지역 목록 | `useAreas` | `Infinity` | 거의 바뀌지 않음 |
| 공휴일 | `useHolidayDates` | 24시간 | 임시공휴일 반영 |
| 공연 상세, 극장별 공연 | `usePerformanceDetail`, `useTheatrePerformances` | 10분 | 백엔드가 하루 한 번(04:00) KOPIS와 동기화한다. `isWished`는 찜·로그인·로그아웃 때 무효화한다 |
| 지도 공연장 | `useTheatres` | 10분 | 위와 같음 |
| 공연 목록·검색·카테고리 | `useFeaturedPerformance`, `useCategoryPerformances`, `useSearchPerformances` | 5분 | 위와 같음 |
| 내 정보 | `useAuth` | 5분 | 로그인·로그아웃·탈퇴와 다른 API의 401 때 다시 조회한다 |
| 인기 순위 | `usePopularRanking` | 1분 (전역 기본값) | 백엔드에 집계 주기나 캐시가 없고 요청할 때마다 찜 개수를 센다. 찜하면 무효화한다 |
| 찜 목록·캘린더 | `useWishlist`, `useLikedPerformances`, `useCalendar`, `useTodayPerformances` | 1분 (전역 기본값) | 변경은 `useToggleWishlist`가 무효화 |

- [x] 쿼리 키 팩토리 도입 (`query-keys.ts`)
  - 훅과 `useToggleWishlist`의 문자열 키를 모두 옮겼다. 극장별 공연 키를 지도 마커 키와 나눠, 키 모양을 검사하던 코드(`isTheatrePerformancesKey`)를 없앴다
- [x] 캐시를 오래 두면서 생기는 문제 막기
  - 홈의 "좋아요" 목록과 인기 순위는 들어올 때마다 새로 받는 것에 기대고 있었다. 찜하면 `useToggleWishlist`가 무효화한다
  - 로그인·로그아웃·탈퇴 때 사용자별 캐시(찜·캘린더·상세의 하트 등)를 비운다(`resetUserScopedQueries`). 기존에도 다른 계정으로 로그인하면 홈에 이전 계정의 찜이 잠깐 보였다. **계정에 따라 응답이 달라지는 쿼리를 추가하면 이 목록에도 넣는다**
  - 쓰는 도중 세션이 끝나면 다른 API가 401을 받을 때 내 정보를 다시 확인해 로그인 안내로 바꾼다

### 고도화 방법

- [x] **상세 프리패치** (`PerformanceLink`)
  - 데이터: 카드를 누르고 50ms 뒤에 요청한다. 카드 위에서 스크롤을 시작하면 그 전에 취소되어 요청하지 않는다
  - 화면 코드: `<Link prefetch>`로 카드가 보일 때 받는다. 상세는 동적 경로라 기본값으로 두면 카드마다 요청은 보내면서 화면 코드(33KB)는 받지 않아, 누른 뒤 0.5초쯤을 여기에 썼다
- [x] **카드 데이터 재사용**: 누른 카드의 제목·포스터·공연장·장르·상태를 상세에 먼저 보여준다. 카드에 없는 값은 그 자리만 스켈레톤으로 둔다
  - 상세 쿼리의 `placeholderData`는 쓰지 않는다. 목록 응답에는 찜 여부·출연진·상영 시간이 없어, 빈 값으로 채우면 틀린 정보가 보인다
- [x] **캘린더 프리패치**: 보고 있는 달을 다 받으면 이전·다음 달과 그 달력에 걸리는 해의 공휴일을 받는다. 두 달 이상 건너뛰면 로딩 화면이 나온다
- [x] 무한 스크롤 `maxPages` 검토 → 쓰지 않는다. 앞 페이지를 버리면 위 항목이 사라져 스크롤 위치가 밀리고, 되돌아갈 때 다시 받아야 한다. 전체 공연이 1,994건이라 끝까지 내려도 응답은 약 0.9MB(20건에 9KB)다
- [ ] 전역 에러 처리 일원화: `QueryCache`/`MutationCache`의 `onError`에서 세션 만료(refresh 실패 후 401) 시 공통 토스트 + `/login` 이동
- [ ] `@tanstack/react-query-devtools`를 개발 모드에서만 붙여 캐시 상태 확인

### 확인 방법

- [x] 홈 → 상세 → 뒤로가기 시 홈 API가 다시 호출되지 않는지
- [x] 404 상세 진입 시 요청이 1번만 가는지
- [x] 재측정: 홈·상세 Lighthouse, 요청 수 비교표 기록

요청 수 (2026-12-21, 헤드리스 Chrome에서 `/api/backend/*` 요청을 셈). 비로그인 이동과 404는 실제 dev 서버로, 나머지는 응답을 흉내 내어 쟀다.

| 동작 | #74 전 | #74 후 |
| --- | --- | --- |
| 비로그인: 홈 → 상세 | 2건 | 1건 |
| 비로그인: 상세 → 뒤로(홈) | 4건 | 0건 |
| 로그인: 홈 → 상세 → 뒤로 → 찜 → 달력 → 홈 | 19건 | 3건 |
| 로그인: 상세에서 찜하고 홈으로 | 6건 | 3건 (인기 순위, 찜 목록, 캘린더) |
| 검색 결과 → 상세 → 뒤로 | 1건 | 0건 |
| 로그인: 다른 앱에 갔다 옴 | 6건 | 0건 |
| 없는 공연(404) 상세 | 4건, 에러 화면까지 8.4초 | 1건, 1.0초 |
| 서버 오류(500) 상세 | 4건, 에러 화면까지 8.3초 | 2건, 2.9초 |

카드를 누른 뒤 상세가 뜨기까지 (2026-12-22, 실제 dev 서버, 네트워크 1.6Mbps·RTT 150ms, CPU 4배 감속, 80ms 동안 누름, 3회 중앙값)

| 시점 | 홈 순위: #75 전 | #75 후 | 검색: #75 전 | #75 후 |
| --- | --- | --- | --- | --- |
| 상세 요청 시작 | 0.68초 | 0.11초 | 0.68초 | 0.11초 |
| 제목이 보임 | 0.87초 | 0.17초 | 0.88초 | 0.20초 |
| 전체 내용이 보임 | 0.87초 | 0.29초 | 0.88초 | 0.29초 |
| 포스터가 보임 | 1.51초 | 0.80초 | 1.18초 | 0.48초 |

- [x] 목록 → 상세: 전체 스켈레톤 대신 제목·포스터가 먼저 나오고, 응답이 와도 포스터가 다시 그려지거나 밀리지 않는다
- [x] 캘린더: 이전·다음 달로 옮길 때 로딩 화면이 나오지 않는다 (응답을 0.9초 늦춰 확인)

---

## 2. 성능 최적화 — #76, #77

**현재 상태**: `@vercel/speed-insights` 설치됨. 공연 포스터는 모두 `next/image`와 `sizes`를 쓰고, 홈·상세의 주목 포스터만 우선 로딩한다(#76). 아이콘 패키지 2개(`@solar-icons/react`, `lucide-react`), `motion`, 네이버 지도가 들어가 있다. Pretendard는 글자 묶음별 파일로 나눠 화면에 나온 글자가 든 묶음만 받는다(#77).

**원칙**: 0번에서 잰 수치 중 가장 나쁜 지표부터 손댄다. 측정 없이 "좋다더라" 최적화는 하지 않는다.

### 할 작업

- [x] **LCP (포스터 이미지)**
  - 홈·상세의 주목 포스터만 `loading="eager"` + `fetchPriority="high"`, 나머지는 lazy 유지. `priority`는 Next.js 16에서 지원 중단 예정이라 쓰지 않는다
  - 흐림 배경은 14px 블러로 뭉개지는 장식이라 작은 이미지(`sizes="64px"`)를 받는다
  - KOPIS 포스터는 `http`지만 `/_next/image`를 거쳐 같은 출처로 나가므로 Best Practices에 http 관련 경고가 없다
- [x] **CLS**: 포스터는 고정 비율이고 CLS는 0.003 이하다. 스켈레톤이 실제 콘텐츠로 바뀔 때 포스터가 밀리던 것(상세 26px, 홈 4px)을 없앴다. 제목이 두 줄인 공연은 한 줄만큼 밀린다
- [x] **번들 크기** — 바꾼 것 없음
  - Lighthouse의 페이지별 스크립트 목록과 빌드 결과로 확인했다. 홈·검색 JS 437KB 중 안 쓰는 코드는 약 50KB이고, react-dom과 motion에만 있다
  - 아이콘 패키지 2개는 모두 쓰는 아이콘만 번들에 들어간다
  - 오버레이(필터 시트, 월 선택)를 `next/dynamic`으로 뺄 근거가 없어 그대로 둔다
- [x] **지도**: 네이버 지도 스크립트는 `/map`과 상세 미니맵에서만 로드된다 (`naver-map-script.tsx`)
- [x] **폰트**: 2,010KB 파일 하나를 `pretendard` 패키지의 글자 묶음별(unicode-range) 파일로 바꿨다. `font-display: swap`은 그대로다
- [x] **홈 스플래시**: LCP를 늦추지 않는다(스플래시 있음 4.8초, 없음 4.8~4.9초). 새로고침하거나 다른 화면에 갔다 오면 다시 나오지 않는다
- [x] **INP**: CPU 4배 감속에서 검색 입력 24ms, 장르 선택 40ms, 장르 필터 열기 104ms(최대)로 200ms 기준 안이다
- [x] **서버 HTML** (#85): 정적 화면 8곳의 HTML이 비어 있던 문제를 고쳤다. 앱 전체를 감싼 `Suspense`를 없애고, URL 상태(nuqs)를 읽는 컴포넌트가 각자 로딩 화면을 `fallback`으로 둔 경계를 갖는다. 경계를 빠뜨리면 빌드가 실패한다

### 고도화 방법

- [ ] 상세 페이지를 서버 컴포넌트 + 서버 프리패치(`HydrationBoundary`)로 바꿔 첫 화면을 HTML로 내려주기 → LCP·SEO 동시 개선
- [ ] 긴 목록 가상화(`@tanstack/react-virtual`) — 찜·검색 목록이 수백 개일 때만, 측정 결과 보고 결정
- [ ] 성능 예산 정하기: 예) 모바일 Performance 90 이상, LCP 2.5초 이하, CLS 0.1 이하, 라우트별 First Load JS 상한
- [ ] Lighthouse CI(GitHub Actions)로 PR마다 예산 초과 여부 확인 — 여유 있으면

### 확인 방법

- [ ] 변경 하나마다 해당 페이지만 재측정해 효과 기록 (예: "포스터 priority 적용 → 홈 LCP 3.8s → 2.4s")
- [ ] 마지막에 전체 페이지 재측정 → 비교표

---

## 3. proxy 가드 보완 — #78

**현재 상태**: matcher `/login`, `/notification`, `/password/update`, `/setting/withdraw`. refreshToken 쿠키(`sm_rt`) 존재만 본다(UX 게이트, 실제 차단은 백엔드 401). 찜·캘린더는 `GuestGate` 컴포넌트로 처리한다.

### 할 작업

- [ ] 로그인 후 원래 화면으로 돌아오기: 가드가 `/login?next=<원래 경로>`로 보내고, 로그인 성공 시 `next`로 이동
- [ ] `next`는 `/`로 시작하는 내부 경로만 허용 (`//evil.com`, `https://` 차단 → 오픈 리다이렉트 방지)
- [ ] 소셜 로그인 콜백(`/oauth/callback`)에서도 `next` 유지
- [ ] 로그인 상태에서 `/signup`, `/password/find` 접근 시 홈으로 보낼지 결정 후 matcher 반영
- [ ] 쿠키 이름 상수 중복(`proxy.ts`, `backend.server.ts`) — 값이 어긋나면 가드가 조용히 깨지므로 주석 + 간단한 테스트로 고정

### 고도화 방법

- [ ] 가드 화면(`proxy`)과 부분 노출 화면(`GuestGate`) 기준을 표로 정리해 spec에 반영
- [ ] 세션 만료로 튕길 때 "다시 로그인해 주세요" 안내를 로그인 화면에 표시 (`?reason=expired`)

### 확인 방법

- [ ] 비로그인으로 `/setting/withdraw` 접근 → 로그인 → `/setting/withdraw` 복귀
- [ ] `/login?next=https://example.com` → 홈으로 이동 (외부로 안 나감)

---

## 4. 소셜 로그인 인앱 브라우저 감지 — #79

**현재 상태**: 처리 없음. 카카오톡·인스타그램 등 인앱 브라우저에서 구글 로그인은 `disallowed_useragent`로 막힌다. 공연 링크를 카톡으로 공유하는 경우가 많아 실제로 자주 마주칠 상황이다.

### 할 작업

- [ ] 인앱 판별 유틸 `src/shared/lib/in-app-browser.ts`
  - User-Agent 패턴: `KAKAOTALK`, `Instagram`, `FBAN|FBAV`, `NAVER(inapp`, `Line/`, `everytimeApp` 등
  - 하이드레이션 불일치 방지를 위해 클라이언트(`useEffect`)에서만 판별
- [ ] 로그인 화면에서 인앱이면 구글 버튼 대신(또는 위에) 안내 배너: "카카오톡 안에서는 구글 로그인이 안 돼요. 외부 브라우저로 열어 주세요"
- [ ] 외부 브라우저로 열기 버튼
  - 카카오톡: `kakaotalk://web/openExternal?url=<현재 URL>`
  - 안드로이드 기타 인앱: `intent://<host><path>#Intent;scheme=https;package=com.android.chrome;end`
  - iOS 기타 인앱: 자동 전환 불가 → URL 복사 버튼 + "Safari에서 열기" 안내
- [ ] 카카오 로그인은 카카오톡 인앱에서 정상 동작하는지 따로 확인 (막을 필요 없을 수 있음)
- [ ] 이메일 로그인은 인앱에서도 그대로 허용

### 고도화 방법

- [ ] 카카오톡 인앱 진입 시 로그인 화면에 오기 전에 자동으로 외부 브라우저 전환 (공유 링크로 들어온 첫 화면 기준) — UX 보고 결정
- [ ] 인앱 진입 비율을 Vercel Analytics 이벤트로 남겨 우선순위 판단

### 확인 방법

- [ ] 실제 기기: 카카오톡(iOS·안드로이드), 인스타그램, 네이버 앱에서 링크 열고 로그인 시도
- [ ] 일반 Chrome·Safari에서는 배너가 안 보이는지

---

## 5. PWA — #80

**현재 상태**: manifest·서비스 워커 없음.

### 할 작업

- [ ] `src/app/manifest.ts` 작성 — `name`, `short_name`("쇼모아"), `start_url: "/"`, `display: "standalone"`, `theme_color`, `background_color`
- [ ] 아이콘: 192·512px, maskable 버전 (디자인 자산 `/mnt/project-files/design` 활용)
- [ ] iOS: `apple-touch-icon`, `appleWebApp` 메타데이터, status bar 스타일, safe-area 여백 (blueprint 모바일 규칙)
- [ ] 오프라인 안내 페이지 (네트워크 없을 때 빈 화면 대신)

### 고도화 방법

- [ ] 서비스 워커로 정적 자산(폰트·아이콘·JS) 캐시 → 재방문 속도 개선 (Serwist 등 Next.js 16 호환 여부 확인 후)
- [ ] 홈 화면 추가 안내: 안드로이드 `beforeinstallprompt`, iOS는 "공유 → 홈 화면에 추가" 안내 시트
- [ ] 알림 기능이 웹 푸시로 가면 서비스 워커와 함께 설계 (iOS는 홈 화면 설치 후에만 푸시 가능)

### 확인 방법

- [ ] Lighthouse / DevTools Application 탭에서 설치 가능(installable) 확인
- [ ] 안드로이드 Chrome·iOS Safari에서 홈 화면 추가 후 standalone으로 열리는지

---

## 6. 그 밖의 후보 (논의 필요)

- [ ] 알림 API가 Phase 2에서 안 나오면 여기로 이동 (2026-12-20 기준 백엔드에 알림 API 없음)
- [ ] 에러 모니터링 (Sentry 등) 도입 여부
- [ ] E2E 테스트 (Playwright) — 로그인, 찜 → 캘린더 표시, 탈퇴 흐름
- [ ] SEO/공유: 상세 페이지 `generateMetadata` + OG 이미지
- [ ] 접근성 재점검 (accessibility.md 기준, 실제 데이터로)

---

## 전후 비교표 (측정 후 채우기)

조건: 프로덕션 빌드 / Mobile / 시크릿 창 / 3~5회 중앙값. 측정일과 커밋을 함께 적는다.

값은 페이지마다 5회 잰 것 중 Performance 점수가 중앙값인 회차의 값이다. 회차별 값과 측정 방법은 `docs/lighthouse/README.md`에 있다. 마지막 칸은 First Load JS 대신 Lighthouse의 스크립트 전송량(압축)이다. `/detail`은 3083번 공연, `/wishlist`는 비로그인 화면이다.

| 페이지 | 시점 | 측정일·커밋 | Perf | LCP | INP/TBT | CLS | FCP | A11y | BP | SEO | JS 전송량 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | Before | 12-20·`e6bd509` | 71 | 16.4s | 209ms | 0.001 | 1.3s | 96 | 96 | 100 | 437KB |
| `/` | After | | | | | | | | | | |
| `/search` | Before | 12-20·`e6bd509` | 59 | 13.1s | 601ms | 0 | 1.3s | 100 | 96 | 100 | 437KB |
| `/search` | After | | | | | | | | | | |
| `/detail/{id}` | Before | 12-20·`e6bd509` | 62 | 13.9s | 510ms | 0 | 0.8s | 96 | 96 | 100 | 347KB |
| `/detail/{id}` | After | | | | | | | | | | |
| `/map` | Before | 12-20·`e6bd509` | 64 | 13.1s | 428ms | 0 | 0.8s | 100 | 96 | 100 | 422KB |
| `/map` | After | | | | | | | | | | |
| `/wishlist` | Before | 12-20·`e6bd509` | 59 | 14.5s | 629ms | 0 | 0.8s | 96 | 96 | 100 | 549KB |
| `/wishlist` | After | | | | | | | | | | |

### 작업별 효과 기록

| 작업 | 대상 페이지 | 지표 | Before | After |
| --- | --- | --- | --- | --- |
| 폰트를 글자 묶음별 파일로 분리 (#77) | `/` | LCP / 폰트 전송량 | 16.4s / 2,010KB | 8.5s / 400KB |
| | `/search` | LCP / 폰트 전송량 | 13.1s / 2,010KB | 3.5s / 128KB |
| | `/detail/3083` | LCP / 폰트 전송량 | 13.9s / 2,010KB | 5.1s / 227KB |
| | `/map` | LCP / 폰트 전송량 | 13.1s / 2,010KB | 3.5s / 104KB |
| | `/wishlist` | LCP / 폰트 전송량 | 14.5s / 2,010KB | 4.9s / 104KB |
| 흐림 배경 축소·포스터 우선 로딩 (#76) | `/detail/3083` | LCP / 배경 이미지 | 5.1s / 17KB | 4.9s / 5KB |
| | `/` | LCP / 배경 이미지 | 8.5s / 24~94KB | 6.5s / 4~5KB |
| 정적 화면의 빈 HTML 해결 (#85) | `/` | FCP / LCP | 2.2s / 4.2s | 1.0s / 4.2~5.2s |
| | `/search` | FCP / LCP | 2.1s / 2.2s | 1.0s / 2.8s |
| | `/wishlist` | FCP / LCP | 2.1s / 2.1s | 1.0s / 2.8~2.9s |
| | `/setting` | FCP / LCP | 1.9s / 1.9s | 1.0s / 2.2~2.3s |
| 캐시·재시도 정책 (#74) | 비로그인 홈 → 상세 → 뒤로 | API 요청 수 | 6건 | 1건 |
| | 없는 공연 상세 | 요청 수 / 에러 화면까지 | 4건 / 8.4s | 1건 / 1.0s |
| | `/` | LCP | 6.2s | 6.2s |
| | `/detail/3083` | LCP | 4.9s | 5.0s |
| 상세·캘린더 프리패치 (#75) | 홈 → 상세 | 제목 / 전체 내용이 보일 때까지 | 0.87s / 0.87s | 0.17s / 0.29s |
| | `/` | FCP / LCP | 1.0s / 4.4s | 1.0s / 4.4s |

- #77의 Before는 12-20 기준 측정(5회 중앙값), After는 12-21에 같은 방법으로 잰 3회 중앙값이다. #76의 Before는 #77의 After다.
- #76은 전송량만 줄었고 LCP 효과는 뚜렷하지 않다. 상세의 차이는 회차별 편차 안이고, 홈은 주목 공연이 무작위라 포스터 크기 차이가 섞여 있다. LCP 시간의 대부분은 JS 실행과 API 응답을 기다리는 시간이다.
- #77 뒤 홈 FCP가 시뮬레이션에서는 0.8초 → 2.3초로 늦어 보인다. 로컬 서버가 빨라 폰트가 첫 화면보다 먼저 도착하면, Lighthouse가 폰트를 기다린 것으로 계산하기 때문이다. 네트워크를 실제로 느리게 해서(`--throttling-method=devtools`) 1회씩 재면 4.5초 → 3.6초로 빨라진다.
- #85는 Chrome에서 네트워크(1.6Mbps, RTT 150ms)와 CPU(4배)를 실제로 느리게 하고 `main`과 2회씩 번갈아 쟀다. Lighthouse 시뮬레이션은 첫 화면 전에 받은 폰트를 모두 기다린 것으로 계산해 빈 화면이 줄어든 효과가 나오지 않는다. 시뮬레이션 LCP(3회 중앙값)는 `/` 7.4s, `/search` 3.8s, `/map` 3.3s, `/wishlist` 4.9s로 #85 전과 비슷하다.
- #85 뒤 첫 화면은 약 1초 빨라졌지만 JS 실행은 0.5~0.7초 늦어졌다. HTML에 글자가 있어 폰트를 JS와 동시에 받기 때문이다. LCP가 늦어 보이는 것은 1.0초에 보인 로고보다 조금 큰 글자가 JS 실행 뒤에 나와 LCP가 그쪽으로 잡히기 때문이다.
- #74는 화면을 오갈 때의 재요청을 줄이는 작업이라 첫 진입을 재는 Lighthouse 수치는 그대로다. `main`과 번갈아 재서 `/`는 3회, `/detail/3083`은 5회 중앙값을 적었고, 상세의 0.1초 차이는 회차별 편차(4.5~5.1초) 안이다. 요청 수 전체는 1번 섹션의 표에 있다.
- #75의 `/`는 네트워크(1.6Mbps, RTT 150ms)와 CPU(4배)를 실제로 느리게 하고 `main`과 4회씩 번갈아 잰 중앙값이다. 첫 방문 전송량은 홈 65KB, 상세 23KB 늘었다. 상세 화면 코드를 미리 받고, 빌드 도구가 파일을 나누는 방식이 달라졌기 때문이다. 첫 화면이 그려진 뒤에 받아 FCP·LCP는 그대로다.

## Phase 3 완료 조건

- 0번 기준 측정과 최종 측정이 같은 조건으로 기록돼 있고, 전후 비교표가 채워져 있다.
- QueryClient 정책과 staleTime 표가 코드에 반영됐다. (#74 완료)
- 성능 예산(예: 모바일 Perf 90, LCP 2.5초, CLS 0.1)을 주요 페이지가 만족하거나, 못 미치는 이유가 기록돼 있다.
- 인앱 브라우저에서 소셜 로그인이 막히지 않는다(외부 브라우저 유도 포함).
- 로그인 후 원래 화면으로 돌아오고, 오픈 리다이렉트가 막혀 있다.
- 홈 화면에 설치 가능한 PWA manifest가 있다.
