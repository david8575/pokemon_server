# POKÉNOTE React 프론트엔드

React 19와 Vite 기반입니다. AWS에서는 저장소 루트의 Docker Compose를 사용합니다. 이 폴더만 따로 Compose로 실행하지 않습니다.

## 실제 API 개발 모드

Node.js 24와 npm을 사용합니다. 루트 Compose의 백엔드가 실행 중인 상태에서:

```sh
npm ci
npm run dev
```

`http://127.0.0.1:5173`에서 확인합니다. Vite는 `/api`를 로컬 `127.0.0.1:8001`로 전달합니다. 백엔드 호스트 포트를 바꿨다면 개발용 Vite proxy도 해당 포트로 조정하세요. `.env.example`의 `VITE_API_BASE_URL`은 다른 API 주소를 직접 호출할 때만 설정하며 `/api`를 붙이지 않습니다. 별도 출처의 API를 사용하면 해당 서버의 CORS 설정이 필요합니다.

## 빌드와 데이터 모드

- `npm run build`: 기본 실제 API 모드. 같은 출처의 `/api`를 호출합니다.
- `npm run build:demo`: `.env.demo`의 snapshot 모드. 저장된 응답 범위만 지원합니다.
- AWS Dockerfile은 빌드 시 `VITE_DATA_MODE=live`, `VITE_API_BASE_URL=`를 명시하여 실제 API 모드를 고정합니다. 환경 파일은 Docker 빌드에 복사하지 않습니다.
- `npm run preview`는 정적 파일 확인용이며 실제 API 프록시는 없습니다. 실제 연동은 루트 Compose 또는 Vite 개발 서버로 확인합니다.
- 환경 설정은 빌드 시 적용되므로 Nginx 컨테이너 환경변수만 바꿔 모드를 변경할 수 없습니다.
- 홈 배너는 두 모드 모두 저장된 설명용 예시이며, 실제 기능 화면과 구분하는 문구를 표시합니다.

## 테스트

루트 Compose가 80 포트에서 실행 중이면 다음과 같이 웹 프록시를 경유해 검사합니다.

```sh
npm ci
TEST_BASE_URL=http://127.0.0.1 npm test
TEST_BASE_URL=http://127.0.0.1 npm run test:ui
npm run test:banner
npm run build
npm run build:demo
```

PowerShell에서는 먼저 `$env:TEST_BASE_URL='http://127.0.0.1'`을 설정합니다. 실제 API 테스트가 포함되어 있으므로 백엔드 없이 `npm test` 전체가 통과하지는 않습니다. 저장 응답으로 실제 API 테스트를 대체하지 않습니다.

## 출처 및 구성

- `src/`: 화면과 API 어댑터, 배너 구현.
- `public/demo/snapshot.json`: 시연용 저장 서버 응답. 실제 모드에서 로드하지 않습니다.
- `public/banner-assets/`: 교육용 배너 데이터, Emmuffin의 아보크 자산, 파일별 출처와 사용 조건.
- `src/banner/STAGESHOW-LICENSE`: 배너 구성에 사용한 Stageshow 코드 라이선스.
- `scripts/capture_demo.py`: 로컬 API 응답을 시연 데이터로 저장하는 선택적 도구.

배너 하단의 비영리, 출처, 비공식 고지를 유지합니다. 이 저장소에 포함됐다는 이유로 이미지의 별도 사용 조건이 사라지는 것은 아닙니다.
