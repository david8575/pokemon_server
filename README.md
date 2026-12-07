# 포켓몬 온톨로지 웹 서비스

React 웹, FastAPI, Fuseki를 Docker Compose로 함께 실행합니다. 웹의 추천, 도감, 상성, 온톨로지와 SPARQL 기능은 실제 API를 사용합니다.

## AWS Linux 서버에서 실행

Docker Engine 및 Docker Compose v2가 설치된 EC2 등의 Linux 서버를 기준으로 합니다. 설치와 AWS 계정 설정은 서버 담당자가 진행합니다.

```sh
git clone https://github.com/david8575/pokemon_server.git
cd pokemon_server
# PR 병합 전 검토하려면: git switch feat/frontend-integration
cp .env.example .env
# .env의 FUSEKI_PASSWORD를 변경한 다음 실행합니다.
docker compose up -d --build --wait --wait-timeout 600
docker compose ps
```

브라우저에서 `http://서버공인IP/`를 엽니다. AWS 보안 그룹에서 TCP 80을 방문자에게 허용해야 합니다. 기본 실행은 HTTP이며, 도메인과 HTTPS 인증서/ALB 연결은 별도 서버 운영 설정입니다. 8001과 3031은 서버 내부에서만 접근하며 보안 그룹에 개방할 필요가 없습니다.

`WEB_PORT`로 웹 포트를 변경할 수 있습니다. 기존 포트와 충돌하면 `API_PORT`, `FUSEKI_PORT`도 변경합니다. 이 값은 호스트 포트만 바꾸며 컨테이너 간 연결 주소는 그대로입니다. `WEB_BIND=127.0.0.1`로 설정하면 로컬에서만 웹에 접근합니다.

## 연결 구조와 데이터

```text
브라우저 -> 웹 Nginx :80 -> /api/* -> api:8001 -> fuseki:3030
                        -> React 정적 파일
```

- 브라우저는 접속한 웹 주소의 `/api`를 호출합니다. 공인 IP나 도메인을 React에 넣거나 CORS를 추가할 필요가 없습니다.
- Fuseki 준비 후 API가 시작되며 저장소의 TTL 및 처리 데이터를 적재합니다. 적재 후 API 상태가 정상일 때 웹을 시작합니다.
- API를 다시 시작하면 저장소의 그래프를 재적재합니다. 서버에서 직접 수정한 그래프가 있다면 먼저 별도로 백업하세요.
- Fuseki 데이터는 Compose 프로젝트의 `fuseki-data` 볼륨에 저장됩니다. 기존 볼륨을 사용하는 경우 기존 암호와 같은 값을 설정합니다. 환경변수만 바꿔 기존 Fuseki 암호가 변경된다고 가정하지 마세요.
- 홈의 움직이는 배너는 교육용 저장 응답 예시입니다. `이 예시 직접 해보기`로 들어간 도구 화면은 실제 API를 호출합니다.
- 기존 Sites 공개 주소는 별도의 snapshot 시연본이며 이 저장소 실행이나 push만으로 변경되지 않습니다.
- 이미지 일부는 외부 URL을 사용하므로 방문자의 인터넷 연결이 필요합니다. 배너 자산은 로컬 파일이며 파일별 출처와 비공식 고지를 유지합니다.

## 상태 확인, 갱신 및 중지

```sh
docker compose ps
docker compose logs --tail=100 api web fuseki
curl http://localhost/api/pokemon?page=1
curl http://127.0.0.1:8001/health

git pull --ff-only
docker compose up -d --build --wait --wait-timeout 600
docker compose down
```

API 상태는 `api: ok`, `fuseki: ok`여야 합니다. `down`은 볼륨을 보존합니다. 데이터 초기화를 의도하지 않았다면 `down -v`를 사용하지 않습니다. 기존 백엔드를 운영하던 서버에서는 같은 Compose 프로젝트 이름과 볼륨을 사용하고, 첫 통합 업데이트 전 데이터 백업과 잠깐의 재시작 시간을 확보합니다.

`docker compose ps`에서 unhealthy가 나오면 해당 서비스 로그를 확인합니다. 초기 적재 실패, 암호 불일치, 포트 충돌을 해결한 뒤 다시 실행합니다. 웹에 502가 보이면 API 상태와 로그를 확인하세요. 서버 오류를 snapshot으로 대체하지 않습니다.

개발, 테스트와 시연 모드: [frontend 안내](frontend/README.md).
