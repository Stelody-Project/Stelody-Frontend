# Stelody 프론트엔드

[Stelody](https://stelody.fans)는 스텔라이브의 노래를 찾아보고 즐겨찾기와 플레이리스트에 모을 수 있는 팬 제작 음악 아카이브입니다. 이 저장소는 React와 Vite로 만든 웹 프론트엔드를 관리합니다.

## 로컬 실행

Node.js 24와 npm 10 이상을 사용합니다. 저장소 루트에서 실행하세요.

```sh
nvm use
npm ci
cp -n .env.example .env.local
npm run dev
```

브라우저에서 [localhost:5173](http://localhost:5173)을 엽니다. Vite는 `/api` 요청을 기본적으로 로컬 백엔드(`http://localhost:8080`)로 전달합니다. 다른 개발 백엔드를 쓰려면 `.env.local`의 `API_PROXY_TARGET`을 변경하세요.

## 프로젝트 구조

```text
src/
├── app/          전역 설정, 라우팅, 모니터링
│   └── tests/    Vitest 통합 테스트
├── pages/        경로별 화면과 화면 전용 로직
├── widgets/      공통 레이아웃, 헤더·푸터, 곡 목록
├── features/     즐겨찾기, 플레이리스트 추가 같은 사용자 동작
├── entities/     곡, 멤버, 플레이리스트 등 여러 화면에서 쓰는 데이터와 로직
└── shared/       공통 UI, API 클라이언트, 유틸리티
    └── tests/    테스트 초기화와 MSW 서버
e2e/              Playwright 브라우저 테스트
public/           파비콘, 링크 미리보기 이미지
schemas/          타입 생성에 쓰는 OpenAPI 명세
scripts/          API 타입과 FSD import 검사
```

단위·컴포넌트 테스트는 대상 코드 옆에 둡니다. 다른 슬라이스의 코드는 하위 레이어의 공개 진입점으로 가져옵니다.

## 검증

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

`npm run check`는 API 타입, FSD import 규칙, 린트, 포맷, Vitest 테스트와 빌드를 확인합니다. 브라우저 테스트는 생성된 빌드를 사용합니다.

백엔드 API가 바뀌면 검증된 OpenAPI 명세로 `schemas/stelody.json`을 교체한 뒤 `npm run api:generate`를 실행합니다.

## 배포

Vercel의 Root Directory는 저장소 루트입니다. 운영 API의 원본 주소는 Vercel 서버 환경변수 `BACKEND_ORIGIN`에 설정합니다.
