# 02. 퍼블리싱 검토와 구현안 (2라운드)

작성: 퍼블리싱 담당 · 2026-12-29
기준: 기준 문서(5장 "스크롤 효과" 포함), `01-planning.md`, `01-design.md`(7.1 포함), `02-design-reply.md`, `design/home.html`과 `design/board.html`의 10:55 수정판

- `01-development.md`는 작성 시점에 없었다. 7장은 화면 쪽에서 먼저 적은 요청이다.
- 측정 환경: Windows 10 PC, Chrome 159 화면 없는 모드. **Safari, Firefox, 삼성 인터넷, 실제 휴대전화, 화면 낭독기로는 확인하지 않았다.**
- 반영한 결정: 방문자 메뉴에 나눔마당 하위 이름을 보내지 않는다. "새 글"은 24시간 이내다. `/nanum`에는 글쓰기 단추(누르면 게시판 선택)와 "공지 전체 보기"를 두고, 검색과 쪽 번호는 두지 않는다.

---

## 1. 시안에서 찾은 문제

심각도: **높음** = 내용이나 기능을 쓸 수 없는 경우가 있다 / **중간** = 불편하거나 잘못 읽힌다 / **낮음** = 구현하면서 바로잡는다.

### 1.1 높음

| # | 문제 | 근거 | 해결안 |
|---|---|---|---|
| H1 | 글자를 200%로 키우면 세로쓰기 시가 화면을 넘는다. 문서 전체에 가로 스크롤이 생긴다 | 루트 글자 200%에서 문서 폭이 375px 화면은 648px, 1440px 화면은 2003px(수정 전 판 측정). 시 구조는 그대로이고 수정판 1440px에서도 가로 스크롤을 봤다. 768px에서는 "메뉴" 단추가 화면에 보이지 않았다. 원인은 `.poem .v`의 고정 높이 290/250px. 기획 C7 위반 | 높이를 rem으로 바꾸고, 시 칸을 컨테이너 쿼리(rem)로 재서 좁으면 가로쓰기로 바꾼다 |
| H2 | 768px 폭에서 글자를 200%로 키우면 바람길 낱말끼리 겹치고 "육아"가 오른쪽 끝에 걸린다 | 수정판 768×1024 화면에서 확인. 1440px 200%에서는 겹치지 않았다 | 폭 조건을 px가 아니라 글자 크기에 비례하는 컨테이너 쿼리로 건다. 자세한 조건은 2.2 |
| H3 | "구름 멈추기"를 누르면 스크롤 구름까지 멈춘다. 갈라진 채로 멈추면 맨 위로 돌아와도 갈라져 있다 | 300px 지점에서 멈추고 맨 위로 올리니 구름이 `-201px, 12px`에 그대로 있었다. 멈추지 않으면 0으로 돌아온다. `.still .sky svg`가 두 애니메이션을 모두 멈추기 때문이다 | 스크롤 효과가 걸린 구름은 `animation-play-state: paused, running`으로 자동 움직임만 멈춘다 |
| H4 | 1024px 이상 터치 기기(가로로 든 태블릿)에서 하위 메뉴를 열기 어렵다. 누르면 바로 이동한다. Esc로도 닫히지 않는다 | `:hover`와 `:focus-within`만으로 열린다. Esc는 디자인 담당도 한계로 적었다 | 메뉴 링크 옆에 펼침 버튼(`aria-expanded`)을 둔다. 마우스는 올리면 열리고, 키보드와 터치는 버튼으로 연다. Esc로 닫고 초점을 버튼에 돌려준다 |
| H5 | 휴대전화 메뉴에서 `/practice`(수련 한눈에 보기)로 갈 길이 없다 | `dialog.menu`의 큰 메뉴 이름이 링크가 아닌 `<h2>`다 | 큰 메뉴 이름도 링크로 만든다 |

### 1.2 중간

| # | 문제 | 해결안 |
|---|---|---|
| M1 | 첫 화면의 `h1`, 예배 안내, 주 버튼이 `<main>` 밖(`.hero`)에 있다. 나눔마당의 `h1`과 "글쓰기", 첫 화면 끝의 성경 구절도 밖에 있다. 건너뛰기 링크를 누르면 가장 중요한 내용을 지나친다 | `<header>`와 `<main>`을 형제로 두고 hero, 화면 제목, 저녁 하늘을 `main` 안에 넣는다. 머리글 효과는 `scroll(root)`를 쓰므로 hero 밖으로 옮겨도 동작한다 |
| M2 | 동작 줄이기를 켜거나 스크롤 효과를 지원하지 않으면 머리글이 고정되지 않는다(동작 줄이기에서 `position: relative`로 확인). 고정 메뉴는 장식이 아니라 기능이다 | 고정(`position: fixed`)과 `scroll-padding-top`은 기본 CSS로 옮긴다. 얇아지는 효과만 `@supports` 안에 둔다. 효과가 없으면 흰 바탕을 항상 보인다 |
| M3 | 선이 닿기 전의 바람길 낱말은 투명도 20%라 대비가 1.4:1이다. 사용자가 그 지점에서 멈추면 읽기 어려운 링크로 남는다 | 시작값을 **0.6**(3.2:1)으로 올린다. 큰 글자 기준 3:1을 넘으면서 또렷해지는 변화는 남는다 |
| M4 | 주 메뉴를 키보드로 지나려면 하위 메뉴를 모두 거쳐야 한다. 건너뛰기 링크가 있어 막히지는 않는다 | H4의 버튼을 쓰면 닫힌 하위 메뉴는 초점을 받지 않는다 |
| M5 | 목록 한 줄 전체가 링크 하나여서, 화면 낭독기가 게시판·제목·첨부·댓글 수·글쓴이·날짜를 한 링크 이름으로 이어 읽을 수 있다. 모바일은 `order:-1`로 보이는 순서와 문서 순서도 다르다 | 문서 순서를 제목 → 게시판 → 글쓴이 → 날짜로 바꾸고 **제목만 링크**로 한다. `::after`로 누르는 영역을 줄 전체에 넓힌다 |
| M6 | `[aria-invalid]` 선택자가 `aria-invalid="false"`에도 걸린다. React는 `false`를 속성으로 출력하므로 정상 칸도 오류로 보인다 | `[aria-invalid="true"]`로 쓴다 |
| M7 | 보내는 동안 버튼에 `disabled`를 주면 브라우저에 따라 초점을 잃고 "올리는 중"이 읽히지 않을 수 있다 | `aria-disabled`와 중복 제출 차단을 쓰고 진행 상태를 `role="status"`로 알린다 |
| M8 | 게시판 메뉴의 `<details open>`을 JS로 닫는다. 휴대전화에서 펼쳐졌다가 닫히며 화면이 밀린다 | PC용 `<nav>`와 모바일용 `<details>`(기본 닫힘)를 따로 그리고 CSS로 하나만 보인다. 펼침 칸 이름은 "게시판: 우리의 묵상"으로 적는다 |
| M9 | "구름 멈추기"는 글자와 `aria-pressed`가 함께 바뀐다. "구름 움직이기, 눌림"으로 읽혀 상태가 거꾸로 들린다 | 글자만 바꾸고 `aria-pressed`는 뺀다. 고른 값은 기기에 기억한다 |
| M10 | 글 고치기가 `<button>`이고, 댓글마다 이름이 같은 "고치기", "지우기"가 되풀이된다 | 글 고치기는 링크로 한다. 댓글 버튼에는 "교인 다 님의 댓글 고치기"처럼 숨긴 글자를 더한다 |
| M11 | 나눔마당의 "31일 목", "12월 27일"에 `datetime`이 없다. 이 글자는 `<time>`이 정한 형식이 아니다 | 모든 날짜를 `<DateText>` 하나로 만들고 항상 `datetime`을 넣는다 |

