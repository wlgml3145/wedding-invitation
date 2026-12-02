# 김영래 · 김지희 모바일 청첩장

모바일 화면에 맞춘 정적 웹 청첩장입니다. 사진과 약도, 인라인 SVG 장식이 프로젝트 안에 포함되어 있습니다.

## 실행

Node.js 18 이상에서 프로젝트 폴더를 연 뒤 다음 명령을 실행하세요.

```sh
npm run dev
```

터미널에 표시된 로컬 주소(기본값은 http://localhost:4173)를 브라우저에서 엽니다. 의존성 설치가 필요하지 않습니다.

## 빌드

```sh
npm run build
```

정적 배포 파일은 `dist/`에 만들어집니다. dist 폴더 내용을 GitHub Pages, Netlify, Vercel 등 정적 호스팅에 배포할 수 있습니다. 프로젝트의 루트 경로뿐 아니라 저장소 하위 경로에서도 CSS, 스크립트, 사진 경로가 동작하도록 상대 경로를 사용합니다.

## 사진과 문구 수정

- 예식 정보, 편지 메모, 사진 경로, 약도 경로, 개인정보 안내: `data.js`
- 페이지 구조와 한국어 편지 내용: `index.html`
- 색상, 여백, 봉투·종이 질감과 반응형 스타일: `styles.css`
- 인터랙션: `app.js`
- 사진 3장과 약도: `assets/` (`IMG_2122.JPG`, `WKD07984 복사.JPEG`, `WKD07977 복사.JPEG`, `청첩장약도.jpg`)

이미지를 교체할 때 파일을 `assets/`에 넣고 `data.js`의 `photos` 또는 `mapImage` 경로를 수정하세요. 파일명은 영문·숫자와 하이픈을 권장합니다. 폴라로이드 사진 아래에는 이름이나 날짜가 표시되지 않습니다.

## RSVP 저장 설정

RSVP 데이터베이스를 사용하려면 Supabase를 연결해야 합니다. 먼저 Supabase Authentication에서 주최자 계정을 만들고, `supabase/schema.sql`의 `HOST_AUTH_USER_UUID`를 그 계정의 UUID로 교체하여 SQL Editor에서 실행하세요. Project URL과 공개 anon/publishable key는 `data.js`의 `RSVP_CONFIG`에 설정합니다. service_role 키나 다른 비밀 키는 브라우저 코드에 넣지 마세요. 설정 전에는 제출을 성공으로 표시하지 않습니다.

개인정보 수집 목적·항목·보관 기간은 `data.js`에서 수정할 수 있습니다. SQL 정책은 익명 하객에게 INSERT만 허용하며, 응답 열람과 삭제는 지정한 호스트 UUID에만 허용합니다. 보관 기간 종료 후 삭제 자동화는 별도로 설정해야 합니다.
