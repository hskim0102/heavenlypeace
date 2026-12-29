# 하늘평화교회 웹사이트

소개와 말씀은 누구나, 나눔은 승인받은 교인만 보는 교회 사이트입니다. Next.js, PostgreSQL, Drizzle로 만들었습니다. 설계와 결정은 `docs/team/`에 있습니다.

## 실행

Node.js 22.13 이상이 필요합니다. DB를 따로 설치하지 않아도 됩니다.

```
npm install
npm run dev
```

http://localhost:3000 을 엽니다. 포트를 바꾸려면 `npm run dev -- -p 3001`처럼 실행합니다.

처음 실행하면 `.data/pg`에 개발 DB가 생기고 게시판 19개가 만들어집니다. 개발 DB는 `npm run dev`가 켜져 있는 동안만 동작합니다. 아래 DB 명령은 그동안 다른 창에서 실행하세요.

| 명령 | 하는 일 |
|---|---|
| `npm run db:seed-demo` | 예시 글, 일정, 계정을 넣습니다. 이 컴퓨터의 개발 DB에서만 됩니다. 다시 실행하면 예시만 새로 만듭니다. |
| `npm run admin:promote -- 이메일` | 가입한 사람을 관리자로 지정합니다. |
| `npm run db:generate` | `lib/db/schema.ts`를 고친 뒤 마이그레이션 파일을 만듭니다. |
| `npm run db:migrate` | 마이그레이션을 적용합니다. `npm run dev`는 켤 때 자동으로 합니다. |
| `npm run db:seed` | 없는 게시판만 만듭니다. |
| `npm run db:reset` | 개발 DB와 개발용 첨부를 모두 지웁니다. `npm run dev`를 끄고 실행하세요. |

예시 계정의 비밀번호는 실행할 때마다 난수로 만들어 `.data/demo-accounts.txt`에 적습니다. `.data`는 git에 올라가지 않습니다.

`.data/pg`를 다른 프로그램으로 직접 열지 마세요. 두 곳에서 열면 자료가 사라질 수 있습니다.

## 첫 관리자 지정

1. 사이트의 가입 화면에서 가입합니다.
2. `npm run admin:promote -- 가입한이메일`을 실행합니다.
3. 화면을 새로고침하고 관리자 화면으로 들어갑니다.

운영에서는 개인정보 처리방침과 동의 문구를 채우기 전에 가입할 수 없습니다. 그래서 첫 관리자는 본인이 직접 명령으로 만듭니다.

1. `npm run admin:create -- 내이메일 내이름`을 실행합니다. 관리자가 이미 있으면 실행되지 않습니다.
2. 화면에 한 번 나오는 링크를 24시간 안에 열어 비밀번호를 정합니다. 링크는 다른 사람에게 보이지 마세요.

운영 DB에 실행할 때는 `DATABASE_URL`과 `SITE_URL`이 운영 값이어야 합니다. 그다음 관리자부터는 관리자 화면의 교인 관리에서 지정합니다.

## 시험

| 명령 | 확인하는 것 |
|---|---|
| `npm run typecheck` | 타입 |
| `npm run lint` | 코드 규칙 |
| `npm test` | 권한, 정보 노출, 저장, 로그인, 첨부, 일정, DB 규칙. 메모리 DB를 쓰므로 개발 DB에 영향이 없습니다. |
| `npm run e2e` | 브라우저로 가입, 승인, 글쓰기, 댓글, 비회원 차단을 확인합니다. Chrome이 설치되어 있어야 합니다. |

`npm run e2e`는 포트 3100과 `.data/e2e`의 새 DB를 쓰므로 `npm run dev`와 함께 실행할 수 있습니다.

개발 서버를 켠 채 빌드하려면 출력 폴더를 나눕니다.

```
NEXT_DIST_DIR=.next-build npx next build                     # Git Bash
$env:NEXT_DIST_DIR='.next-build'; npx next build             # PowerShell
```

## 운영 준비

호스팅은 아직 정하지 않았습니다. 아래는 Supabase와 Node.js 호스팅을 쓸 때의 순서입니다. 실제 Supabase 계정으로는 아직 시험하지 않았으므로 공개 전에 시험용 프로젝트에서 먼저 해 보세요.

1. Supabase 프로젝트를 만들고 Data API를 끕니다. 사이트는 DB에 서버로만 접속합니다.
2. Storage에 **비공개** 버킷을 만들고 파일 크기 한도를 20MB로 둡니다.
3. 호스팅에 환경 변수를 넣습니다. 이름과 설명은 `.env.example`에 있습니다. 값은 git에 올리지 마세요.
   - `DATABASE_URL`, `SITE_URL`은 꼭 필요합니다. `SITE_URL`은 `https://`로 시작해야 합니다.
   - Supabase 저장소를 쓰면 `FILE_STORAGE=supabase`와 `SUPABASE_*` 세 개가 필요합니다. 서버의 디스크를 쓰면 `FILE_STORAGE=local`과 `FILE_DIR`이 필요합니다.
   - `CLIENT_IP_HEADER`는 호스팅이 방문자 IP를 직접 덮어써 주는 헤더의 이름입니다. 비워 두면 IP별 시도 제한 없이 이메일별 제한만 동작합니다.
4. `npm run db:migrate`와 `npm run db:seed`를 운영 DB에 한 번씩 실행합니다.
5. `npm run build`, `npm start`로 켜고 첫 관리자를 만듭니다(위의 `admin:create`).
6. 관리자 화면에서 예배 시간과 요일, 주소, 개인정보 처리방침과 동의 문구, 게시판 소개를 채웁니다. 처리방침과 동의 문구가 모두 있어야 가입을 받습니다. 첫 화면의 성경 구절은 원문과 대조해 주세요.
7. 공개 전에 확인합니다.
   - 비회원으로 나눔마당 글 주소와 첨부 주소를 열어 막히는지
   - 사진과 20MB에 가까운 문서가 올라가는지
   - DB와 저장소의 백업이 켜져 있는지

새 버전을 올릴 때는 새 코드를 켜기 전에 `npm run db:migrate`를 실행합니다.
