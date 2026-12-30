# 인프라 스튜디오

백엔드 개발자가 팀 서비스의 블록과 연결을 그리고 요청·데이터 경로를 설명하는 **데스크톱 웹 편집기**. 설계는 브라우저에서 처리한다. 파일 전달은 복사본 전달이며 계정 동기화가 아니다.

**[브라우저에서 인프라 스튜디오 열기](https://calm-mg.github.io/infra-studio/)** — 설치·SSH 터널·로그인 없이 사용한다. GitHub Pages가 편집기 파일을 제공하고, 작성한 설계는 GitHub에 게시되지 않는다. 기존 로컬 주소의 설계를 옮기려면 거기서 JSON을 내보낸 뒤 공개 주소에서 연다.

[제품 범위·인수 조건](docs/product-brief.md) · [기획 단계 UI](docs/prototypes/infra-studio-v2.html) · [AI 작업 계약](AGENTS.md)

## 실행

Node 24와 npm이 필요하다(`.nvmrc` 참조). 이 서버에서는 `export PATH=/opt/yoom-ci/node-v24.22.3-linux-arm64/bin:$PATH`로 기존 설치를 사용할 수 있다.

```sh
npm ci
npm run dev
```

같은 컴퓨터에서 실행했다면 터미널에 표시된 로컬 주소를 연다.

### Oracle 서버에서 실행하고 내 PC에서 열기

**① 서버 터미널:** 개발 서버가 이미 실행 중이면 이 단계는 건너뛴다. 확인은 서버에서 `curl -I http://127.0.0.1:5173/`로 한다. 연결이 거부되면 아래처럼 실행하고 터미널을 열어 둔다.

```sh
cd ~/work/infra-studio
export PATH=/opt/yoom-ci/node-v24.22.3-linux-arm64/bin:$PATH
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

**② 내 PC 터미널:** 아래 `oracle-dev`를 평소 사용하는 SSH 별칭 또는 `계정@서버주소`로 바꾼다. 평소 `-i`로 키를 지정한다면 같은 옵션을 추가한다.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:15173:127.0.0.1:5173 oracle-dev
```

**③ 내 PC 브라우저:** <http://127.0.0.1:15173/>를 연다. SSH 터미널에 출력이 없는 것은 정상이다. 검수가 끝나면 `Ctrl+C`로 터널만 닫는다. 서버의 5173을 인터넷에 공개하거나 방화벽 규칙을 추가할 필요는 없다.

로컬에서 `Address already in use`가 나면 `15173`만 빈 포트로 바꾸고 브라우저 주소에도 같은 포트를 쓴다. 브라우저 저장소는 주소·포트별로 나뉘므로 저장된 설계를 이어 보려면 다음에도 같은 주소로 접속한다.

## 첫 검수

1. 빈 캔버스에 앱 서버와 데이터베이스를 추가한다. 각각 `주문 서비스`, `주문 DB`로 이름을 바꾼다.
2. 주문 서비스를 선택하고 **연결 시작**을 누른 뒤 주문 DB를 클릭한다. 관계 이름을 `주문 조회`로 입력한다.
3. **파일 내보내기**로 JSON을 내려받는다. 시크릿 창에서 새로 앱을 열고 그 파일을 불러온다. 두 이름과 서비스 → DB 방향의 `주문 조회` 선이 그대로 있어야 한다.
4. 사람이 판단할 것: 처음 보는 사람도 두 블록을 구분하고 화살표의 의미를 설명할 수 있는가? 성공한 자동 검사가 이 질문을 대신하지 않는다.

### 실행 위치와 삭제 복구 검수

보관할 작업이 있으면 먼저 파일로 내보낸다. **익명 예제**를 열어 서비스 백엔드 카드에서 `실행 위치: EC2`가 보이고, 요청은 EC2가 아니라 서비스 DB로 이어지는지 확인한다. 블록 속성에서 실행 위치를 지우면 카드의 위치 표시도 사라져야 한다.

서비스 백엔드를 삭제하고, 다른 편집을 하기 전에 **블록 삭제 되돌리기**를 누른다. 백엔드가 원래 위치에 돌아오고 LB·DB·로컬 로그 파일과 연결된 선이 함께 복원돼야 한다. 이는 현재 작업에서 바로 전 블록 삭제 한 번을 복구하는 기능이지, 새로고침 뒤의 변경 이력은 아니다.

## 검증

```sh
npm run typecheck
npm test
npm run build
npx playwright install --only-shell chromium
npm run test:e2e
```

단위 검사는 설계 파일·편집 규칙을 다루고, Playwright는 빌드 결과(`apps/web/dist/`)를 127.0.0.1:4173에서 띄워 실제 버튼과 파일 입출력을 사용한다. 이 포트는 비워 둔다. 새 Linux 머신은 관리자가 최초 한 번 Chromium의 OS 의존성을 설치해야 한다(`npx playwright install-deps chromium`, 한글 표시에는 CJK 글꼴 권장).

### Jenkins

- 이 공개 저장소를 새 Multibranch Pipeline에 연결하고 Script Path는 `Jenkinsfile`로 둔다. GitHub App 설치 대상에 이 저장소를 추가하고 커밋 상태 보고 권한을 확인한다. **동일 저장소의 신뢰된 브랜치와 PR만** 빌드한다. Fork PR discovery를 끄고 외부 기여자의 Jenkinsfile이나 코드를 공유 에이전트에서 자동 실행하지 않는다.
- 기존 Ubuntu 24.04 `linux-arm64` 에이전트와 `/opt/yoom-ci`의 Node를 사용한다. 브라우저 바이너리는 Playwright가, ATK 등 네이티브 라이브러리와 한글 글꼴은 `scripts/prepare-chromium-runtime.sh`가 준비한다. 이 스크립트는 에이전트의 APT 저장소에서 필요한 패키지를 내려받아 현재 작업공간의 `artifacts/chromium-runtime/`에만 푼다. 호스트 패키지 설치·sudo·Docker가 필요 없다. 에이전트는 유효한 APT 인덱스와 패키지 미러·npm·Playwright 다운로드 접근이 필요하다. 작업공간의 라이브러리와 글꼴은 브라우저 검사 단계에서만 사용한다.
- Jenkins의 Tests 탭에서 단위·브라우저 검사 결과를 확인한다(JUnit 플러그인 필요). 성공한 빌드는 새 세션에서 복원한 화면 `roundtrip.png`를 남긴다. 브라우저 검사 실패 시 `trace.zip`을 내려받고 `npx playwright show-trace <파일경로>`로 실패 직전 클릭과 화면을 재생한다. Jenkins는 검사 상태를 GitHub에 보고하며 Pages 쓰기 권한은 필요 없다.

### Woodpecker

[`.woodpecker/ci.yaml`](.woodpecker/ci.yaml)로 Woodpecker가 Jenkins와 같은 검사를 컨테이너에서 나란히 돌린다. **옮기는 일이 끝날 때까지 CI의 기준과 Pages 배포는 `Jenkinsfile`이다.** `main` 푸시와 PR에서만 돌고, 포크 PR은 사람이 Woodpecker 화면에서 승인해야 돈다.

- Node 이미지는 `.nvmrc`와 같은 버전을 digest로 고정한다. Node를 올릴 때 `.nvmrc`, `Jenkinsfile`, 이 파일을 함께 바꾼다. Chromium은 `package-lock.json`의 Playwright가 고른 버전을 매번 내려받는다.
- 마지막 `report` 단계 로그에서 통과·실패 수와 실패한 테스트 이름을 본다. 서버가 결과물 폴더(`/artifacts`)와 주소(`ARTIFACTS_URL`)를 주면 성공 때 `roundtrip.png`, 브라우저 검사 실패 때 `trace.zip`의 주소도 나온다. trace는 `npx playwright show-trace <주소>`로 연다.
- 저장소를 trusted로 바꾸지 않는다. 포크 PR을 승인하기 전에 `.woodpecker/`, `scripts/`, `package.json` 변경을 먼저 읽는다. 승인된 코드는 결과물 폴더에 쓸 수 있다.

### 작업 브랜치와 병합

새 클론에서는 `git config --local core.hooksPath .githooks`로 저장소의 `pre-push` 훅을 활성화한다. 이미 다른 훅을 사용 중인 클론에서는 기존 설정을 덮어쓰지 말고 먼저 통합한다. 이 훅은 작업 브랜치 푸시는 허용하고, 원격 `main`을 갱신하거나 삭제하는 푸시는 거부한다.

기본 절차는 **작업 브랜치 → PR → 사용자 검수 → 명시적 병합 지시**다. 로컬 훅은 GitHub에서의 병합을 통제하지 않는다. 에이전트의 병합 승인 기준은 [작업 계약](AGENTS.md#브랜치와-병합-승인)을 따른다.

### GitHub Pages 자동 배포

개발용 공개 사이트는 별도 배포 승인 없이 갱신한다. PR의 CI 성공만으로는 배포하지 않는다. 병합된 **현재 `main` 커밋**에 대해 Jenkins가 성공 상태를 보내면 [Pages 워크플로](.github/workflows/pages.yml)가 그 SHA를 빌드한다. Chromium E2E가 통과한 `apps/web/dist/`만 재빌드 없이 게시한다. 검사 실패 시 이전 사이트를 유지하며, 게시 직전에 `main`이 바뀌었다면 이전 커밋은 건너뛴다.

- 저장소 설정: **Settings → Pages → Source: GitHub Actions**. **Environments → github-pages**에서 `main` 브랜치 배포를 허용한다. 기존 `gh-pages` 브랜치는 삭제하거나 갱신할 필요가 없다.
- 배포 확인: **Actions → Publish verified main to Pages**에서 해당 커밋의 `deploy` 결과를 본다. PR·다른 브랜치·진행 중인 상태에 의한 실행은 건너뛰는 것이 정상이다. 공개 URL에서 **익명 예제 → 서비스 백엔드 → 실행 위치: EC2**를 확인할 수 있다.
- 배포만 실패했다면 같은 `main` 커밋의 실패한 워크플로를 다시 실행한다. 변경을 되돌리려면 되돌림 PR을 병합해 같은 검증·배포 절차를 거친다.

## 저장소 경계

- `apps/web/src/design/`: 버전 있는 설계 모델과 파일 검사. React 비의존.
- `apps/web/src/catalog/`, `apps/web/src/editor/`: 역할·예제, 캔버스와 설정 UI.
- `e2e/`: 실제 브라우저에서 재현할 사용자 행동. `artifacts/` 결과물은 커밋하지 않는다.
- `apps/backend/`는 로그인·동기화가 필요해질 때 추가한다. 지금은 서버나 DB 없이 실행한다.
