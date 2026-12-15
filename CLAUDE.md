# 2-2 온라인 학급 (냥냥 출석부 + RPG) — 작업 인수인계

> 이 파일은 Claude가 이 저장소에서 작업을 이어받을 때 읽는 안내서예요. 2026-12-14 기준.
> **student.html은 꼭 빌드해서 같이 올리기** (index.html의 공유 블록을 바꾸면 빌드 필수 — 레벨표가 안 맞았던 적 있음).

## 사용자와 일하는 규칙 (꼭 지키기)
- **한국어로, 짧게** 답한다.
- **질문에는 말로만 답한다.** 묻기만 했는데 코드를 고치면 싫어함. 단, 분명한 버그 신고("왜 이래", "안 돼")는 고쳐도 됨.
- 아이디어·시안 요청 → **먼저 의논**, 합의 후 구현. 시안은 그림(인라인 시각화)으로.
- **"반영해줘" = GitHub에 push.**
- 서버(Code.gs)를 고쳤으면: `API_VERSION`을 올리고, **최신 Code.gs 파일을 사용자에게 보내준다.** 배포는 사용자가 직접 한다.
  - 배포 안내는 항상: **배포 → 배포 관리 → ✏️ 편집 → 버전: 새 버전 → 배포.** ('새 배포'를 만들면 주소가 바뀌어 학생 앱에 안 들어감 — 실제로 이 문제로 고생했음)
- 결과는 스크린샷으로 보여주면 좋아함.
- **앱에 "선생님은 학생 수첩을 다 볼 수 있다"는 식의 문구를 절대 넣지 않는다.**
- 학교 Google 계정 관련: 로그인·비밀번호·인증 정보를 묻거나 저장하지 않는다. clasp 인증 파일 내용을 채팅에 붙이지 않는다.

## 파일 구조
| 파일 | 역할 |
|---|---|
| `index.html` | 출석부. 관리자 모드(선생님) + `?view=1` 학생용 출석부(교실 TV, `VIEW`) |
| `tools/student.src.html` → `student.html` | 학생 앱 본체. **student.html을 직접 고치지 말 것.** src를 고치고 `python3 tools/build_student.py` 로 빌드 (index.html의 `/*@@SHARED:begin*/…end` 블록을 합쳐 줌) |
| `app.html` | 홈 화면 앱 껍데기. 탭(공지·출석부·커뮤니티·미션·🧪실험실·💬대화)마다 iframe. 새 버전 자동 감지 후 새로고침 |
| `rpgadmin.js` | 관리 → RPG/미션 관리 탭들 (현황·기능 스위치·횟수 제한·지급·💰적립금 등). student.src에서 `?v=` 캐시버스트 |
| `lock.js` | 접속 금지 시간(💤) 잠금 화면. **서버 시각 + 한국 시각 기준**(기기 시간대 무시) |
| `pad.js`, `snd.js`, `guide.html`, `sw.js`, `manifest.json`, `updates.json`(업데이트 소식) |
| `apps-script/Code.gs` | 서버 (Google Apps Script 웹앱). 데이터는 스프레드시트 'data' 시트 + 냥코인 시트 + Script Properties |
| `tools/mock/server.js` | 테스트용 가짜 서버 (진짜 Code.gs를 가짜 SpreadsheetApp 위에서 실행) |

- 학생 앱/출석부가 쓰는 서버 주소는 `app.html`, `student.src.html` 등에 하드코딩된 `https://script.google.com/macros/s/…/exec` 하나.
- 현재 `API_VERSION = 78` (Code.gs), 출석부 `NEED_API = 66`.

## 테스트 방법
```bash
# 정적 파일 + 가짜 서버
python3 -m http.server 8766 &            # 저장소 루트에서
node tools/mock/server.js &               # :8765 (Code.gs 고치면 재시작)
# 가짜 서버 엔드포인트: /exec, /__eval?code=<JS>, /__time?off=<ms>
```
- Playwright + Chrome으로 `http://localhost:8766/index.html` 등을 열어 확인. 출석부 테스트 땐 백업 JSON을 `localStorage['nyangClassDB_v1']`에 넣으면 됨. 처음 뜨는 입장 코드 화면은 `.overlay`를 숨겨서 넘김.
- 학생 앱은 단독으로 열면 app.html로 이동함 → `student.html?only=mis&direct=1&api=http://localhost:8765/exec` 처럼 열기.
- 서버 문법 확인: `node -e "new Function(require('fs').readFileSync('apps-script/Code.gs','utf8'))"`