### 1.3 낮음

- 시의 연 구분이 `<span>&nbsp;</span>`이다. 연마다 `<p>`를 나누고 여백으로 띄운다.
- 쪽 번호에 `aria-label="3쪽"`을 붙인다.
- 전체 화면 메뉴는 dialog와 nav가 같은 이름을 두 번 읽는다. nav 쪽 이름을 뺀다. 주소가 바뀌면 메뉴를 닫는다.
- `.field input` 스타일이 체크박스에도 적용된다. 종류별로 나눈다.
- 댓글 올리기 버튼은 `float` 대신 flex로 정렬한다.

### 1.4 문제가 없었던 부분

- 수정 전 판의 1440, 1024, 768, 375px 두 시안에 가로 스크롤이 없었다. 수정판 첫 화면도 맨 아래까지 내린 상태에서 넘치지 않았다(기본 글자 크기).
- 누르는 영역은 시 제목 링크(폭 40px)를 빼고 44px 이상이었다.
- 375×667 첫 화면에 교회 이름, 주 버튼, 예배 안내가 스크롤 없이 들어온다. 디자인 담당의 확인과 같다.
- 200%에서 나눔마당과 글 읽기는 가로로 넘치지 않는다.
- `hidden` 대신 `clip`을 쓴 것, `animation` 뒤에 timeline과 range를 둔 것, 초점이 간 낱말을 바로 또렷하게 하는 것은 그대로 쓴다.

---

## 2. 퍼블리싱에 남긴 질문의 답

### 2.1 구름: **이미지로 굽는다**

SVG 필터는 제작 원본으로만 쓰고, 사이트에는 투명 이미지(AVIF, 대체 WebP) 7장을 싣는다. 첫 화면 4장(먼, 가운데 좌·우, 앞), 저녁 3장(먼 좌·우, 어두운 구름)이다. 나눔마당용 1장과 앨범 영상 칸용 1장은 따로 굽는다.

첫 화면을 끝까지 스크롤하며 CPU 4배 감속으로 잰 값(각 2회)이다. 구운 이미지는 시안의 SVG 자리에 시험 삼아 넣었다.

| 화면 | 항목 | SVG 필터 | 구운 이미지 | 구름 없음 |
|---|---|---|---|---|
| 375px, 3배 화소 | 화면 조각 그리기 합계 | 61 / 70ms | 12 / 12ms | 11 / 11ms |
| 375px, 3배 화소 | 스타일 계산 합계 | 408 / 411ms | 399 / 358ms | 157 / 149ms |
| 1440px | 화면 조각 그리기 합계 | 10 / 10ms | 10 / 27ms | 12 / 15ms |

- 휴대전화 크기에서는 그리기 비용이 약 5분의 1로 줄어 구름이 없는 화면과 비슷해진다. **1440px에서는 차이를 확인하지 못했다.** 이 PC에서 필터 때문에 눈에 띄게 끊긴다는 증거도 없다.
- 값은 PC 상태에 따라 크게 흔들렸다. 먼저 잰 회차에서는 같은 화면의 스타일 계산이 4배쯤 나왔다. 절대값보다 같은 회차 안의 비교로 읽어야 한다.
- Safari와 저사양 기기는 재지 못했다. 필터는 브라우저 구현에 결과와 속도를 맡기지만 이미지는 그렇지 않다. 재지 못한 위험을 줄이는 것이 이미지를 고른 두 번째 이유다.
- 단점은 용량이다. 첫 화면의 필터 원본은 압축하면 수 KB지만 이미지는 아래와 같다.

| 7장 합계 | AVIF(품질 60) | WebP(품질 78) |
|---|---|---|
| 원래 크기 | 74KB | 217KB |
| 55% 크기(모바일용) | 45KB | 102KB |

구현 규칙:

