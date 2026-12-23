<div align="center">

# 쇼모아 (show moa)

### 공연을 찾고, 저장하고, 예매처까지 — 모바일 공연 탐색 서비스

<img src="docs/assets/readme/banner.png" alt="쇼모아 서비스 소개" width="900" />

**흩어진 공연 정보를 발견 → 찜 → 캘린더 → 예매처 이동의 한 흐름으로.**

[서비스 바로가기](https://showmoa.vercel.app) · [백엔드 저장소](https://github.com/dawn-guys/showmoa-backend) · [화면 명세](docs/spec)

</div>

## 목차

- [프로젝트 소개](#1-프로젝트-소개)
- [팀원 구성 및 개발 기간](#2-팀원-구성-및-개발-기간)
- [서비스 이용 흐름](#3-서비스-이용-흐름)
- [핵심 기능](#4-핵심-기능)
- [부가 기능](#5-부가-기능)
- [개발 환경 및 기술 스택](#6-개발-환경-및-기술-스택)
- [시스템 설계](#7-시스템-설계)
- [기술적 도전 및 트러블슈팅](#8-기술적-도전-및-트러블슈팅)
- [실행 방법 및 관련 문서](#9-실행-방법-및-관련-문서)

## 1. 프로젝트 소개

### 이번 주말, 볼 만한 공연이 있을까?

공연 정보는 공연장, 예매처, 검색 포털, SNS에 흩어져 있습니다. 그래서 "이번 주말에 갈 만한 공연"이나 "집 근처 극장에서 하는 공연"처럼 둘러보며 찾는 질문에는 답을 얻기 어렵고, 관심 있는 공연을 찾아도 따로 적어 두지 않으면 공연 날짜를 놓치기 쉽습니다.

쇼모아는 KOPIS(공연예술통합전산망) 공연 데이터를 바탕으로 공연을 찾고, 관심 공연을 저장하고, 실제로 공연하는 날짜에 맞춰 일정을 확인한 뒤 공식 예매처로 이동하는 과정을 하나로 묶은 모바일 웹 서비스입니다. 결제와 예매는 하지 않고, 공식 예매처로 안내하는 데까지 맡습니다.

| 흩어진 공연 정보 | 위치로 찾기 어려움 | 놓치기 쉬운 공연 날짜 |
| :---: | :---: | :---: |
| 장르·지역 필터와 검색, 인기 순위 | 지도에서 주변 공연장과 라인업 확인 | 찜한 공연을 실제 공연일에만 캘린더에 표시 |

> 이 저장소는 쇼모아의 **프론트엔드**입니다. 공연 데이터 수집·동기화, API, ERD, 서버 배포는 [백엔드 저장소](https://github.com/dawn-guys/showmoa-backend)에서 다룹니다.

## 2. 팀원 구성 및 개발 기간

<table>
  <thead>
    <tr><th>이름</th><th>역할</th><th>담당</th></tr>
  </thead>
  <tbody>
    <tr><td nowrap><a href="https://github.com/lakesole">곽다윗</a></td><td nowrap>PO·백엔드</td><td>요구사항 정의, 우선순위, 의사결정 기록, 공연·예술 도메인 지식, 지도 기반 탐색 API</td></tr>
    <tr><td nowrap><a href="https://github.com/isle-blu">양덕관</a></td><td nowrap>CTO·백엔드</td><td>API 설계, KOPIS 데이터 수집·동기화, 실행 환경·설정, 서버 배포·운영, 모니터링·성능 측정</td></tr>
    <tr><td nowrap><a href="https://github.com/JUNHORANG">이준호</a></td><td nowrap>Design·풀스택</td><td>UI/UX 설계, 프론트엔드, 디자인, 찜·캘린더 API</td></tr>
    <tr><td nowrap><a href="https://github.com/jangabc3">장준영</a></td><td nowrap>QA·백엔드</td><td>공연 검색·조회 API, 회원 관리·인증, UI/UX와 품질 확인, 테스트</td></tr>
  </tbody>
</table>

**개발 기간:** 2026.08.14 ~ 진행 중 (기획 포함, 4명)

## 3. 서비스 이용 흐름

![공연 발견부터 예매처 이동까지의 흐름](docs/assets/readme/user-flow.png)

홈·검색·지도에서 공연을 찾고, 상세에서 일정·출연진·공연장을 확인합니다. 관심 있는 공연은 좋아요로 찜하고, 캘린더에서 실제 공연하는 날짜에 맞춰 확인한 뒤 공식 예매처로 이동합니다.

## 4. 핵심 기능

> 모든 시연은 운영 서비스([showmoa.vercel.app](https://showmoa.vercel.app))에서 2026-12-22에 촬영했고, 대기 구간 일부를 편집했습니다.

### 4-1. 공연 탐색 — 홈·검색

**지금 볼 만한 공연을 둘러보고, 장르·지역·키워드로 좁혀 찾습니다.**

- 홈에서 주목 받는 공연, 찜이 많은 순 인기 순위 상위 5개, 장르별 공연을 보여 줍니다.
- 로그인하면 내가 좋아요한 공연과 오늘 실제로 공연하는 찜 공연("오늘 나의 공연")이 함께 나옵니다.
- 검색은 장르(최대 2개)·지역 필터와 키워드를 함께 쓰고, 조건이 URL에 남아 상세에서 돌아오거나 새로고침해도 유지됩니다.

| 홈 둘러보기 | 필터와 키워드 검색 |
| :---: | :---: |
| <img src="docs/assets/readme/home.gif" alt="홈: 주목 공연, 인기 순위, 장르별 공연, 좋아요한 공연" width="250" /> | <img src="docs/assets/readme/search.gif" alt="검색: 장르·지역 필터를 고른 뒤 키워드 검색" width="250" /> |

### 4-2. 지도 — 주변 공연장과 라인업

**지금 있는 곳 근처에서 어떤 공연을 하는지 지도로 찾습니다.**

- 위치 정보에 동의하면 현재 위치로 이동하고, 지도 범위에서 가장 가까운 공연장의 공연 목록을 바텀 시트로 보여 줍니다.
- 가까운 공연장 마커는 개수 마커로 묶고, 묶음을 누르면 나뉘는 줌까지 확대합니다.
- 공연장·공연·지역을 검색할 수 있고, 상세에 갔다가 돌아오면 보던 지도 위치·줌·공연장을 그대로 보여 줍니다.

| 묶음 마커 → 공연장 선택 → 공연장 검색 |
| :---: |
| <img src="docs/assets/readme/map.gif" alt="지도: 묶음 마커를 눌러 확대하고 공연장을 고른 뒤 공연장 검색" width="300" /> |

> 촬영 환경의 현재 위치를 대학로(혜화) 부근으로 지정했습니다.

### 4-3. 공연 상세 — 일정·출연진·공연장

**보러 갈지 정하는 데 필요한 정보를 한 화면에 모읍니다.**

- 공연 기간, 요일별 공연 시간(공휴일 공연은 "공휴일"로 표시), 관람 연령, 출연진, 공연장 도로명 주소와 미니맵을 보여 줍니다.
- 공유 아이콘으로 상세 주소를, 주소 옆 아이콘으로 공연장 주소를 복사합니다.
- 좋아요로 찜하고, 예매처 버튼으로 공식 예매처를 새 창으로 엽니다. 끝난 공연은 예매처를 숨깁니다.
- 공연 카드를 누르는 순간 상세 데이터를 요청하고 카드에 있던 제목·포스터를 먼저 보여 줘, 이동하자마자 내용이 보입니다.

| 인기 순위 → 상세 → 공유·좋아요 |
| :---: |
| <img src="docs/assets/readme/detail.gif" alt="상세: 인기 순위에서 상세로 이동, 주소 복사, 공연 정보와 출연진 확인, 좋아요" width="300" /> |

### 4-4. 찜·캘린더 — 실제 공연하는 날에만

**찜한 공연을 실제로 공연하는 날짜에 맞춰 일정으로 확인합니다.**

- 찜 목록은 진행 중·예정 공연을 먼저, 끝난 공연을 뒤에 흐리게 보여 주고, 장르 필터와 제목 검색을 지원합니다.
- 캘린더는 공연 기간 전체가 아니라 공연하는 요일과 공휴일에만 공연을 표시합니다. 같은 공연은 달과 보기 방식이 바뀌어도 같은 색입니다.
- 날짜를 누르면 그날 일정이 바텀 시트로 열리고, 월간·주간 보기를 전환할 수 있습니다.

| 찜 목록 | 캘린더 |
| :---: | :---: |
| <img src="docs/assets/readme/wishlist.gif" alt="찜 목록: 종료 공연 구분, 장르 필터, 제목 검색" width="250" /> | <img src="docs/assets/readme/calendar.gif" alt="캘린더: 월간 보기, 날짜별 일정, 주간 보기" width="250" /> |

> 촬영을 위해 공연 몇 개를 찜해 두고 촬영했습니다. 12월 25일(금, 성탄절)에는 토·일·공휴일에 공연하는 "아기돼지삼형제"도 표시됩니다.

## 5. 부가 기능

| 기능 | 설명 |
| --- | --- |
| 회원가입·로그인 | 이메일 회원가입(약관 동의·이메일 인증)과 구글·카카오 소셜 로그인 |
| 로그인 후 복귀 | 로그인이 필요한 동작에서 안내 모달을 띄우고, 로그인하면 보던 화면으로 돌아감 (앱 밖 주소로는 이동 차단) |
| 인앱 브라우저 안내 | 카카오톡·인스타그램 등 앱 안 브라우저에서 Google 로그인 제한을 안내하고, 다른 브라우저로 열기·주소 복사 제공 |
| 위치 정보 동의 | 지도 첫 진입 때 동의 모달, 브라우저의 위치 권한 상태에 따라 현재 위치로 이동 |
| 홈 화면 설치 (PWA) | 홈 화면에 추가하면 주소창 없이 앱처럼 열림 |
| 설정 | 비밀번호 변경, 회원 탈퇴 (소셜 계정은 이메일 인증으로 확인) |

<details>
<summary>부가 기능 화면 모아보기</summary>

| 로그인 | 회원가입 | 인앱 브라우저 안내 |
| :---: | :---: | :---: |
| <img src="docs/assets/readme/login.png" alt="로그인" width="250" /> | <img src="docs/assets/readme/signup.png" alt="회원가입 약관 동의" width="250" /> | <img src="docs/assets/readme/inapp-login.png" alt="인앱 브라우저 Google 로그인 안내" width="250" /> |

| 로그인 유도 모달 | 위치 정보 동의 |
| :---: | :---: |
| <img src="docs/assets/readme/login-modal.png" alt="비로그인 상태에서 좋아요를 누르면 나오는 로그인 유도 모달" width="250" /> | <img src="docs/assets/readme/location-consent.png" alt="지도 위치 정보 서비스 동의 모달" width="250" /> |

> 인앱 브라우저 안내는 카카오톡 User-Agent로 바꿔 촬영했습니다.

</details>

## 6. 개발 환경 및 기술 스택

| 구분 | 기술 |
| --- | --- |
| Framework | Next.js 16.3.3 (App Router), React 19.2.8, TypeScript 5 |
| UI | Tailwind CSS 4, shadcn/ui (Base UI), motion, Pretendard |
| 상태 관리 | TanStack Query 5 (서버 상태), nuqs (URL 상태), Zustand (위치 동의 상태) |
| Form | React Hook Form, Zod 4 |
| 지도 | 네이버 지도 JS API v3, supercluster (마커 묶기) |
| 배포 / 측정 | Vercel (Preview·Production), Vercel Speed Insights, Lighthouse CLI |
| 품질 | ESLint 9, Prettier, TypeScript 타입 검사 (`tsc --noEmit`) |
| 패키지 매니저 | pnpm 10.15.0 |
| Backend (별도 저장소) | Spring Boot 4.1, Java 21, PostgreSQL + PostGIS, Valkey — [showmoa-backend](https://github.com/dawn-guys/showmoa-backend) |

<details>
<summary>프로젝트 폴더 구조</summary>

```text
showmoa-frontend/
├── src/
│   ├── app/
│   │   ├── (tabs)/           # 하단 탭 화면: 홈·검색·지도·캘린더·찜, 공연 상세
│   │   ├── (auth)/           # 로그인·회원가입·비밀번호 찾기/변경
│   │   ├── api/              # Route Handler(BFF): 백엔드 프록시, 로그인·로그아웃, 소셜 로그인 시작
│   │   ├── oauth/callback/   # 소셜 로그인 콜백 (1회용 code를 토큰으로 교환)
│   │   ├── setting/          # 설정·회원 탈퇴
│   │   ├── notification/     # 알림함
│   │   └── manifest.ts       # PWA manifest
│   ├── shared/               # 여러 화면이 쓰는 컴포넌트·훅·API 클라이언트·쿼리 키·타입
│   └── proxy.ts              # 로그인이 필요한 화면 가드
├── docs/
│   ├── spec/                 # 화면별 기능 명세
│   ├── lighthouse/           # Lighthouse 측정 방법과 전후 리포트
│   ├── phase2-todo.md        # 실제 API 연동과 직접 테스트 기록
│   └── phase3-todo.md        # 성능·안정화 작업과 측정 기록
└── public/                   # 로고·아이콘
```

화면 전용 코드는 화면 폴더 안의 `_components`·`_hooks`·`_lib`에 두고, 여러 화면이 쓰는 코드는 `src/shared`에 둡니다.

</details>

## 7. 시스템 설계

### 프론트엔드 구조

![쇼모아 프론트엔드 구조](docs/assets/readme/architecture.png)

화면과 BFF(Route Handler)를 Vercel의 Next.js 하나로 운영합니다. 브라우저의 API 요청은 모두 같은 출처의 `/api/backend/*`로 보내고, BFF가 토큰을 붙여 백엔드로 전달합니다. KOPIS 포스터(http)도 Next.js 이미지 최적화를 거쳐 같은 출처로 받습니다. 브라우저가 외부와 직접 주고받는 것은 네이버 지도 SDK·타일과 소셜 로그인 화면뿐입니다.

### 인증 흐름

- 로그인 토큰은 응답 본문 대신 httpOnly 쿠키(`sm_at`, `sm_rt`)에만 저장해, 브라우저 JS가 토큰을 읽을 수 없습니다.
- `/api/backend/*` 프록시가 쿠키의 토큰을 `Authorization` 헤더로 옮겨 전달하고, 401이면 한 번 갱신한 뒤 원래 요청을 1회 재시도합니다. 같은 토큰의 동시 갱신은 한 번으로 합칩니다([8-3](#8-3-토큰-만료-직후-요청이-겹치면-로그아웃되던-문제)).
- 소셜 로그인은 PKCE(S256)를 씁니다. verifier 원본은 프론트 서버의 httpOnly 쿠키에만 두고, 백엔드에는 해시(code_challenge)만 넘깁니다.

<details>
<summary>로그인과 API 요청 흐름 자세히 보기</summary>

![로그인과 API 요청 흐름](docs/assets/readme/auth-flow.png)

</details>

### ERD·API

데이터베이스 설계와 API 명세는 백엔드 저장소에서 관리합니다.

[ERD](https://github.com/dawn-guys/showmoa-backend#5-erd-데이터베이스-설계) · [API 명세](https://github.com/dawn-guys/showmoa-backend#9-api-명세서) · [서버 구성](https://github.com/dawn-guys/showmoa-backend#4-시스템-아키텍처)

### CI/CD

![배포 흐름 (Vercel)](docs/assets/readme/cicd.png)

- GitHub Actions 없이 Vercel Git 연동으로 배포합니다. 브랜치를 푸시하면 Preview, `main`에 머지하면 Production([showmoa.vercel.app](https://showmoa.vercel.app))에 배포됩니다.
- 타입 오류는 Vercel 빌드(`next build`)에서 걸리지만 린트는 빌드에서 돌지 않아, PR 전에 로컬에서 `pnpm lint`·`pnpm typecheck`·`pnpm build`를 실행합니다.
- 네이버 지도는 키에 등록된 도메인에서만 열려 Preview 주소에서는 확인할 수 없습니다. 지도 관련 변경은 머지 후 운영 주소에서 확인합니다.
- 운영 성능은 Vercel Speed Insights로 보고, 변경 전후 비교는 같은 조건의 Lighthouse 측정으로 합니다.

### 코드 구조와 구현 원칙

- **URL 기반 상태:** 검색 조건, 지도 위치, 오버레이 열림 상태를 URL에 두어 새로고침해도 유지됩니다. 오버레이를 여닫을 때는 주소를 바꾸기만 해(replace) 뒤로 가기 기록이 쌓이지 않습니다.
- **서버 상태 캐시:** 데이터별 캐시 시간을 따로 정하고, 4xx는 재시도하지 않습니다. 쿼리 키 팩토리로 갱신할 범위를 관리합니다.
- **실제 공연일 캘린더:** 공연 기간 전체가 아니라 공연 요일과 공휴일을 반영한 날짜에만 표시합니다. 공휴일 정보를 불러오지 못하면 요일 기준으로만 표시합니다.
- **모바일 전용 레이아웃:** 320–480px을 기준으로 하고, 폭 분기는 CSS로만 처리해 하이드레이션 불일치를 막았습니다.

[화면 명세](docs/spec) · [성능·안정화 기록](docs/phase3-todo.md) · [Lighthouse 리포트](docs/lighthouse/README.md)

## 8. 기술적 도전 및 트러블슈팅

프론트엔드 작업(이준호)에서 겪은 문제를 정리했습니다. 수치는 각 PR과 [docs/phase3-todo.md](docs/phase3-todo.md)의 측정 기록에서 가져왔습니다. Lighthouse는 모바일 기본값(1.6Mbps·CPU 4배 시뮬레이션)으로 쟀습니다.

### 8-1. 모든 화면의 LCP가 13–16초였던 문제 — 폰트 분할

- **문제:** 작업 전 Lighthouse 측정에서 모든 화면의 LCP가 13–16초였습니다. Pretendard 가변 폰트(2,010KB)를 모든 페이지가 미리 받으면서 느린 네트워크의 대역폭을 거의 다 썼고, 페이지 전송량 2.4–2.9MB 중 약 2MB가 이 폰트였습니다.
- **해결:** Pretendard를 글자 묶음(unicode-range)별 파일로 나눈 선언으로 바꿔, 화면에 쓰인 글자가 든 파일만 받게 했습니다.
- **검증 및 결과:** 화면별 폰트 전송량이 2,010KB에서 104–400KB로, LCP는 홈 16.4s → 8.5s, 검색 13.1s → 3.5s, 상세 13.9s → 5.1s, 지도 13.1s → 3.5s, 찜 14.5s → 4.9s로 줄었습니다. [#84](https://github.com/dawn-guys/showmoa-frontend/pull/84)

### 8-2. 서버 HTML이 비어 JS를 받을 때까지 빈 화면이던 문제

- **문제:** 홈·검색·지도·캘린더·찜 등 8개 화면은 서버가 보내는 HTML이 비어 있어, JS를 다 받아 실행할 때까지 빈 화면이 보였습니다.
- **해결:** 앱 전체를 감싼 `Suspense`가 원인이었습니다. URL 상태(nuqs)를 읽는 컴포넌트가 하나라도 있으면 정적 HTML에서 화면 전체가 빠졌습니다. 전체 경계를 없애고 URL 상태를 읽는 컴포넌트마다 경계를 둬, 첫 HTML에 헤더와 로딩 화면이 들어가게 했습니다. 경계를 빠뜨리면 `pnpm build`가 실패합니다.
- **검증 및 결과:** 느린 네트워크·CPU 4배 감속에서 첫 화면(FCP)이 홈 2.2s → 1.0s, 검색·찜 2.1s → 1.0s, 설정 1.9s → 1.0s로 빨라졌습니다. 대신 첫 방문의 JS 실행이 0.5–0.7초 늦어지는 것을 확인했고, 빈 화면이 1초 줄어드는 쪽을 택했습니다. [#87](https://github.com/dawn-guys/showmoa-frontend/pull/87)

### 8-3. 토큰 만료 직후 요청이 겹치면 로그아웃되던 문제

- **문제:** 액세스 토큰이 만료된 채 요청 여러 개가 동시에 나가면, 먼저 갱신한 요청이 리프레시 토큰을 교체한 뒤 옛 쿠키로 도착한 요청이 폐기된 토큰으로 다시 갱신하다 실패했습니다. 이때 새 쿠키까지 지워 로그아웃됐습니다.
- **해결:** BFF에서 같은 리프레시 토큰의 갱신을 하나로 합치고, 성공한 결과를 30초 동안 같은 토큰에 다시 돌려주도록 했습니다.
- **검증 및 결과:** 로컬 백엔드 응답을 40–200ms 늦춘 재현에서 로그아웃 비율이 찜 탭 1/8, 캘린더 탭 3/8, 찜에서 홈 탭 4/8이었는데 모두 0/8이 됐습니다. 서버 인스턴스 하나 안에서만 막히는 한계와 백엔드 쪽 보완안(직전 토큰 잠시 허용)은 PR에 기록했습니다. [#95](https://github.com/dawn-guys/showmoa-frontend/pull/95)

### 8-4. 대학로 지도 마커가 겹쳐 누르기 어렵던 문제 — 마커 묶기

- **문제:** 공연장이 몰린 대학로는 지도 첫 화면(줌 17)에서 마커 80개 중 88%가 서로 닿아 원하는 공연장을 누르기 어려웠습니다. 줌을 12까지 줄이면 마커 386개를 그리며 384ms짜리 긴 작업이 생겼습니다.
- **해결:** supercluster로 가까운 마커를 개수 마커로 묶고, 묶음을 누르면 나뉘는 줌까지 확대하게 했습니다. 묶는 거리는 44–120px을 실제 공연장 데이터로 비교해 정했고, 운영 서버에서 작은 묶음이 잘게 쪼개져 보여 60px에서 80px로 넓혔습니다.
- **검증 및 결과:** 줌 17 마커 80개(서로 닿는 비율 88%) → 14개(0%), 줌 12 마커 386개(긴 작업 384ms) → 20개(긴 작업 없음). 지도 화면의 LCP·Performance는 1.77s·99 → 1.78s·99로 그대로였습니다. [#98](https://github.com/dawn-guys/showmoa-frontend/pull/98) · [#100](https://github.com/dawn-guys/showmoa-frontend/pull/100)

### 8-5. 지도에서 상세에 갔다 오면 보던 지도가 사라지던 문제

- **문제:** 지도에서 공연을 눌러 상세로 갔다가 돌아오면 보던 지역 대신 기본 위치(혜화역)가 보이고, 위치 동의 모달이 다시 떴습니다. 위치 권한을 허용한 경우에는 현재 위치로 옮겨 갔습니다.
- **해결:** 지도 중심·줌·바텀 시트 공연장을 URL(`/map?lat=&lng=&zoom=&theatre=`)에 남겨, 돌아오면 그 값으로 지도를 엽니다. 검색 화면이 조건을 URL에 남기는 것과 같은 방식이고, 지도를 움직여도 뒤로 가기 기록은 쌓이지 않게 했습니다.
- **검증 및 결과:** 상세 → 뒤로, 다른 탭 → 뒤로, 새로고침 등 7가지 순서에서 보던 지도와 공연장이 유지되고, 지도를 세 번 옮겨도 뒤로 가기 기록 수는 그대로(3 → 3)입니다. 운영 서버의 실제 네이버 지도에서도 확인했습니다. [#102](https://github.com/dawn-guys/showmoa-frontend/pull/102) · [#103](https://github.com/dawn-guys/showmoa-frontend/pull/103)

### 8-6. 같은 데이터를 다시 받고 상세가 늦게 뜨던 문제 — 캐시·프리패치

- **문제:** 비로그인으로 홈 → 상세 → 뒤로 이동하면 API 요청이 6건 나갔고, 없는 공연의 상세는 재시도 때문에 요청 4건, 8.4초 뒤에야 오류 화면이 나왔습니다. 홈에서 상세로 가면 제목이 보이기까지 0.87초가 걸렸습니다.
- **해결:** 데이터별 캐시 시간을 정하고, 4xx는 재시도하지 않고 서버·네트워크 오류만 1번 재시도하게 했습니다. 공연 카드를 누르는 순간 상세 데이터를 요청하고 카드가 가진 제목·포스터를 먼저 보여 줍니다. 캘린더는 앞뒤 달을 미리 받습니다.
- **검증 및 결과:** 홈 → 상세 → 뒤로의 요청이 6건 → 1건, 없는 공연은 4건·8.4s → 1건·1.0s, 홈 → 상세에서 제목이 보이기까지 0.87s → 0.17s, 전체 내용은 0.87s → 0.29s가 됐습니다. [#88](https://github.com/dawn-guys/showmoa-frontend/pull/88) · [#89](https://github.com/dawn-guys/showmoa-frontend/pull/89)

### 성능 작업 전후 요약

| 페이지 | Performance | LCP | 첫 화면(FCP, 실제 감속) |
| --- | :---: | :---: | :---: |
| `/` | 73 → 71 | 15.4s → 7.7s | 4.5s → 1.7s |
| `/search` | 75 → 87 | 13.1s → 3.8s | 4.2s → 1.8s |
| `/detail/3083` | 75 → 82 | 13.8s → 5.0s | 1.5s → 1.7s |
| `/map` | 75 → 93 | 13.2s → 3.2s | 4.2s → 1.8s |
| `/wishlist` | 75 → 81 | 14.6s → 4.9s | 4.3s → 1.8s |

> Lighthouse 12.8.2, 페이지별 5회 중 Performance 중앙값 회차입니다. 측정일에 따라 점수가 크게 달라져, 작업 전 빌드도 같은 날 다시 재서 번갈아 비교했습니다. FCP는 네트워크·CPU를 실제로 느리게 한 3회 중앙값입니다. `/map`은 네이버 지도 키 없이, `/wishlist`는 비로그인 화면으로 쟀습니다.
>
> 성능 예산 중 CLS(0.1 이하)는 모두 맞췄지만, Performance 90·LCP 2.5초는 `/map`을 빼면 맞추지 못했습니다. LCP 요소가 JS 실행 뒤에 나오는 구조 때문이며, 이유와 다음 방향은 [docs/phase3-todo.md](docs/phase3-todo.md)에 적었습니다.

<details>
<summary>추가 트러블슈팅 5개 사례</summary>

#### 로그인 후 보던 화면 복귀와 외부 주소 차단

로그인 화면으로 넘어온 사용자가 로그인하면 홈으로만 가던 것을, `?next=` 경로로 보던 화면에 돌려보내도록 바꿨습니다. 이 값은 누구나 바꿀 수 있어 `toSafeNextPath`가 브라우저와 같은 규칙(`URL`)으로 해석해 앱 안 경로만 허용하고, `//evil.com`, `/\evil.com` 같은 우회 형태도 막습니다(경로 검사 28가지). 소셜 로그인은 돌아갈 경로를 httpOnly 쿠키에 10분간 담아 콜백에서 씁니다. [#91](https://github.com/dawn-guys/showmoa-frontend/pull/91)

#### 인앱 브라우저의 Google 로그인 제한

카카오톡·인스타그램처럼 앱 안에서 열린 화면에서는 Google 로그인이 막힐 수 있습니다. 어느 앱에서 막히는지 확정할 수 없어 Google 버튼은 숨기지 않고, 해당 화면에서만 안내와 "브라우저에서 열기"(카카오톡은 `kakaotalk://web/openExternal`, 안드로이드는 `intent://`)·"주소 복사하기"를 보여 줍니다. User-Agent를 바꿔 인앱 브라우저 13종에서는 안내가 나오고 일반 브라우저 6종에서는 나오지 않는 것을 확인했습니다. 실제 기기에서 막히는지는 아직 확인하지 못했습니다. [#92](https://github.com/dawn-guys/showmoa-frontend/pull/92)

#### 네이버 지도 컨테이너 높이가 0이 되던 문제

타일 요청은 모두 200인데 지도가 흰 화면으로만 보였습니다. 런타임 로그로 보니 지도를 만드는 순간 컨테이너 높이가 898px에서 0으로 줄었습니다. 네이버 지도가 컨테이너에 `position: relative`를 덮어써 `absolute inset-0`으로 잡던 높이가 사라진 것이라, 크기를 잡는 래퍼 안에 `size-full` 지도 div를 두는 구조로 바꿨습니다.

#### 지도 스타일 요청 400

`/map`에서 400이 나 처음에는 스크립트 재마운트를 의심했지만, 실제 요청 URL을 확인하니 커스텀 스타일 요청(`/v3/styler/props`)에 스타일 ID 대신 예전 클라이언트 ID가 들어가 있었습니다. 잘못된 `NEXT_PUBLIC_NAVER_MAP_STYLE_ID` 값을 지워 해결했습니다. 이 변수에는 스타일 에디터에서 발급한 스타일 ID만 넣고, 없으면 비워 둡니다.

#### 에디터에서만 나던 `naver` 타입 오류

에디터는 `naver` 네임스페이스를 찾지 못한다고 표시했지만 `pnpm typecheck`는 통과했습니다. `@types/navermaps`가 참조하는 `@types/geojson`이 설치돼 있지 않았고, `skipLibCheck` 때문에 CLI에서는 드러나지 않았습니다. 빠진 타입 패키지를 추가하고 지도 파일에 타입 참조를 명시했습니다.

</details>

## 9. 실행 방법 및 관련 문서

실행 환경: Node.js 20.9 이상, pnpm 10.15.0

```bash
git clone https://github.com/dawn-guys/showmoa-frontend.git
cd showmoa-frontend
corepack enable
pnpm install
cp .env.local.example .env.local
pnpm dev
```

기본 주소는 `http://localhost:3000`입니다. `BACKEND_API_URL`을 비워 두면 배포된 개발 백엔드에 붙습니다.

| 환경변수 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_NAVER_MAP_CLIENT_ID` | 네이버 지도 JS API v3 클라이언트 ID. 키에 등록된 도메인(로컬은 `http://localhost:3000`)에서만 지도가 열립니다 |
| `NEXT_PUBLIC_NAVER_MAP_STYLE_ID` | 네이버 지도 스타일 에디터의 스타일 ID. 비우면 기본 스타일 |
| `NEXT_PUBLIC_FIREBASE_*` | 웹 푸시(FCM)용 웹 앱 설정과 VAPID 공개 키. 5개 중 하나라도 비우면 알림 토글을 숨깁니다 |
| `BACKEND_API_URL` | 백엔드 주소. 서버에서만 읽으며, 비우면 배포된 개발 백엔드 |
| `AUTH_REFRESH_MAX_AGE_SECONDS` | 리프레시 토큰 쿠키(`sm_rt`) 수명(초). 기본 14일(1209600) |

| 명령 | 용도 |
| --- | --- |
| `pnpm dev` | 개발 서버 |
| `pnpm build && pnpm start` | 프로덕션 빌드 확인 (PWA·성능 측정) |
| `pnpm lint` · `pnpm typecheck` | ESLint · 타입 검사 |
| `pnpm format` | Prettier로 정리 |

| 문서 | 링크 |
| --- | --- |
| 화면별 기능 명세 | [docs/spec](docs/spec) |
| 실제 API 연동과 직접 테스트 기록 | [docs/phase2-todo.md](docs/phase2-todo.md) |
| 성능·안정화 작업과 측정 기록 | [docs/phase3-todo.md](docs/phase3-todo.md) |
| Lighthouse 측정 방법과 리포트 | [docs/lighthouse/README.md](docs/lighthouse/README.md) |
| 백엔드 (API·ERD·서버 배포) | [showmoa-backend](https://github.com/dawn-guys/showmoa-backend) |
| 공연 데이터 출처 | [KOPIS 공연예술통합전산망](https://www.kopis.or.kr) |