## 서버(Code.gs) 핵심
- `props_()` : Script Properties 래퍼 (메모리 + CacheService 'P:'키). 값 하나 최대 9KB.
- `readRows_/writeRows_` : 'data' 시트 (행 캐시 DR:*). `addCoin_` : 냥코인 행 추가(중복키 방지). 미션 지급 키는 `m:<미션id>:<이름>:<기간>`.
- 마이그레이션은 `migAll` 값으로 한 번만 실행: 지금 `'73'` (migrateV64_ … migrateV72_, migrateV73_). 새로 만들면 체인에 추가하고 값을 올림.
- 기능 스위치(`featSet`)·횟수 제한(`limitSet`)은 **rev 확인** — 불러온 뒤 다른 기기가 먼저 바꿨거나 예전 화면이 보내면 거절(`result.stale`).
- 경제(미션·상점, `config.economy`)도 `rev`로 보호.
- 💤 접속 금지: `sleepCfg_()` / `sleepNow_()` (한국 시각). 마을은 07:00~vclose(18:00)만 열림. 게임은 요일별 시간.
- 비속어: `BAD_WORDS` 류 정규식 목록 (`maskBad_`).
- 🛡️ 역할(v75): `apinAuth_`가 role(admin·sub·late)을 돌려줌. 부관리자·지각 관리자는 `HELPER_ACTIONS_`/`helperOpOk_`에 있는 것만 (출석 터치·청소·공지·pub·원격/EXP ack·작은 출석 코인). pull 할 때 `maskPins_`로 관리자·급식 비번을 `PIN_MASK_`로 가려 보냄 → 그 기기에선 관리자 기능이 잠김. config에 PIN_MASK_가 오면 원래 비번 유지.
- ⚠️ 역할 제한 넣을 때 실수(12/15): 시간표 편집은 부관리자도 되는데 `config` op로만 보내서 서버가 버림 → '바꿔도 원래대로' 신고. v78에서 시간표 전용 `tt` op 추가 + 수업 지각/욕설 기록(noteAdd/noteDel)·대화 제한 풀기(strikeSet)도 허용. **부관리자·지각 관리자 화면(requirePin ['sub'|'late'])에서 새 기능을 만들면 그 op를 HELPER_OPS_에 넣을 것.**
- 선생님('OO쌤') 계정도 10번 틀리면 10분 잠김 (v75). 학생 코인 화면(`coins`)은 tryLock 잡았을 때만 자동 정산·일세.

## 출석부(index.html) 동기화 주의점 (사고 났던 곳)
- `sync.queue` : 서버로 못 올린 변경. `staleDrop()` 이 6시간 넘은 '통째로 바꾸는' 변경(config·pub·import 등)은 버림.
- `SYNC_REPLACE` 종류는 같은 것끼리 마지막 하나만 남김. **학생별 변경(setPins·look·strikeSet 등)은 넣지 말 것.**
- `pulledOnce` : 서버에서 한 번 받기 전엔 config/pub/featSet을 안 올림 (오래된 기기가 서버 설정을 덮던 사고 방지).
- 40개씩 나눠 올림, `flushBusy` 로 중복 방지.

## 진행 중: 💰 학급비 적립금 이벤트
- 기간 12/9~**12/22** (사용자가 12/14에 끝 날짜 바꿨다고 확인).
- 1인 최대 2,000원, 목표 50,000원. 미션별 금액(원/회): 학습태도·칭찬편지·앱 켜 놓기·영어단어 500, 독서기록장 1000, 시내T 스토리 200, 교실 밖 사진 1000, 급식 번역 700, 일기장 500, 스터디카페 2000.
- 계산은 따로 장부 없이 냥코인 기록의 미션 성공(`m:`)에서 날짜·금액으로 (`fundCalc_`). 취소하면 자동으로 빠짐.
- 이벤트 기간에만 미션 인원 변경(`fund.capOv`): 학습태도 서명·칭찬편지 제한 없음, 앱 켜 놓기 1명. `economy_()`에서 복사본만 바꿈.
- 표시: 학생 미션 화면 위 상자 + 미션 옆 💰 알약, 출석부 전원출석 게이지 옆 게이지(`renderFund`, 서버 `fundBoard_` 90초 캐시), 관리 💰 적립금 탭.

## 기타 최근 변경 메모
- 레벨표: Lv.10 = 3000 (Lv.9→10에 1050). 저장된 max 2450은 3000으로 취급(`levelMax()`).
- 청소 당번: 지각 자동 등록은 12/1부터 꺼짐. 학생용 출석부는 서버가 보낸 남은 횟수(`cleanCnt`)를 씀.
- 알림: 첫 줄 = 제목, 나머지 = 세부내용, 노란 '자세히 ›' 알약.
- 관리 첫 화면 = 🐾 RPG → 📊 현황. 관리 탭 아래 "학생 앱 서버 코드 v○○" 로 배포 버전 확인 가능.
- 📊 현황 '못 불러왔어요(인터넷 연결 확인)' 진짜 원인(12/14): 'OO쌤' 로그인으로 관리하면 요청의 `name`이 선생님 이름이라 서버가 현황표 대신 그 선생님 한 명만 돌려줬음 → v77부터 한 명 보기는 `who`로 보냄. (v76: 속성 한 번에 읽기로 빠르게)
- 아직 확인 못 한 것: 12/9 '연결 안 됨' 원인(사용자 답 없음).