- `scripts/bake-clouds`로 굽고 원본 SVG도 보관한다. 구름은 확정된 시안을 쓴다.
- **필터 영역 전체를 굽고 빈 곳만 잘라 낸다.** viewBox 0~2400 × 0~760으로 자르면 안 된다. 구름은 왼쪽 밖(x가 음수)과 아래(y 914까지)로 이어지고, 앞 구름은 스크롤하면 120px 올라와 잘린 밑면이 보이게 된다.
- 첫 화면 구름은 바로 받되 `fetchPriority="low"`로 글꼴과 글자를 앞세운다. 저녁 구름은 `loading="lazy"`로 둔다. `<picture>`와 `alt=""`를 쓰고 `next/image`는 거치지 않는다.
- 시험 이미지(원래 크기 AVIF)를 넣은 첫 화면을 1440px과 375px에서 눈으로 보았고, 색 띠나 잘린 경계는 보이지 않았다. 저녁 구름과 55% 크기의 화질은 아직 보지 않았으므로 구현 때 원본과 나란히 비교한다.

### 2.2 바람길은 수련이 늘거나 이름이 길어져도 유지되는가

**아니다.** 지금 좌표는 5개, 두 글자 이하에 맞춘 값이고 게시판 이름은 관리자가 바꿀 수 있다.

- 게시판이 정확히 5개이고 이름이 모두 4자 이하이며, 구역 폭이 충분할 때(컨테이너 쿼리, 시작값 60rem) 바람길로 보인다. 4자와 60rem은 구현할 때 겹침을 보고 맞춘다.
- 그 밖에는 모바일과 같은 세로 흐름으로 바꾼다. 이 흐름이 기본이고 바람길이 덧입히는 모양이다. 태블릿 세로(768px)는 기본 글자 크기에서도 세로 흐름이 된다.
- 좌표와 등장 지점은 인라인 style 대신 `nth-child` CSS에 둔다. `100vw`는 스크롤바 폭을 포함하므로 `cqw`로 바꾼다.

### 2.3 세로쓰기 시

