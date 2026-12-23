# Phase 2 — 실제 API 연동 Todo

> 기준일: 2026-12-20. 코드의 `// MOCK:` 주석, `docs/spec`, `phase.md`(Phase 1 기준)를 대조해 정리했다.
> `[x]` = 코드에 반영됨, `[ ]` = 남은 작업. "직접 테스트"는 코드 반영과 별개로 실제 서버에서 확인할 항목이다.
> `phase.md`·`CLAUDE.md`·`blueprint.md`는 이 문서로 대체하지 않는다. Phase 전환 시 `phase.md`만 갱신한다.

## 남은 MOCK 한눈에 보기

| 위치 | 내용 | 막힌 이유 |
| --- | --- | --- |
| `src/shared/mocks/detail.ts` + `detail/[id]/_hooks/useBlockedDetailFields.ts` | 지번 주소·건물명 | 계약(PerformanceResponse/TheatreInfo)에 없음, 오너 결정 대기 |
| `detail/[id]/_components/venue-section.tsx` | 위 두 값을 props로 받음 | 위와 같음 |

---

## 1. 공통 인프라

- [x] API 클라이언트 `apiFetch` (`src/shared/lib/api.ts`)
- [x] RFC 9457 problem detail 에러 파싱 (`src/shared/lib/api-error.ts`)
- [x] BFF 프록시 `/api/backend/[...path]` — Authorization 부착, 401이면 refresh 1회 후 재시도, 실패 시 쿠키 삭제
- [x] 같은 토큰의 refresh 합치기 (`backend.server.ts` refreshTokens) — 성공한 결과를 30초 동안 다시 쓴다. 진행 중일 때만 합치면, 갱신이 끝난 뒤 옛 쿠키로 도착한 요청이 실패하면서 새 쿠키까지 지워 로그아웃됐다(#82)
- [ ] 백엔드에 직전 리프레시 토큰을 잠깐(예: 30초) 허용해 달라고 요청 — 위 처리는 서버 인스턴스 하나 안에서만 통한다. 요청이 여러 인스턴스로 나뉘면 같은 문제가 남는다
- [x] 토큰 httpOnly 쿠키 보관 (accessToken, refreshToken `sm_rt`)
- [x] `proxy.ts` 로그인 가드 — `/login`, `/notification`, `/password/update`, `/setting/withdraw`
- [x] `next.config.ts`의 `picsum.photos` MOCK 호스트 제거 — #73
- [x] `example.com`(백엔드 시드 [테스트] 포스터) 호스트 제거 — #73. 2026-12-22 dev 서버의 공연 12,189건 포스터가 모두 `www.kopis.or.kr`이고 `[테스트]` 공연은 없다
- [x] `src/app/test/page.tsx` 테스트 페이지 제거 — #73

## 2. 인증

- [x] 이메일 로그인 (`/api/auth/login` 라우트 핸들러, `useLogin`)
- [x] 로그아웃 (`/api/auth/logout`, 실패해도 로그아웃 상태로 `/` 이동)
- [x] 현재 사용자 조회 `GET /api/users/me` (`useAuth`)
- [x] 회원가입 `POST /api/users/signup`
- [x] 소셜 로그인 (구글·카카오) — `/api/auth/oauth/start/[provider]` → `/oauth/callback`
- [x] 비밀번호 찾기 `POST /api/users/password/reset`
- [x] 비밀번호 변경 — 같은 엔드포인트 재사용, 계정 이메일 고정, 성공 후 로그아웃 → 로그인 화면(오너 결정)
- [x] 소셜 계정은 비밀번호 변경 숨김 + URL 직접 진입 시 `/setting`으로 돌려보냄
- [x] 직접 테스트: 액세스 토큰 만료 후 화면 이동 시 자동 갱신으로 세션 유지되는지 — 이동·새로고침은 유지됐다. 앱을 켜 둔 채 만료된 뒤 돌아와 바로 탭을 옮기면 24번 중 8번 로그아웃돼 고쳤다(고친 뒤 0번)
- [x] 직접 테스트: refresh 토큰 만료 시 `/login`으로 정상 이동하는지 — 토큰과 쿠키가 함께 만료되면 `/login?next=<원래 경로>`로 간다. 쿠키는 남았는데 세션만 끊긴 경우(다른 기기에서 비밀번호 변경 등)는 로그인 유도 화면(`GuestGate`)이 나온다. 회원 탈퇴만 이때 비밀번호 폼이 나와 고쳤다

## 3. 이메일 인증 purpose (백엔드 변경 반영)

- [x] `EmailPurpose = "SIGNUP" | "PASSWORD_RESET" | "WITHDRAWAL"` 타입 (`shared/types/auth.ts`)
- [x] 공통 `EmailVerification` 컴포넌트·`useEmailVerification` 훅이 purpose를 받음
- [x] `/signup` → `SIGNUP`, `emailExists` true면 토스트 "이미 가입된 이메일이에요. 로그인해 주세요", 인증번호 단계로 안 넘어감
- [x] `/password/find`, `/password/update` → `PASSWORD_RESET`
- [x] `EmailSendResponse`의 `emailExists`·`sent`를 필수로 변경 — #73. api-docs는 인증이 필요해져(401) 백엔드 코드와 dev 서버의 실제 응답으로 확인했다
- [x] 직접 테스트: 네트워크 탭에서 각 화면의 purpose 값 확인 — `/signup` `SIGNUP`, `/password/find`·`/password/update` `PASSWORD_RESET`, 소셜 탈퇴 `WITHDRAWAL`
- [x] 직접 테스트: 가입 안 된 이메일로 비밀번호 찾기 시 토스트 동작 — "유효하지 않은 이메일 입니다"가 뜨고 메일은 가지 않는다
- [x] 직접 테스트: 로그인 상태 비밀번호 변경이 `PASSWORD_RESET`으로 통과되는지 — 변경 뒤 로그아웃되고 새 비밀번호로만 로그인된다

## 4. 회원 탈퇴

- [x] 계정 유형 분기 (`hasPassword` 기준) — `withdraw-flow.tsx`
- [x] 일반 계정: 비밀번호 입력 → 확인 모달 → `DELETE /api/users/me`
- [x] 소셜 계정: 계정 이메일 고정, CTA로 발송(`WITHDRAWAL`) → 인증 → 확인 모달 → 탈퇴 (`social-withdraw-form.tsx`)
- [x] 이메일 인증 UI를 `src/shared/components`로 올려 재사용
- [ ] 직접 테스트: 구글·카카오 계정 각각 탈퇴 전체 흐름 — 가짜 구글·카카오 로그인 서버로는 둘 다 통과했다. 실제 계정으로 dev 서버에서 확인하는 일이 남았다
- [x] 직접 테스트: 잘못된 코드 입력 시 "유효하지 않은 인증 번호 입니다" 토스트, 탈퇴 안 됨
- [x] 직접 테스트: 인증 도중 이탈 후 재시도 시 인증 없이 탈퇴되지 않는지 — 다시 들어오면 메일 발송부터 시작한다. 탈퇴 API를 직접 불러도 400(email-not-verified)이다
- [x] 직접 테스트: 일반 계정 탈퇴 실패 토스트 "5회 중 {n}번..." 의 {n} 값이 실제 응답과 맞는지 — 화면이 따로 세고 있어 나갔다 오면 1번부터 다시 셌다. 응답의 `attemptCount`를 쓰도록 고쳤다

## 5. 찜 · 캘린더 · 공휴일

- [x] 찜 추가 `POST /api/performances/{id}/wishlist` / 취소 `DELETE` — 낙관적 업데이트 (`useToggleWishlist`)
- [x] 404 type 구분: `wishlist-not-found`는 유지, `performance-not-found`는 롤백
- [x] 찜 목록 `GET /api/wishlists` 무한 스크롤 (`useWishlist`)
- [x] 홈 "좋아요한 공연" (`useLikedPerformances`)
- [x] 캘린더 `GET /api/wishlists/calendar?month=` (`useCalendar`)
- [x] 공휴일 `GET /api/holidays?year=` — 연도 2000~2100만, 503이면 빈 목록으로 진행, staleTime 24h (`useHolidayDates`)
- [x] 날짜별 표시 규칙: showDays 요일 또는 (공휴일 && showsOnHolidays), showDays null이면 기간 전체
- [x] 홈 "오늘 나의 공연" — 이번 달 캘린더 응답을 오늘로 걸러 씀(캐시 공유)
- [x] 상세 HOL → "공휴일" 표시
- [ ] 찜 목록 제목 검색이 불러온 페이지만 거르는지 확인 — 서버 검색 파라미터 필요 여부 백엔드와 결정
- [x] 직접 테스트: 12월 화면에 다음 해 1월이 보일 때 두 해 공휴일이 모두 반영되는지 — 두 해를 모두 요청한다. 월간 달력은 다음 달 칸에 공연을 표시하지 않아, 12월 마지막 주의 주간 보기에서 1월 1일 공휴일 공연이 나오는 것으로 확인했다

## 6. 공연 탐색 · 상세 · 지도

- [x] 주목받는 공연 `GET /api/performances`
- [x] 인기 순위 `GET /api/performances/popular`
- [x] 카테고리·검색 `GET /api/performances/search` (무한 스크롤)
- [x] 지역 목록 `GET /api/performances/areas`
- [x] 공연 상세 `GET /api/performances/{id}`
- [x] 지도 공연장 `GET /api/theatres`, 검색 `/api/theatres/search`, 공연장별 공연 `/api/theatres/{id}/performances`
- [ ] 상세 지번 주소·건물명 — 오너 결정: (a) 백엔드 계약에 추가 → MOCK 교체, (b) 화면에서 제거 → `mocks/detail.ts`·`useBlockedDetailFields` 삭제

## 7. 알림 (2026-12-22 백엔드 알림 API 머지 후 #104에서 연동)

- [x] 백엔드와 알림 API 계약 확정 (목록, 안 읽은 개수, 읽음 처리) — 계약 원문: 백엔드 `docs/notification-plan.md`의 `프론트와 맞출 것`
- [x] `useUnreadNotifications` queryFn 실제 요청으로 교체 — `GET /api/notifications/unread-count`
- [x] `useNotifications` queryFn 실제 요청으로 교체 — `GET /api/notifications`. 날짜별 그룹(오늘 / {N}일 전)·최신순은 `group-notifications.ts` 그대로 사용
- [x] 알림 클릭 시 읽음 처리 요청 + 비활성 색상 반영(낙관적 업데이트) — `PATCH /api/notifications/{id}/read`. 전체 읽음(`read-all`)은 쓰지 않는다
- [x] 교체 후 `src/shared/mocks/notification.ts` 삭제
- [x] 계약이 Phase 2 안에 안 나오면 알림 탭을 숨길지, Phase 3로 넘길지 결정 — Phase 3(#104)에서 연동했다
- 알림 설정 화면(`GET`/`PUT /api/notification-settings`)은 만들지 않았다. 알림함은 들어가야 보이는 화면이라 끌 이유가 적고, 웹 푸시(#105)에는 기기별 토글만 두고 종류별 설정은 만들지 않았다. 프록시의 `PUT`은 #104에서 추가했다

## Phase 2 완료 조건 (제안)

- `src/` 안에 `// MOCK:` 주석과 `src/shared/mocks/` 파일이 하나도 남지 않는다(또는 남은 항목이 오너 결정으로 Phase 3에 명시적으로 넘어가 있다).
- 위 "직접 테스트" 항목을 dev 서버에서 모두 확인했다. — #82. 2026-12-22에 백엔드 저장소의 코드(`fb2817f`)를 로컬에서 실행해 확인했다(메일은 로컬 메일함, 구글·카카오는 가짜 로그인 서버, 공휴일은 dev 서버의 실제 응답). 실제 소셜 계정 탈퇴와 실제 메일 수신은 dev 서버에서 확인해야 한다
- `pnpm typecheck`, `pnpm lint`가 통과한다.
- 확인이 끝나면 `phase.md`의 Current Phase를 Phase 2 완료 / Phase 3로 갱신한다.
