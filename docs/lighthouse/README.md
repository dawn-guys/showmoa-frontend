# Lighthouse 측정 기록

Phase 3 작업 전후를 같은 조건으로 비교하기 위한 리포트를 모아 둔다. 중앙값 비교표는 `docs/phase3-todo.md` 맨 아래에 있다.

## 측정 방법

- 서버: `pnpm build && pnpm start` (로컬 프로덕션 서버). 백엔드는 `.env.local` 없이 기본값인 dev 서버(`showmoa-dev.duckdns.org`)를 쓴다.
- 도구: Lighthouse 12.8.2 CLI. Lighthouse가 새 프로필로 띄운 헤드리스 Chrome 158이라 확장 프로그램이 없다.
- 설정: 모바일 기본값이다. 시뮬레이션 스로틀링(RTT 150ms, 다운로드 1.6Mbps, CPU 4배)을 쓴다.
- 카테고리: Performance, Accessibility, Best Practices, SEO
- 페이지마다 5회 재고, Performance 점수가 중앙값인 회차의 값을 비교표에 적고 그 리포트를 저장한다.
- 측정 전에 페이지마다 한 번씩 요청해 서버를 데운다.

```bash
npx lighthouse http://localhost:3000<경로> \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output=html --output-path=./<page>-<회차> \
  --chrome-flags="--headless=new"
```

대상 경로: `/`, `/search`, `/detail/3083`, `/map`, `/wishlist`

## 파일

| 파일 | 내용 |
| --- | --- |
| `<page>-before.html` | 기준 측정 (#72). 2026-12-20, main `e6bd509` |
| `<page>-after.html` | 최종 측정 (#81) |

## 측정 조건에서 주의할 점

- Next.js 16 빌드 출력에는 라우트별 First Load JS가 없다. 그래서 JS 크기는 Lighthouse의 페이지별 스크립트 전송량(압축)으로 적는다.
- 서버와 Lighthouse를 같은 PC에서 함께 돌린다. 일부 회차에 "CPU가 예상보다 느리다" 경고가 있었고, TBT는 회차마다 편차가 크다.
- `/_vercel/speed-insights/script.js` 404는 로컬 서버에서만 나는 오류이고, Best Practices 점수에 영향을 준다.
- `/map`은 네이버 지도 클라이언트 ID 없이 쟀다. 지도 스크립트와 공연장 요청이 빠진 상태다.
- `/wishlist`는 비로그인 안내 화면이다.
- 측정할 때 `main`의 해시는 `cb8ce69`였다. 그 뒤 커밋 메시지만 정리하면서 `e6bd509`로 바뀌었고 파일 내용은 같다.
- TBT와 Performance 점수는 PC 상태에 따라 크게 달라진다. 같은 빌드의 `/search` TBT가 12-20에는 601ms, 12-21에는 125ms(1회)였다. 최종 측정(#81) 때는 작업 전 빌드도 같은 날 다시 재서 비교한다.

## 기준 측정 회차별 값 (2026-12-20, `e6bd509`)

| 페이지 | 회차 | Perf | LCP | TBT | CLS | FCP | Speed Index |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 1 | 69 | 15.25s | 193ms | 0.000 | 1.29s | 4.32s |
| `/` | 2 | 72 | 16.52s | 198ms | 0.001 | 0.77s | 1.88s |
| `/` | 3 | 70 | 15.92s | 205ms | 0.000 | 0.77s | 4.15s |
| `/` | 4 (중앙값) | 71 | 16.45s | 209ms | 0.001 | 1.29s | 2.46s |
| `/` | 5 | 71 | 15.10s | 207ms | 0.001 | 1.29s | 2.39s |
| `/search` | 1 | 58 | 13.14s | 691ms | 0.000 | 0.77s | 2.06s |
| `/search` | 2 | 59 | 13.06s | 618ms | 0.000 | 0.76s | 1.72s |
| `/search` | 3 | 61 | 13.06s | 532ms | 0.000 | 1.31s | 2.17s |
| `/search` | 4 (중앙값) | 59 | 13.06s | 601ms | 0.000 | 1.33s | 1.99s |
| `/search` | 5 | 60 | 13.14s | 566ms | 0.000 | 1.34s | 2.13s |
| `/detail/3083` | 1 | 60 | 13.89s | 581ms | 0.000 | 0.77s | 1.65s |
| `/detail/3083` | 2 | 64 | 13.89s | 432ms | 0.000 | 0.77s | 1.54s |
| `/detail/3083` | 3 (중앙값) | 62 | 13.89s | 510ms | 0.000 | 0.76s | 1.74s |
| `/detail/3083` | 4 | 64 | 13.89s | 441ms | 0.000 | 0.77s | 1.56s |
| `/detail/3083` | 5 | 58 | 13.89s | 677ms | 0.000 | 0.77s | 1.89s |
| `/map` | 1 (중앙값) | 64 | 13.06s | 428ms | 0.000 | 0.77s | 1.96s |
| `/map` | 2 | 65 | 13.07s | 413ms | 0.001 | 0.77s | 1.22s |
| `/map` | 3 | 62 | 13.07s | 501ms | 0.000 | 0.77s | 1.79s |
| `/map` | 4 | 62 | 13.07s | 519ms | 0.000 | 0.77s | 1.74s |
| `/map` | 5 | 66 | 13.07s | 390ms | 0.000 | 0.77s | 1.91s |
| `/wishlist` | 1 | 61 | 14.42s | 548ms | 0.000 | 0.77s | 0.83s |
| `/wishlist` | 2 | 59 | 14.49s | 644ms | 0.000 | 0.77s | 0.83s |
| `/wishlist` | 3 (중앙값) | 59 | 14.49s | 629ms | 0.000 | 0.77s | 0.77s |
| `/wishlist` | 4 | 56 | 14.41s | 774ms | 0.000 | 0.76s | 0.81s |
| `/wishlist` | 5 | 59 | 14.57s | 623ms | 0.000 | 0.77s | 0.77s |