- `writing-mode: vertical-rl`은 Chrome 48, Safari 9, Firefox 43부터 지원한다. 삼성 인터넷은 바탕 Chromium 판을 따른다. ([MDN 호환 자료](https://github.com/mdn/browser-compat-data), 2026-12-29 확인)
- 지원 표는 문장부호의 모양까지 보장하지 않는다. **iOS Safari와 삼성 인터넷 실기기 확인은 못 했다.** 9장 확인 항목으로 남긴다.
- 첫 화면에서만 세로로 쓴다. 14자·8줄 규칙은 서버에서 판단하고, 폭이 모자라면 CSS가 가로로 바꾼다. 숫자나 영문이 든 시도 가로로 쓴다.
- 시 읽기 화면은 가로쓰기로 둔다. 긴 시를 세로로 쓰면 가로 스크롤이 생긴다.

### 2.4 글꼴

**나눠 받을 수 있다. Noto Serif KR은 600 한 굵기로 줄인다.**

| 확인한 것 (수정 전 판) | 결과 |
|---|---|
| 첫 화면이 받은 글꼴 | 명조 11개 412KB, Pretendard 13개 341KB |
| 나눔마당이 받은 글꼴 | 명조 9개 332KB, Pretendard 14개 377KB |
| 굵기를 줄인 효과 | 같은 번호의 조각 하나가 400·600·700 요청에서는 45.8KB, 600만 요청하면 24.5KB. 명조 용량이 절반 가까이 줄 것으로 **추정**한다 |

- **명조**: `next/font/google`의 `Noto_Serif_KR({ weight: '600', preload: false, variable: '--font-serif' })`. 빌드할 때 내려받아 직접 제공하므로 방문자 브라우저가 Google에 접속하지 않는다. `subsets`는 미리 받을 묶음을 고르는 값이고, 이 글꼴의 목록에는 korean이 없다. 빌드 결과에 한글 조각이 들어 있는지 첫 단계에서 확인한다. 빌드 컴퓨터에는 인터넷이 필요하다. ([Next.js 글꼴 문서](https://nextjs.org/docs/app/api-reference/components/font), 2026-12-29 확인)
- **Pretendard**: npm `pretendard` 1.3.9의 가변 dynamic-subset CSS(조각 92개)를 전역에서 불러온다. `next/font/local`로 전체 파일을 쓰면 약 2MB를 한 번에 받으므로 쓰지 않는다.
- 시안의 명조 700(로고)과 400(시, 인용)은 600이 된다.
- 자동 대체 글꼴 보정은 Arial·Times 기준이라 한글 폭까지 맞춘다고 기대하지 않는다. 글꼴이 바뀔 때의 밀림(CLS)을 재고, 크면 `size-adjust`를 직접 맞춘다.

### 2.5 기획 문서 중 퍼블리싱이 답할 것

- **"나갈까요?" 문구**: 창을 닫거나 새로고침할 때는 브라우저가 정한 문구만 나온다. 기획 5.5 문구는 사이트 안에서 이동할 때만 쓸 수 있다.
- **글을 쓰다 로그인이 풀린 경우**: 화면을 이동시키지 않고 저장하면 내용이 남는다. 서버가 로그인 화면으로 redirect하지 않고 "로그인 풀림" 결과를 돌려줘야 한다.

---

## 3. CSS 방식과 토큰

**전역 토큰 + CSS Modules**로 한다. Next.js 문서는 Tailwind를 권하지만, 시안이 이미 이름 붙은 CSS와 값으로 만들어졌다. 옮겨 적으며 생기는 차이를 줄이는 쪽을 골랐다.

```
app/layout.tsx        전역 CSS를 불러오는 유일한 곳
styles/tokens.css     색, 글자, 간격, 폭, 움직임 시간
styles/base.css       초기화, 본문 글자, 초점, 숨긴 글자, 건너뛰기 링크
styles/prose.css      저장된 HTML 본문 (.prose 안쪽만)
styles/motion.css     자동·스크롤 움직임 전부. @keyframes도 여기에만 둔다
components/**/X.module.css
```

| 묶음 | 토큰 |
|---|---|
| 색 | 디자인 문서 2장 이름 그대로: `--paper --sky --sky-mid --sky-deep --teal --teal-hover --teal-active --teal-link --dot --ink --ink-soft --line --line-strong --error --disabled-bg --disabled-ink --focus` |
| 글자 | `--font-serif --font-sans`, `--text-hero --text-title --text-section --text-post --text-h3 --text-read --text-base --text-sub` |
| 간격 | `--s-1`~`--s-10` = 4, 8, 12, 20, 28, 36, 48, 64, 96, 112px. rem으로 적는다 |
| 배치 | `--gutter --max --read-max`(704px) `--radius`(4px) `--tap`(44px) `--head`(88px, 1023px 이하 68px) |

- 화면 구분점: 767 / 899 / 1023 / 1180px. 부품 내부는 컨테이너 쿼리를 먼저 쓴다. 부품 바깥 여백은 쓰는 쪽이 정한다.
- CSS 순서는 불러오는 순서를 따르고 개발과 운영이 다를 수 있다. 화면 확인은 `next build` 결과로 한다. ([Next.js CSS 문서](https://nextjs.org/docs/app/getting-started/css), 2026-12-29 확인)
- Next.js 기본 지원 범위는 Chrome 111, Edge 111, Firefox 111, Safari 16.4 이상이다. `:has()`는 Firefox 121부터이므로 꾸밈에만 쓴다. `text-wrap: balance`(Safari 17.5부터)는 없어도 줄만 다르게 나뉜다. ([지원 브라우저](https://nextjs.org/docs/architecture/supported-browsers), 2026-12-29 확인)

---

## 4. 공통 컴포넌트

S = 서버, C = 클라이언트. 화면(`page.tsx`)과 레이아웃은 모두 서버 컴포넌트다. **C에 넘긴 props는 HTML에 그대로 실리므로 권한 없는 데이터를 넘기고 화면에서 숨기면 안 된다.**

### 뼈대와 이동

| 이름 | 구분 | props | 상태 |
|---|---|---|---|
| `SiteHeader` | S | `menu, viewer, tone: 'sky' \| 'plain'` | 방문자, 승인 대기, 교인, 관리자 |
| `MainNav` | C | `menu` | 하위 메뉴 닫힘·열림, 현재 메뉴, "교인" 표시 |
| `MenuDialog` | C | `menu, viewer` | 닫힘·열림. 주소가 바뀌면 닫힘 |
| `SiteFooter` | S | `church` | 주소·연락처 있음·없음 |
| `PageTitle` | S | `title, intro?, action?, cloud?` | |
| `BoardNav` | S | `items, current` | PC 목록, 모바일 펼침 칸, 새 글 점 |
| `WritePicker` | C | `boards: {name, href}[]` | 닫힘·열림. `/nanum`의 글쓰기 단추. 쓸 수 있는 게시판만 링크로 보인다 |
| `Pager` | S | `page, totalPages, makeHref` | 처음, 가운데, 끝, 한 쪽뿐이면 숨김 |
| `MonthNav` | S | `month, makeHref` | 이전 달, 다음 달, 오늘 |

### 글과 목록

| 이름 | 구분 | props | 상태 |
|---|---|---|---|
| `PostList` / `PostRow` | S | `posts, showBoard?, showExcerpt?, showAuthor` | 고정, 새 글, 첨부, 댓글 0, 읽은 글 |
| `AlbumGrid` | S | `posts` | 사진, 여러 장, 영상만, 영상 포함, 불러오기 실패 |
| `PhotoViewer` | C | `photos` | 닫힘·열림, 처음, 끝. 화살표와 Esc |
| `YearTabs` | S | `years, current` | 선택됨 |
| `SearchForm` | S | `action, query, label` | GET 폼이라 JS 없이 동작. `/board/[slug]`에서만 사용 |
| `Prose` | S | `html` | 정화된 본문 |
| `ReadingSize` | C | 없음 | 18·21·24px, 기기에 기억 |
| `VideoFrame` | C | `videoId, title` | "영상 보기"를 누르기 전, 재생 |
| `FileList` | S | `files` | 없으면 그리지 않음 |
| `CommentList` / `CommentItem` | S / C | `comments` / `comment` | 읽기, 고치는 중, 지우는 중, 오류 |
| `EventList` | S | `events, openId?` | 펼침, "교인" 표시, 빈 달 |
| `MonthCalendar` | S | `month, events` | 오늘, 두 건 이하, "외 n건", 여러 날 띠, 다른 달 |
| `Facts` | S | `items: {label, value?}[], editHref?` | 값 있음, 준비 중, 관리자 `입력하기` |
| `EmptyState` | S | `text, action?` | |
| `DateText` | S | `value, format` | 오늘, 어제, 올해, 다른 해. 한국 시간 |

### 입력과 알림

| 이름 | 구분 | props | 상태 |
|---|---|---|---|
| `Button` / `ButtonLink` | S | `variant: 'primary' \| 'line' \| 'text' \| 'danger', size` | 기본, 올림, 누름, 초점, 사용 안 함 |
| `SubmitButton` | C | `label, pendingLabel` | 보내는 중 |
| `Field` | S | `label, name, hint?, error?, required?` | 정상, 오류, 읽기 전용. input·textarea·select 공통 |
| `PasswordField` | C | `label, name, hint?, error?` | 가림, 보임 |
| `CheckField`, `RadioGroup` | S | `label, name, options, error?` | 말머리 선택은 라디오로 만든다 |
| `FormMessage` | C | `kind, text` | 오류는 잘못된 첫 칸으로 초점 이동, 성공은 `role="status"` |
| `Editor` | C | `name, initialHtml, error?` | 편집, 오류. 도구 다섯 개 |
| `FileUploader` | C | `accept, maxBytes, initial` | 대기, 올리는 중(%), 완료, 실패·다시 시도, 빼기 |
| `ConfirmDialog` | C | `text, confirmLabel, onConfirm` | `<dialog>`. 첫 초점은 취소 |
| `CopyButton` | C | `text, label` | 복사 전, 복사함, 실패 |

### 하늘과 움직임

| 이름 | 구분 | props | 상태 |
|---|---|---|---|
| `CloudLayers` | S | `scene: 'morning' \| 'dusk' \| 'nanum' \| 'quiet'` | 움직임, 멈춤. quiet는 로그인용 한 층, 항상 정지 |
| `CloudToggle` | C | 없음 | 멈추기, 움직이기. 동작 줄이기에서는 숨김 |
| `WindPath` | S | `items` | 바람길, 세로 흐름 |
| `VerticalPoem` | S | `title, stanzas, vertical` | 세로, 가로 |
| `ReadingProgress` | S | 없음 | 글 읽기 전용. 스크롤 효과를 지원할 때만 보임. `aria-hidden` |

구현 주의:

- React는 폼 action이 끝나면 제어하지 않는 입력칸을 초기화한다. 입력 오류 때 받은 값을 `defaultValue`로 되돌려야 기획 B6을 만족한다. 글쓰기 본문과 첨부는 클라이언트 상태로 들고 있는다.
- 글자 크기와 구름 멈춤은 첫 그리기 전에 작은 인라인 스크립트로 `<html data-read data-cloud>`에 적용하고 `suppressHydrationWarning`을 붙인다. ([Next.js 안내](https://nextjs.org/docs/app/guides/preventing-flash-before-hydration), 2026-12-29 확인)
- 교인 전용 사진은 `next/image` 최적화를 쓰지 않는다. 기본 최적화 서버는 원본을 받을 때 요청 헤더를 전달하지 않으며, 문서도 인증이 필요한 이미지에는 `unoptimized`를 안내한다. ([Next.js 이미지 문서](https://nextjs.org/docs/app/api-reference/components/image), 2026-12-29 확인)
- 권한 없음 화면에 `forbidden()`을 쓰지 않는다. 아직 실험 기능이고 운영에 권하지 않는다. 일반 컴포넌트로 그린다. ([Next.js forbidden](https://nextjs.org/docs/app/api-reference/functions/forbidden), 2026-12-29 확인)
- 시안의 `data-when`과 `.filled`는 옮기지 않는다. 서버에서 필요한 부분만 그린다.

---

## 5. 스크롤 효과

### 5.1 브라우저 지원

| 기능 | Chrome | Safari (iOS 포함) | Firefox | 삼성 인터넷 |
|---|---|---|---|---|
| `animation-timeline`, `scroll()`, `view()` | 115 | 26 | 159 | 23 |
| `view-timeline` | 115 | 26 | 159 | 23 |
| `animation-range` | 115 | 26 | 159 | 23 |
| `timeline-scope` (시안에서 쓰지 않음) | 116 | 26 | 159 | 24 |
| `overflow: clip` | 90 | 16 | 81 | Chromium 판을 따름 |

- 출처: [MDN browser-compat-data](https://github.com/mdn/browser-compat-data), 2026-12-29 확인. MDN 자료는 삼성 인터넷을 Chromium 값으로 계산한다. 23은 Chromium 115, 24는 117이므로 표처럼 환산했다. 삼성 인터넷에서 직접 확인한 값이 아니다.
- [MDN animation-timeline](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline)은 2026년 10월부터 Baseline "Newly available"로 표시한다. 2026-12-29 확인.
- Firefox 159는 2026-10-27에 나왔다. **장기 지원판(ESR) 153과 iOS 26 미만 아이폰은 지원하지 않는다.** 교인 중에 이런 기기가 있다고 보고 만든다.

### 5.2 지원하지 않는 브라우저: **대체하지 않는다**

폴리필도 작은 JS 대체도 넣지 않는다. 정적으로 완성된 화면이 기본이고, 시안처럼 `@supports`와 `prefers-reduced-motion: no-preference` 안에서만 움직임을 더한다. 자동으로 흐르는 구름은 그대로 움직인다.

이유: 효과가 없어도 빠지는 내용이 없다(M2의 고정 머리글만 기본으로 옮기면 된다). JS 대체는 오래된 기기에서만 실행되는데, 그 기기가 스크롤 계산을 가장 버거워한다.

### 5.3 시안 코드에서 고칠 것

| # | 문제 | 고치는 방법 |
|---|---|---|
| S1 | **H3**: 구름 멈추기가 스크롤 움직임까지 멈춘다 | 자동·스크롤 두 개가 걸린 요소에는 `paused, running` |
| S2 | **M2**: 고정 머리글이 효과 묶음 안에 있다 | 기본 CSS로 옮긴다 |
| S3 | **M3**: 낱말 투명도 20% | 0.6에서 시작한다 |
| S4 | 저녁 하늘이 끝까지 완성되지 않는다. PC에서 정보가 비어 있으면 바닥글이 124px이라 어두운 구름이 투명도 0.96, 5~6px 아래에서 멈춘다. 눈에 띄지는 않지만 바닥글이 더 낮아지면 커진다. 375px은 완성된다 | 끝 지점을 `entry calc(100% + 100px)` 이하로 모두 낮춘다. 바닥글 높이에 기대지 않는다 |
| S5 | 시의 행을 `nth-child(1, 2, 4, 5)`로 지정했다. 실제 시는 행과 연의 수가 다르다. 지정하지 않은 행은 기본 범위로 움직여 순서가 어긋난다 | 서버가 행마다 `--i`(순서)와 `--n`(전체 행 수)을 넣고 `calc()`로 18%~48%를 나눈다. 가로쓰기로 바뀌면 이 효과를 끈다 |
| S6 | 바람길 고정 조건이 `min-width: 768px`이라 2.2의 세로 흐름과 어긋난다 | 바람길 모양일 때만 고정한다. 두 줄로 감싼 글자까지 100svh에 들어가지 않으면 고정하지 않는다. 확인은 높이 600~700px, 글자 200%로 한다 |
| S7 | `@keyframes head-up`을 미디어 쿼리 안에서 같은 이름으로 다시 정의한다. 읽기 어렵고 CSS 변환 과정에 기대게 된다 | 하나만 두고 이동 거리를 `--head-shift` 변수로 바꾼다 |

### 5.4 두 가지 구름 움직임을 나누는 구조

**시안의 방식을 그대로 쓴다.** 자동 움직임은 `transform`, 스크롤은 `translate`로 속성이 달라 서로 덮지 않는다. 두 값이 함께 적용되는 것을 Chrome 159에서 확인했다. 요소를 겹쳐 나누지 않아도 되므로 합성 층이 늘지 않는다.

```css
.cloud { animation: drift 110s ease-in-out infinite alternate; }          /* transform만 */

@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) and (animation-range: entry) and (overflow: clip) {
    .hero .cloud-mid {
      animation: drift 110s ease-in-out infinite alternate, part linear both; /* part는 translate만 */
      animation-timeline: auto, --hero;      /* 반드시 animation 뒤에 */
      animation-range: normal, exit 0% exit 90%;
    }
    [data-cloud="still"] .hero .cloud-mid { animation-play-state: paused, running; }
  }
}
[data-cloud="still"] .cloud { animation-play-state: paused; }
```

- 규칙: `drift`에는 `transform`만, 스크롤 `@keyframes`에는 `translate`·`scale`·`opacity`만 쓴다. 같은 속성을 두 애니메이션에 쓰면 나중 것만 남는다(Chrome 159에서 확인).
- 마지막 줄은 `@supports` 안의 규칙보다 선택자 우선순위가 낮아야 한다. 구름 층마다 같은 규칙을 둔다.
- [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)는 저절로 시작해 5초 넘게 이어지고 다른 내용과 함께 보이는 움직임에 멈추는 수단을 요구한다. 자동 구름의 버튼은 계속 둔다. 화면 밖 구름은 `IntersectionObserver`로 자동 움직임만 멈춘다(`CloudToggle` 안에서 처리).

### 5.5 구현할 때 지킬 것

| 항목 | 기준 |
|---|---|
| `sticky`와 `overflow` | sticky는 `overflow`가 `hidden/scroll/auto`인 가장 가까운 조상에 붙는다([MDN position](https://developer.mozilla.org/en-US/docs/Web/CSS/position)). Chrome 159 시험에서 `hidden`은 붙지 않고 `clip`은 붙었다. 시안은 바람길, hero, 저녁 하늘에 `clip`을 써서 맞다. 앱의 바깥 레이아웃, `html`, `body`에도 `overflow-x: hidden`을 쓰지 않는다 |
| 선언 순서 | `animation`은 `animation-timeline`을 `auto`로 되돌린다([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline)). 상태 클래스에서 `animation`을 다시 쓰지 않는다 |
| 모바일 주소창 | 높이는 `svh`로 고정한다. `dvh`는 스크롤 중 높이가 바뀌어 진행 정도가 튈 수 있다. 시안이 모바일에서 고정 구역을 두지 않은 결정에 동의한다. 다만 `view()`의 비율은 화면 높이로 계산되므로 주소창이 숨을 때 시와 낱말이 튀는지 실기기로 본다 |
| Next.js CSS 처리 | CSS Modules는 `@keyframes` 이름을 바꾸고, Turbopack은 Lightning CSS로 CSS를 변환한다. 움직임은 전역 `motion.css` 한 파일에 둔다. 여러 값을 가진 timeline·range(`auto, --hero`)와 선언 순서가 변환 뒤에도 남는지는 **아직 확인하지 않았다.** 구현 첫 단계에서 `next build` 결과의 `getComputedStyle(el).animationTimeline`으로 확인한다 |
| 부드러운 이동 | `scroll-behavior: smooth`는 동작 줄이기가 꺼진 경우에만 두고, `<html data-scroll-behavior="smooth">`를 함께 넣는다. 그래야 화면을 옮길 때는 바로 이동한다([Next.js 안내](https://nextjs.org/docs/messages/missing-data-scroll-behavior)) |
| 앵커 이동 | 고정 머리글에 가리지 않도록 `scroll-padding-top: var(--head)`를 기본 CSS에 둔다. 댓글과 일정의 `#번호` 이동에도 필요하다 |

### 5.6 성능 기준과 확인 방법

시안은 스크롤하는 동안 `clip-path`(바람길 선, 시) 때문에 다시 그리기가 1440px에서 228번, 375px에서 190번 일어났다. 이 효과를 끄면 5번, 2번이었다. 한 번의 비용은 CPU 4배 감속에서 대체로 0.5ms 이하여서 **지금은 그대로 둔다.** 저사양 기기에서 끊기면 가장 먼저 뺄 효과다.

| 기준 | 목표 | 확인 방법 |
|---|---|---|
| LCP / CLS / INP | 2.5초 / 0.1 / 200ms 이하 | 앞의 둘은 Lighthouse 모바일을 운영 빌드에서 3회 재고 중간값으로 본다. INP는 메뉴와 글자 크기 버튼을 눌러 DevTools로 잰다 |
| 스크롤 끊김 | CPU 4배 감속에서 50ms 넘는 작업 0건 | DevTools Performance로 첫 화면을 끝까지 스크롤해 3회 기록한다. 다른 작업이 없는 PC에서 잰다 |
| 움직이는 속성 | `transform`, `translate`, `scale`, `opacity`만. 예외는 바람길 선과 시의 `clip-path` | `motion.css` 검토 |
| `will-change` | 구름에만 | `motion.css` 검토, Layers 패널 |
| 첫 화면 전송량 | 글꼴 600KB 이하, 구름 100KB 이하(AVIF) | Network 패널, 캐시 끔 |
| 정적 화면 | 효과가 없어도 내용과 배치가 완성됨 | ① 동작 줄이기 ② `@supports` 블록 제거 ③ 인쇄 미리보기 |

저사양 안드로이드와 iPhone 실기기 확인이 필요하다. 목표를 넘으면 시의 `clip-path`, 바람길 선, 스크롤 구름 층 순으로 뺀다.

---

## 6. 시안이 없는 화면

모양은 `02-design-reply.md` 3장을 따른다. 여기에는 다시 쓸 시안 요소와 마크업만 적는다.

| 화면 | 바탕이 되는 시안 요소 | 마크업과 구현 |
|---|---|---|
| 로그인, 가입, 재설정 | `.top.short`, `.field`, `.btn`, `.more` | 안내와 실패 문장은 폼 위 `FormMessage`. 비밀번호는 `PasswordField`, `autocomplete` 값을 정확히 넣는다 |
| `/forgot-password`, `/pending` | `PageTitle`, `.more` | 폼 없음 |
| `/me` | `.facts`, `.field` | 이름, 비밀번호 폼을 따로 둔다 |
| `/about`, `/privacy` | `.post`, `.body`, `blockquote` | `Prose` |
| `/worship` | `.visit`, `.facts`, `.btn` | 예배 목록은 `<dl>`, 주소는 `<address>` |
| `/practice` | 바람길 낱말 글자, `.days li` 줄 구성 | 다섯 줄. 왼쪽 큰 낱말, 오른쪽 소개글 |
| 게시판 목록 | `.cols`, `.bar`, `.search`, `.list`, `.pager` | 검색과 쪽 번호는 여기에만 둔다. 말머리는 줄바꿈되는 링크 |
| 안내 공개 게시판(방문자) | `.body`, `.empty` | 소개글, 로그인 안내 |
| `/nanum` | `board.html` 시안 1 | 검색과 쪽 번호를 빼고 "공지 전체 보기"와 `WritePicker`를 넣는다 |
| 앨범 | `.list .t`, `.m`, 구운 구름 1장 | `<ul>` 격자. 칸 수는 rem 컨테이너 쿼리로 정해 글자가 커지면 줄어든다 |
| 돌아보기·바라보기 | `.pager`, `.list` | 연도 링크 줄, 글쓴이가 앞에 오는 목록 |
| 글쓰기·고치기 | `.post`, `.field`, `.files` | 게시판 메뉴 없음. 도구줄은 `role="toolbar"`, 말머리는 라디오 |
| `/events` | `.days`, `.side .cal` | PC 달력은 `<table>`, 일정은 링크. 달력과 목록 전환은 `?view=` 링크라 JS가 필요 없다 |
| 관리자 | `.cols.read`, `.boards`, `.field`, `.list` | 회원은 `<ul>` 목록. 역할 선택과 저장은 한 사람당 폼 하나 |
| 오류 화면 | `PageTitle`, `.btn.line` | 메뉴 유지 |

여러 날 일정의 띠는 `<table>` 칸을 넘어 그리기 어렵다. 날마다 같은 일정을 넣고 이어진 것처럼 보이게 하되, 화면 낭독기에는 첫날에만 "1월 3일부터 5일까지"로 읽히게 한다.

---

## 7. 화면별 필요한 데이터 (개발 담당에게)

공통 요청:

- 권한이 없는 값은 **빈 값으로도 보내지 말고 필드를 빼 주세요.** 특히 방문자 메뉴의 나눔마당 하위 이름, 공개 글의 글쓴이, 안내 공개 게시판의 글 수.
- 날짜는 시간대가 포함된 ISO 문자열로 주세요. "오늘", 다음 주일, 24시간 이내 새 글은 서버에서 한국 시간으로 계산합니다.
- 목록은 줄마다 다시 조회하지 않고 한 번에 가져와야 합니다.

```ts
type Viewer = { role: 'guest' | 'pending' | 'member' | 'editor' | 'admin'; name?: string }
type MenuGroup = { key: string; label: string; href: string; membersOnly?: boolean;
  items: { label: string; href: string }[] }
type PostRow = { id; title; boardSlug; boardName; prefix?; authorName?; createdAt;
  commentCount; hasAttachment; isNew; isPinned; excerpt?; year?;
  thumb?: { src; width; height; alt }; photoCount?; hasVideo?; isExample? }
type Page<T> = { items: T[]; page: number; totalPages: number }
type FormResult = { ok: boolean; message?: string; fieldErrors?: Record<string, string>;
  values?: Record<string, string>; reason?: 'session' | 'forbidden' | 'locked'; retryAfterSec?: number }
```

| 화면 | 데이터 |
|---|---|
| 모든 화면 | `Viewer`, `MenuGroup[]`, 교회 이름·주소·연락처·로고 |
| `/` | 첫 문장 두 줄과 소개 문장, 다음 주일 날짜, 대표 예배, 다른 예배 목록(장소는 다를 때만), 최근 설교 1건(제목, 날짜, 요약), 최근 시 1건(제목, **연과 줄로 나눈 배열**), 수련 5건(이름, slug), 공개 일정 최대 3건, 처음 오신 분 안내, 지도 주소 |
| `/about` | 소개글 HTML, 담임목사 이름, 인사말 HTML, 사진(크기, 대체 글) |
| `/worship` | 예배 목록, 주소, 지도 주소, 연락처, 안내 HTML |
| `/practice` | 수련 게시판의 이름, slug, 소개글 앞부분, 순서 |
| `/privacy` | 본문 HTML, 고친 날짜 |
| `/events` | 달, 그 달의 일정(번호, 제목, 시작·끝, 하루 종일, 장소, 설명, 공개 범위). 여러 날 일정은 걸친 달 모두에 포함 |
| `/board/[slug]` | 게시판(이름, 소개 HTML, 형태, 말머리 목록), `canRead`, `canWrite`, 고정 글, `Page<PostRow>`, 현재 말머리·검색어, 연도 목록, 같은 묶음의 게시판 |
| `/board/[slug]/[id]` | 제목, 말머리, 글쓴이(허용될 때), 날짜, 고친 날짜, 조회수, 정화된 HTML, 유튜브 영상 번호, 첨부(번호, 이름, 종류, 크기, 이미지 크기), 댓글(번호, 글쓴이, 날짜, 글, `canEdit`, `canDelete`), 이전·다음 글, `canEdit`, `canDelete`, `canComment` |
| 글쓰기·고치기 | 게시판, 말머리, 서식 HTML과 연도, 고칠 글과 첨부, `canPin`, 허용 형식과 최대 크기 |
| `/nanum` | 공지 최대 3건, 최신글 10건, 많이 본 글 5건, 이번 달 일정, 게시판 목록과 `hasNew`, **쓸 수 있는 게시판 목록** |
| `/login` | 안전한 `next`, 교인 화면에서 왔는지 여부. 원래 글 제목은 보내지 않음 |
| `/signup`, `/reset/[token]` | 비밀번호 최소 글자 수, 동의 문구, 토큰 사용 가능 여부 |
| `/pending`, `/forgot-password` | 교회 연락처 |
| `/me` | 이름, 이메일, 역할 |
| `/admin` | 승인 대기 수, 비어 있는 항목 이름과 입력 주소 |
| `/admin/members` | 대기 목록(이름, 이메일, 신청일), 회원 `Page`(이름, 이메일, 역할, 자기 자신인지). 재설정 링크는 만든 직후의 응답으로만 |
| `/admin/boards`, `/admin/boards/[slug]` | 묶음, 이름, 읽기·쓰기 역할, 소개 입력 여부 / 소개 HTML, 서식 HTML, 서식 연도 |
| `/admin/events`, `/admin/settings` | 달별 일정 / 기획 2.4의 모든 입력값 |

첨부는 글 저장 요청과 나눠 파일마다 먼저 올리고 번호를 받는 방식을 원합니다. 그래야 진행 정도를 보이고, 실패한 파일만 다시 올리며, 저장이 실패해도 올린 파일을 유지할 수 있습니다.

---

## 8. 동의하지 않는 부분과 대안

| # | 원안 | 의견과 대안 |
|---|---|---|
| D1 | 디자인: 시는 모바일에서도 세로쓰기 유지 | 폭과 글자 크기가 허락할 때만 유지한다(H1) |
| D2 | 디자인: 768px부터 바람길과 화면 고정 | 폭이 넉넉할 때(시작값 60rem)만 쓴다. 태블릿 세로와 큰 글자에서는 세로 흐름으로 한다(H2) |
| D3 | 디자인: 선이 닿지 않은 낱말은 20% | 60%에서 시작한다(M3) |
| D4 | 디자인: 새벽빛이 9초 동안 걷힘 | 5초 이하로 줄인다. 저절로 시작하는 변화를 짧게 하고, 사용자가 곧 스크롤할 때 구름이 갈라지는 효과와 겹치는 시간을 줄인다 |
| D5 | 디자인: 글자 크기를 본문에만 적용 | 댓글에도 적용한다. 본문만큼 많이 읽는 글이다 |
| D6 | 기획: 다른 화면에서 일정을 누르면 `#event-번호`로 가서 펼침 | `#` 뒤의 값은 서버에 오지 않아 펼친 채로 그릴 수 없다. `?month=YYYY-MM&open=번호#event-번호`로 한다 |
| D7 | 기획: 앨범 격자에 첫 사진 | 휴대전화 원본을 그대로 쓰면 한 화면이 수십 MB가 될 수 있다. **서버가 만든 작은 사진이 꼭 필요하다.** 1차에 못 만들면 앨범은 한 쪽 12개로 제한한다 |

---

## 9. 구현 순서

1. **준비 확인**: 새 프로젝트의 운영 빌드에서 명조 한글 조각, Pretendard, `motion.css`의 여러 값 timeline과 선언 순서를 확인한다. 막히면 방식을 바꾼다.
2. 토큰, 기본 CSS, 버튼·입력칸·날짜·빈 상태
3. 머리글, 메뉴, 바닥글, 오류 화면. 다섯 역할별로 확인
4. 목록, 글 읽기, 댓글, 쪽 이동, `/nanum`. 개발 담당과 합의한 타입의 예시 데이터로 만든다
5. 로그인, 가입, 대기, 재설정, 내 정보
6. 글쓰기, 편집기, 첨부, 앨범, 연도별
7. 공개 화면과 일정. **움직임 없이 완성**한다
8. 관리자
9. 구름 굽기, 자동 움직임, 스크롤 효과
10. 1440·1024·768·375·320px, 200% 글자, 키보드, 화면 낭독기, 동작 줄이기, 실기기 확인

실기기에서 볼 것: iOS Safari와 삼성 인터넷의 세로쓰기 문장부호, 구름과 바람길의 부드러움, 주소창이 숨을 때의 시와 낱말, 갤러리에서 사진 고르기.

---

## 10. 질문

**디자인**

1. 바람길 조건(D2), 낱말 시작 투명도 60%(D3), 새벽빛 5초(D4)에 동의하나요?
2. 명조를 600만 쓰면 시와 인용도 600이 됩니다. 괜찮은가요, 아니면 두 곳은 본문 글꼴로 바꿀까요?

**기획**

1. 일정 주소를 바꾸는 것(D6)에 동의하나요?
2. 서식 도구는 디자인안의 다섯 가지(굵게, 작은 제목, 인용, 목록, 링크)로 확정해도 되나요? 본문 중간에 사진을 넣는 기능은 필요한가요?
3. 사진의 대체 글은 누가 쓰나요? 저는 올릴 때 선택 입력을 두고, 비면 "{글 제목}의 사진 1"로 읽히게 하겠습니다.

**개발**

1. 7장의 타입과 `FormResult` 형태를 그대로 쓸 수 있나요?
2. 첨부를 글보다 먼저 올릴 수 있나요? 글이 저장되지 않은 첨부는 언제 지우나요?
3. 작은 사진을 서버에서 만들 수 있나요(D7)? 가로·세로 크기도 저장해야 화면이 밀리지 않습니다.
4. 편집기 라이브러리와 저장 HTML의 허용 태그를 누가 정하나요? 편집기 도구와 허용 목록이 같아야 합니다.
5. 시를 연과 줄의 배열로 줄 수 있나요? 줄바꿈이 `<br>`인지 `<p>`인지 한 가지로 정해야 합니다.
6. 저장 중 로그인이 풀리면 redirect 대신 `reason: 'session'`을 돌려줄 수 있나요?
