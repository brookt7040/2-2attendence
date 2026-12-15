/**
 * 🐾 냥냥 출석 아일랜드 — 구글 시트 동기화 서버 (v32 · ⚙️ 학생 화면 설정을 시내쌤 관리로 · v31 🏘️ 마을 소식 · v30 ✨📢 마을 공지 켜기/끄기·시간 · v29 🟢 지금 접속 중 · v28 👑 학생용 출석부 비밀 관리자 전환 · v27 🧹 청소 당번 이유별 색 · v26 💤 접속 금지 시간 · v25 🚫 비속어 단계별 제한·애교 말로 바꾸기·선생님 알림 · v24 안내 사이트 버전·업데이트 내역 · 이전: 💡 마을 개선 의견 게시판·입장 코드 모두 다시 입력·로그인 전 선생님께 연락·보기 전용에 말풍선·청소당번·시간표·영어 다시 풀기(연습)·선생님 귓속말 보기 · 📓 관리 수첩(욕설·수업 지각)·출석부 입장 코드·보기 전용·💬 내 상태·빈 명단 덮어쓰기 막기·욕설 거르기 강화·마을 놀이 하루 20번·선생님 냥이 모든 아이템·캐시로 빠르게·잠금 줄이기·선생님 집 꾸미기 무제한·학급회의 칠판·선생님 마법·서버 시계 맞추기·학교 계정으로 이사·속성 캐시·하나 하루 5번·회의 단상·영어 학원)
 *
 * 이 코드를 구글 시트의 [확장 프로그램] → [Apps Script]에 붙여넣고
 * [배포] → [새 배포] (이미 배포했다면 [배포 관리] → ✏️ → 새 버전)
 *   유형: 웹 앱 / 실행: 나 / 액세스: 모든 사용자
 * 나온 웹 앱 주소(…/exec)를 출석부 ⚙️ 설정 → ☁️ 동기화 칸에 붙여넣으면 끝!
 *
 * 시트 구성 (자동으로 만들어져요)
 *  - 중요공지 : A2칸부터 적으면 출석부 '📌 중요 공지' 칸에 떠요. 비우면 내려가요.
 *  - 알림 : A2칸부터 한 줄에 하나씩 적으면 모든 화면의 '오늘의 알림'에 떠요.
 *  - 종례 : A2칸부터 한 줄에 하나씩 적으면 '종례하기' 화면과 학생 페이지에 떠요.
 *  - 학급회의 : A2칸에 회의 주제, B2칸부터 안건을 한 줄에 하나씩 적으면 출석부 '🗳️ 학급회의' 칠판에 떠요.
 *  - 대화 : 학생 페이지 '우리 반 대화'(귓속말 포함) 기록이에요. 선생님은 모두 볼 수 있어요.
 *  - 건의함 : 학생이 보낸 질문·건의와 선생님 답변이에요.
 *  - 냥코인 : 냥코인이 들어오고 나간 모든 기록(통장)이에요. 잔액은 이 기록을 더해서 계산해요.
 *  - 신청 : 학생의 미션 완료 신청 · 쿠폰 사용 신청이에요. 선생님이 확인하면 상태가 바뀌어요.
 *  - data : 출석부 데이터 저장용이에요. 직접 고치지 마세요.
 *
 * 🔐 보안 (v3)
 *  - 교사 열쇠가 있는 기기(교실 TV 등)만 출석·설정·EXP를 바꿀 수 있어요.
 *  - 학생 페이지는 '공개 정보'만 받고, 비밀번호가 맞을 때 본인 고양이 꾸미기와 알림 확인만 할 수 있어요.
 *  - 학생 비밀번호와 교사 열쇠는 암호화(해시)해서 스크립트 속성에 보관해요. 시트에는 저장되지 않아요.
 */
const DATA_SHEET = 'data';
const NOTICE_SHEET = '알림';
const NOTICE_HEADER = '📢 오늘의 알림 — A2칸부터 한 줄에 하나씩 적으세요 (모든 화면에 자동 반영)';
const CLOSING_SHEET = '종례';
const MEETING_SHEET = '학급회의';
const URGENT_SHEET = '중요공지', URGENT_HEADER = '📌 중요 공지 (A2칸부터 한 줄에 하나 · 비우면 내려가요)';
const CLOSING_HEADER = '📋 종례 — A2칸부터 한 줄에 하나씩 적으세요 (종례하기 화면에 자동 반영)';
const API_VERSION = 78;   // ⬆️ 서버 코드를 고칠 때마다 올려요 (출석부가 '업데이트 필요'를 알려 줘요)
const COIN_SHEET = '냥코인', COIN_HEADER = ['번호', '시간', '이름', '코인', '내용', '구분', '중복키'];
const REQ_SHEET = '신청', REQ_HEADER = ['번호', '시간', '이름', '종류', '항목', '코인', '상태', '처리 시간', '항목ID'];
const EMOTES = ['👋', '💛', '😂', '😮', '🎉', '😭', '👍', '🐾', '💤', '🎣', '💧', '😺', '📸', '🙋', '✋'];
// 🪑 앉을 수 있는 자리 수 — 마을 화면(index.html의 V_OBJS · HALL_TABLES)과 같아야 해요
const SEAT_CAP = {
  out: { fountain: 4, bench1: 2, bench2: 2, longbench: 4, tower: 3, scratch: 1, hammock: 1, box1: 1, box2: 1, sun: 3, pond: 4, churu: 1, swing: 2, cushions: 3, yarn: 1, photo: 6, slide: 1 },
  hall: { T1: 4, T2: 4, T3: 4, T4: 4, T5: 4, T6: 5, PRES: 1, VICE: 1 },
  west: { umb1: 2, umb2: 2, umb3: 2, boat: 3, rock: 4, castle: 2, surf: 1 },
  east: { camp: 5, logs: 3, mush: 3, swing2: 1, stump: 1, berry: 4 },
  south: { park: 3, sandbox: 2, starnet: 4 },
  alley: { trash: 2 },
  eng: { D1: 1, D2: 1, D3: 1, D4: 1, D5: 1, D6: 1, D7: 1, D8: 1, D9: 1, D10: 1, D11: 1, D12: 1 },
  cafe: { C1: 1, C2: 1, C3: 1, C4: 1, C5: 1, C6: 1, C7: 1, C8: 1, C9: 1, C10: 1 }
};
const HOUSE_ORDER = ['h_box', 'h_tent', 'h_cabin', 'h_cottage', 'h_castle'];
const HANA_LV = [0, 20, 60, 120, 200, 320];
const HANA_DAILY = 5;          // 🐱 하나와는 하루에 5번까지 놀 수 있어요
const CHAT_SHEET = '대화', CHAT_HEADER = ['번호', '시간', '보낸 사람', '받는 사람(빈칸=전체)', '내용', '상태'];
const SIG_SHEET = '서명', SIG_HEADER = ['신청번호', '과목', '서명'];
const MAIL_SHEET = '편지함', MAIL_HEADER = ['번호', '시간', '보낸 사람', '받는 사람', '종류', '내용(가림)', '읽음', '확인', '미션', '도착'];
const DIARY_SHEET = '일기장', DIARY_HEADER = ['번호', '날짜', '이름', '내용(가림)', '시간'];
const MENU_SHEET = '급식번역', MENU_HEADER = ['번호', '날짜', '이름', '영어 메뉴', '상태', '시간'];
const STORY_SHEET = '스토리답', STORY_HEADER = ['스토리', '이름', '답', '시간'];
const IDEA_SHEET = '마을의견', IDEA_HEADER = ['번호', '시간', '보낸 사람', '익명', '비밀', '내용', '좋아요', '상태', '종류', '시내T 답', '답 시간', '진행'];
const IDEA_ST_ = ['', 'review', 'done', 'hold', 'no'];   // 새 의견 · 검토중 · 반영 · 보류 · 안 함
const IDEA_CATS_ = ['free', 'mission', 'board', 'cat', 'shop', 'village', 'q', 'etc'];   // 💬 우리 반 광장: 자유 게시판 · 💡 의견함(출석부·고양이·상점·마을·질문·기타)
const ASK_SHEET = '건의함', ASK_HEADER = ['번호', '시간', '보낸 사람', '종류', '내용', '익명', '답변', '답변 시간', '상태'];
// 기본 금지어 (선생님이 설정에서 더 넣을 수 있어요) — 걸리면 민망한 애교 말로 바뀌어요
const BASE_BAN = ['시발', '씨발', '씨빨', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '개새', '새끼', 'ㅅㄲ', '지랄', 'ㅈㄹ', '좆', '존나', 'ㅈㄴ',
  '닥쳐', '꺼져', '미친놈', '미친년', '엠창', '니애미', '느금', '애미', '애비', '꼴통', '찐따', '장애인새', '죽어'];
const MAX_FAIL = 5, LOCK_MINUTES = 10;
const VILLAGE_ACT_DAILY = 20;   // 🎣 마을 놀이(츄르 뽑기·낚시·마시멜로 등) 하루 횟수

// 학생이 직접 고를 수 있는 꾸미기 (레벨 · 자리 · 색 개수) — 출석부 화면의 ITEMS와 같아야 해요
const ITEM_RULES = {
  eye:      { lv: 1,  slot: 'eye',   n: 7 },
  mouth:    { lv: 1,  slot: 'mouth', n: 5 },
  sprout:   { lv: 2,  slot: 'top',   n: 6 },
  bow:      { lv: 3,  slot: 'earR',  n: 6 },
  scarf:    { lv: 4,  slot: 'neck',  n: 6 },
  fur5:     { lv: 5,  slot: 'fur',   n: 11 },
  flower:   { lv: 5,  slot: 'earL',  n: 5 },
  starclip: { lv: 6,  slot: 'earR',  n: 5 },
  wings:    { lv: 7,  slot: 'back',  n: 5 },
  crown:    { lv: 8,  slot: 'top',   n: 5 },
  wizard:   { lv: 9,  slot: 'top',   n: 5 },
  fur:      { lv: 10, slot: 'fur',   n: 6 },
  tfur:     { lv: 1,  slot: 'fur',   n: 5, teacher: true },    // 👑 선생님 전용 털빛
  /* 🛒 상점에서 산 친구만 (inv.cats) */
  santa: { lv: 1, slot: 'top', n: 3, buy: true }, antler: { lv: 1, slot: 'top', n: 2, buy: true }, glasses: { lv: 1, slot: 'face', n: 3, buy: true },
  sunglasses: { lv: 1, slot: 'face', n: 2, buy: true }, headphones: { lv: 1, slot: 'top', n: 3, buy: true }, halo: { lv: 1, slot: 'top', n: 2, buy: true },
  heart: { lv: 1, slot: 'top', n: 2, buy: true }, cherry: { lv: 1, slot: 'earL', n: 3, buy: true }, strawberry: { lv: 1, slot: 'top', n: 3, buy: true }, nightcap: { lv: 1, slot: 'top', n: 2, buy: true },
  /* 👕 고양이 옷 (몸) */
  hoodie: { lv: 1, slot: 'body', n: 3, buy: true }, uniform: { lv: 1, slot: 'body', n: 3, buy: true }, santasuit: { lv: 1, slot: 'body', n: 2, buy: true },
  hanbok: { lv: 1, slot: 'body', n: 3, buy: true }, overalls: { lv: 1, slot: 'body', n: 2, buy: true }, cape: { lv: 1, slot: 'body', n: 2, buy: true },
  stripe: { lv: 1, slot: 'body', n: 3, buy: true }, raincoat: { lv: 1, slot: 'body', n: 2, buy: true }, pajama: { lv: 1, slot: 'body', n: 2, buy: true },
  tracksuit: { lv: 1, slot: 'body', n: 2, buy: true }, tuxedo: { lv: 1, slot: 'body', n: 2, buy: true }, xsweater: { lv: 1, slot: 'body', n: 2, buy: true }
};
const LOOK_SLOTS = ['eye', 'mouth', 'top', 'earR', 'earL', 'neck', 'back', 'fur', 'face', 'body'];

/* ---------------- 입구 ---------------- */
function doGet(e) {
  propsW_ = null;
  try {
    const mv = props_().getProperty('movedTo'); if (mv) return out_({ ok: false, error: 'moved', movedTo: mv, api: API_VERSION });
    return out_(publicGet_((e && e.parameter) || {}));
  }
  catch (err) { return out_(busyOut_(err)); }
}

function doPost(e) {
  propsW_ = null;
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const mv = props_().getProperty('movedTo'); if (mv) return out_({ ok: false, error: 'moved', movedTo: mv, api: API_VERSION });
    if (body.action === 'student') return out_(handleStudent_(body));
    if (body.action === 'sos') return out_(sos_(body));
    if (body.action === 'tpass') return out_(tpass_(body));
    if (body.action === 'padMaster') return out_(padMaster_(body));
    if (body.action === 'mealSet') return out_(mealSet_(body));   // 🍱 급식 관리자 (오늘 급식만)
    if (body.action === 'nbEdit') return out_(nbEdit_(body));     // 📢 학생 앱 공지사항 ✏️ 고치기 (관리자 · 부관리자 · 지각 관리자 비밀번호)
    if (body.action === 'menuTrList' || body.action === 'menuTrOk') { if (!mealAuth_(body.mpin)) return out_({ ok: false, error: 'wrong' }); if (body.action === 'menuTrOk') menuTrSet_(body.id, !!body.ok); return out_({ ok: true, list: menuTrList_() }); }    // 👑 선생님 통과 (마스터 관리자 비밀번호)          // 🚨 로그인 없이 선생님께 긴급 메시지
    let auth;
    if (body.tmode && body.name && isTeacherName_(body.name)) {   // 👑 학생 페이지에 'OO쌤'으로 로그인하면 관리자
      const c = checkStudent_(String(body.name), body.pin);
      auth = c.ok ? { ok: true, needKey: false } : { ok: false };
    } else if (body.apin) auth = apinAuth_(body.apin);
    else auth = teacherAuth_(body.key);
    if (!auth.ok) return out_({ ok: false, error: 'auth', api: API_VERSION });
    if (body.tmode && auth.needKey) return out_({ ok: false, error: 'nokey', api: API_VERSION });   // 학생 페이지 선생님 모드는 열쇠가 꼭 있어야 해요
    if (auth.role && auth.role !== 'admin') {      // 🛡️ 부관리자 · 지각 관리자: 정해진 일만
      if (body.action && !HELPER_ACTIONS_[body.action]) return out_({ ok: false, error: 'role', api: API_VERSION });
      if (!body.action && Array.isArray(body.ops)) { const n0 = body.ops.length; body.ops = body.ops.filter(helperOpOk_); if (body.ops.length < n0) body.__dropped = n0 - body.ops.length; }
    }
    if (body.action === 'pull') return out_(teacherPull_(body, auth));
    if (body.action === 'chat') { const reps = wReports_(); return out_({ ok: true, cfg: chatCfg_(), msgs: readChat_(Number(body.after || 0), function (m) { return teacherSees_(m, reps, ''); }).map(function (m) { return markRep_(m, reps); }), reports: reps.slice(-30) }); }   // 🤫 귓속말은 신고된 것만
    if (body.action === 'presence') return out_(presence_());
    if (body.action === 'stuCfg') return out_({ ok: true, cfg: stuCfg_(), strikes: strikes_() });
    if (body.action === 'asks') return out_({ ok: true, asks: readAsks_(function () { return true; }) });
    if (body.action === 'coins') return out_(teacherCoins_());
    if (body.action === 'fund') { const c = fundCfg_(), f = fundCalc_(readCoins_(), c), mp = readRows_().map; return out_({ ok: true, cfg: c, per: f.per, raw: f.raw, total: f.total, kids: kidNames_(mp), missions: (economy_(mp).missions || []).map(function (m) { return { id: m.id, name: m.name, cat: m.cat }; }) }); }
    if (body.action === 'overview') { try { const who = body.who != null ? String(body.who || '') : (body.name && !isTeacherName_(body.name) ? String(body.name) : ''); return out_(overview_(who)); }   // 👤 한 명은 who로 (name은 'OO쌤' 로그인 이름이라 섞이면 현황표 대신 선생님 한 명만 나왔어요)
     catch (e) { return out_({ ok: false, error: String((e && e.message) || e).slice(0, 200) }); } }   // 📊 현황표 · 👤 한 명 자세히
    if (body.action === 'story') return out_(storyView_('선생님'));
    if (body.action === 'menuTr') return out_({ ok: true, list: menuTrList_() });
    if (body.action === 'sig') { const sh = sheet_(SIG_SHEET, SIG_HEADER), n = sh.getLastRow(), r = n < 2 ? null : sh.getRange(2, 1, n - 1, 3).getValues().filter(function (x) { return Number(x[0]) === Number(body.id); })[0]; return out_({ ok: true, subj: r ? String(r[1]) : '', sig: r ? String(r[2]) : '' }); }   // ✍️ 학습태도 서명 보기
    if (body.action === 'backup') return out_(backupAll_());
    if (body.action === 'ecoGet') { const mp = readRows_().map; return out_({ ok: true, economy: (mp.config && mp.config.economy) || null, feat: feat_(), featRev: Number(props_().getProperty('featRev') || 0) }); }
    if (body.action === 'limits') { const mp = readRows_().map; let bl = []; try { bl = JSON.parse(props_().getProperty('banlog:' + todayStr_()) || '[]'); } catch (e) {} return out_({ ok: true, limRev: Number(props_().getProperty('limRev') || 0), limits: limitsRaw_(), def: LIMIT_DEF_, game: (economy_(mp).game) || {}, stats: gatherStats_(mp), today: todayStr_(), banlog: bl, periods: classPeriods_(mp) }); }
    if (body.action === 'classSweep') return out_(classSweep_(!!body.dry));
    if (body.action === 'unban') return out_(unban_(String(body.name || ''), body.code, readRows_().map));
    if (body.action === 'expInfo') { const mp = readRows_().map, pub = mp.pub || {}; return out_({ ok: true, priv: pub.priv || {}, th: pub.lvTh || [], names: pub.lvNames || [], bonus: expAdjList_(mp) }); }
    if (body.action === 'coinPurge') return out_(coinPurge_(String(body.before || ''), !!body.dry));
    if (body.action === 'today') {           // 📱 선생님 모드(학생 페이지): 오늘 출석 현황
      const map = readRows_().map, ds = todayStr_();
      return out_({ ok: true, ds: ds, records: ((map['day:' + ds] || {}).records) || {}, remote: remoteList_().map(function (x) { return x.n; }),
        students: ((map.pub || {}).students || []).map(function (x) { return x.name; }), mega: megaList_(), banners: todayList_('banners'), butler: butlerToday_(), songs: todayList_('songs') });
    }
    if (body.action === 'free') {
      if (body.set) {
        const f = free_();
        ['chat', 'game'].forEach(function (k) { if (body.set[k] !== undefined) f[k] = Math.max(0, Number(body.set[k]) || 0); });
        props_().setProperty('free', JSON.stringify(f));
      }
      return out_({ ok: true, free: free_(), now: Date.now(), chatCfg: chatCfg_() });
    }
    return out_(handlePost_(body, auth));
  } catch (err) { return out_(busyOut_(err)); }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- 공통 도구 ---------------- */
/* 속성 저장소: 읽기는 캐시를 먼저 봐서 구글 하루 한도(속성 읽기·쓰기)를 아껴요 */
const PROPS_NONE_ = '\u0000';
let propsW_ = null;
/* 🔒 잠금: 읽기만 하는 요청은 잠그지 않고, 마을 이동·대화처럼 가벼운 일은 출석부 잠금과 따로 써요 (서로 기다리지 않게) */
const NOLOCK_ = { releaseLock: function () {} };
function lockFor_(need, ms) {
  if (!need) return NOLOCK_;
  const l = LockService.getScriptLock(); l.waitLock(ms); return l;
}
function lightLock_(ms) {
  let l = null; try { l = LockService.getDocumentLock(); } catch (e) {}
  if (!l) l = LockService.getScriptLock();
  l.waitLock(ms); return l;
}
function busyOut_(err) {
  const m = String(err);
  return /잠금|lock|timed out|시간초과/i.test(m) ? { ok: false, error: 'busy', msg: '서버가 잠깐 바빠요' } : { ok: false, error: m };
}
function props_() {
  if (propsW_) return propsW_;
  const P = PropertiesService.getScriptProperties(), C = CacheService.getScriptCache(), memo = {};
  propsW_ = {
    getProperty: function (k) {
      if (k in memo) return memo[k];
      let v = C.get('P:' + k);
      if (v === null) { v = P.getProperty(k); try { C.put('P:' + k, v === null ? PROPS_NONE_ : v, 300); } catch (e) {} }   // 읽어서 채운 값은 5분만 (동시에 바뀌어도 오래 꼬이지 않게)
      v = v === PROPS_NONE_ ? null : v; memo[k] = v; return v;
    },
    setProperty: function (k, v) { v = String(v); P.setProperty(k, v); memo[k] = v; try { C.put('P:' + k, v, 21600); } catch (e) { C.remove('P:' + k); } return propsW_; },
    deleteProperty: function (k) { P.deleteProperty(k); memo[k] = null; try { C.put('P:' + k, PROPS_NONE_, 21600); } catch (e) {} return propsW_; },
    getProperties: function () { return P.getProperties(); },
    setProperties: function (o) { P.setProperties(o); Object.keys(o).forEach(function (k) { memo[k] = String(o[k]); C.remove('P:' + k); }); return propsW_; }
  };
  return propsW_;
}
function version_() { return Number(props_().getProperty('v') || 0); }
function bump_() { const v = version_() + 1; props_().setProperty('v', String(v)); return v; }

function salt_() {
  let s = props_().getProperty('salt');
  if (!s) { s = Utilities.getUuid(); props_().setProperty('salt', s); }
  return s;
}
function hash_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt_() + '|' + String(text));
  return bytes.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}
function todayStr_() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
}

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, header.length).setValues([header]);
  }
  return sh;
}
function readNotices_() { return readList_(NOTICE_SHEET, NOTICE_HEADER); }
function writeNotices_(list) { writeList_(NOTICE_SHEET, NOTICE_HEADER, list); }
/* ⚡ 시트 목록(알림·종례·중요공지·학급회의)은 20초 동안 기억해 둬요. 시트에서 직접 고쳐도 20초 안에 반영돼요 */
const LIST_TTL_ = 20;
function readList_(name, header) {
  const k = 'L:' + name;
  try { const hit = cache_().get(k); if (hit) return JSON.parse(hit); } catch (e) {}
  const v = readListRaw_(name, header);
  try { cache_().put(k, JSON.stringify(v), LIST_TTL_); } catch (e) {}
  return v;
}
function readListRaw_(name, header) {
  const sh = sheet_(name, [header]);
  const n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 1).getDisplayValues()
    .map(function (r) { return String(r[0]).trim(); })
    .filter(function (t) { return t; });
}
function writeList_(name, header, list) {
  try { cache_().put('L:' + name, JSON.stringify(list.map(String).map(function (t) { return t.trim(); }).filter(function (t) { return t; })), LIST_TTL_); } catch (e) {}
  const sh = sheet_(name, [header]);
  const n = sh.getLastRow();
  if (n >= 2) sh.getRange(2, 1, n - 1, 1).clearContent();
  if (list.length) sh.getRange(2, 1, list.length, 1).setValues(list.map(function (t) { return [String(t)]; }));
}

/* 🗳️ 학급회의 칠판: A2 = 회의 주제, B2부터 = 안건 (한 줄에 하나) */
function readMeeting_() {
  try { const hit = cache_().get('L:' + MEETING_SHEET); if (hit) return JSON.parse(hit); } catch (e) {}
  const v = readMeetingRaw_();
  try { cache_().put('L:' + MEETING_SHEET, JSON.stringify(v), LIST_TTL_); } catch (e) {}
  return v;
}
function readMeetingRaw_() {
  const sh = sheet_(MEETING_SHEET, ['🗳️ 회의 주제 (A2)', '📝 안건 (B2부터 한 줄에 하나)']);
  const n = sh.getLastRow();
  if (n < 2) return { title: '', items: [] };
  const v = sh.getRange(2, 1, n - 1, 2).getDisplayValues();
  return { title: String(v[0][0] || '').trim(), items: v.map(function (r) { return String(r[1] || '').trim(); }).filter(function (t) { return t; }) };
}
function writeMeeting_(title, items) {
  try { cache_().put('L:' + MEETING_SHEET, JSON.stringify({ title: String(title || '').slice(0, 60), items: items.map(function (t) { return String(t).slice(0, 80); }).filter(function (t) { return t.trim(); }) }), LIST_TTL_); } catch (e) {}
  const sh = sheet_(MEETING_SHEET, ['🗳️ 회의 주제 (A2)', '📝 안건 (B2부터 한 줄에 하나)']);
  const n = sh.getLastRow();
  if (n >= 2) sh.getRange(2, 1, n - 1, 2).clearContent();
  sh.getRange(2, 1).setValue(String(title || '').slice(0, 60));
  if (items.length) sh.getRange(2, 2, items.length, 1).setValues(items.map(function (t) { return [String(t).slice(0, 80)]; }));
}
/* 🛡️ 아무것도 안 바꾼 처음 상태(명단이 친구1~5뿐)인지 */
function looksDefault_(cfg) {
  const st = (cfg && cfg.students) || [];
  return !cfg || !st.length || st.every(function (n) { return /^친구\d+$/.test(String(n)); });
}
function pubDefault_(pub) {
  const st = (pub && pub.students) || [];
  return !st.length || st.every(function (x) { return /^친구\d+$/.test(String((x && x.name) || x)); });
}
/* ⚡ 'data' 시트는 캐시에 줄마다 담아 두고 읽어요 (시트를 통째로 읽는 건 캐시가 비었을 때만 · 10분)
 *  DR:# = 줄 목록 · DR:키 = 그 줄 JSON (100KB 넘는 줄은 시트에서 그 줄만 읽어요) */
const DR_TTL_ = 600;
function drDrop_() { try { cache_().removeAll(['DR:#']); drTouch_(); } catch (e) {} }
function drTouch_() { try { cache_().put('DR:v', String(Date.now()) + Math.random(), 21600); } catch (e) {} }   // 쓰는 중에 읽은 옛 값이 캐시에 덮어쓰지 않게
function drPut_(k, json) { try { if (json.length < 95000) cache_().put('DR:' + k, json, DR_TTL_); else cache_().remove('DR:' + k); } catch (e) {} }
function readRows_() {
  const sh = sheet_(DATA_SHEET, ['key', 'json', 'updated']), C = cache_();
  try {
    const ix = JSON.parse(C.get('DR:#') || 'null');
    if (ix && ix.keys && ix.rows) {
      const got = C.getAll(ix.keys.map(function (k) { return 'DR:' + k; })), map = {}, miss = [];
      ix.keys.forEach(function (k) { const v = got['DR:' + k]; if (v == null) miss.push(k); else { try { map[k] = JSON.parse(v); } catch (e) { miss.push(k); } } });
      if (miss.length <= 4) {
        miss.forEach(function (k) {
          const r = sh.getRange(ix.rows[k], 1, 1, 2).getValues()[0];
          if (String(r[0]) !== k) throw new Error('shift');
          try { map[k] = JSON.parse(r[1]); } catch (e) {} drPut_(k, String(r[1]));
        });
        return { sh: sh, map: map, rows: ix.rows };
      }
    }
  } catch (e) {}
  const v0 = C.get('DR:v'), n = sh.getLastRow();
  const map = {}, rows = {}, put = {};
  if (n >= 2) {
    sh.getRange(2, 1, n - 1, 2).getValues().forEach(function (r, i) {
      if (!r[0]) return;
      rows[r[0]] = i + 2;
      try { map[r[0]] = JSON.parse(r[1]); } catch (err) {}
      if (String(r[1]).length < 95000) put['DR:' + r[0]] = String(r[1]);
    });
  }
  try { if (C.get('DR:v') === v0) C.putAll(put, DR_TTL_), C.put('DR:#', JSON.stringify({ keys: Object.keys(rows), rows: rows }), DR_TTL_); } catch (e) {}
  return { sh: sh, map: map, rows: rows };
}
function writeRows_(db, keys) {
  const now = new Date();
  keys.forEach(function (k) {
    const row = [k, JSON.stringify(db.map[k]), now];
    if (db.rows[k]) { db.sh.getRange(db.rows[k], 1, 1, 3).setValues([row]); drTouch_(); drPut_(k, row[1]); }
    else { db.sh.appendRow(row); db.rows[k] = db.sh.getLastRow(); drDrop_(); }   // 새 줄이 생기면 줄 목록을 다시 읽어요
  });
}

/* ---------------- 🔐 교사 열쇠 ---------------- */
/* 👑 학생용 출석부 → 관리자 출석부: 관리자 · 부관리자 · 지각 관리자 비밀번호로도 열 수 있어요 (틀리면 10분에 10번까지) */
function apinAuth_(pin) {
  const c = cache_(), f = Number(c.get('apinfail') || 0);
  if (f >= 10) Utilities.sleep(3000);   // 많이 틀리면 느려지기만 해요 (선생님은 맞는 비밀번호로 언제든 들어와요)
  let list = null; try { list = JSON.parse(props_().getProperty('apins') || 'null'); } catch (e) {}
  if (!list || Array.isArray(list)) {      // 처음 한 번(또는 예전 모양): 설정에서 비밀번호를 읽어 와요
    list = apinList_(readRows_().map.config || {});
    try { props_().setProperty('apins', JSON.stringify(list)); } catch (e) {}
  }
  const h = pin ? hash_('P:' + String(pin)) : '';
  if (h) { const role = ['admin', 'sub', 'late'].filter(function (r) { return list[r] && list[r] === h; })[0]; if (role) return { ok: true, needKey: false, role: role }; }
  try { c.put('apinfail', String(f + 1), 600); } catch (e) {}
  return { ok: false };
}
/* 🔐 관리자 · 부관리자 · 지각 관리자 비밀번호 (해시만 · 역할별) */
function apinList_(cf) {
  const o = {}; [['admin', 'adminPin'], ['sub', 'subPin'], ['late', 'latePin']].forEach(function (p) { if (cf[p[1]]) o[p[0]] = hash_('P:' + cf[p[1]]); });
  return o;
}
/* 🛡️ 부관리자 · 지각 관리자 비밀번호로 연 출석부가 할 수 있는 일 (화면에서만 막으면 우회할 수 있어서 서버에서도 막아요)
 *  출석 터치 · 청소 · 공지 · 시간표 · 수업 지각/욕설 기록 · 공개 정보 · 원격 출석/EXP 받아 가기 · 출석 코인(작은 금액)만 · 선생님 열쇠 · 비밀번호 · 코인 지급 · 설정은 안 돼요 */
const HELPER_ACTIONS_ = { pull: 1, today: 1, limits: 1, unban: 1 };
const HELPER_OPS_ = { rec: 1, clean: 1, pub: 1, look: 1, notices: 1, urgent: 1, closing: 1, hw: 1, meeting: 1, remoteAck: 1, expAck: 1, coinAdd: 1, tt: 1, noteAdd: 1, noteDel: 1, strikeSet: 1 };   // tt = 시간표 · note = 수업 지각·욕설 기록 · strikeSet = 대화 제한 풀기
function helperOpOk_(o) {
  if (!o || !HELPER_OPS_[o.op]) return false;
  if ((o.op === 'rec' || o.op === 'look') && isTeacherName_(String(o.name || ''))) return false;     // OO쌤 카드는 관리자만
  if (o.op === 'coinAdd') { const a = Number(o.amt) || 0; return a > 0 && a <= 300 && /^(att|col|m):/.test(String(o.key || '')); }   // 출석 · 도감 · 출석 연속 미션 보상만
  return true;
}
const PIN_MASK_ = '\u0000🔒';   // 관리자 비밀번호 자리 (아무도 칠 수 없는 값 → 그 기기에서는 관리자 기능이 잠겨요)
function maskPins_(cfg, role) {
  if (!cfg || role === 'admin' || !role) return cfg;
  const c = Object.assign({}, cfg);
  ['adminPin', 'mealPin'].forEach(function (k) { if (c[k]) c[k] = PIN_MASK_; });
  if (role !== 'sub' && c.subPin) c.subPin = PIN_MASK_;
  if (role !== 'late' && c.latePin) c.latePin = PIN_MASK_;
  return c;
}
/* 📔 수첩 마스터 열쇠 (마스터 관리자 비밀번호) */
function padMaster_(body) {
  const c = cache_(), f = Number(c.get('pmfail') || 0);
  if (f >= 5) Utilities.sleep(Math.min(8000, 1500 * (f - 4)));
  const cf = readRows_().map.config || {}, pin = String(body.mpin || '');
  if (!cf.adminPin || !pin || pin !== String(cf.adminPin)) { try { c.put('pmfail', String(f + 1), 1800); } catch (e) {} return { ok: false, error: 'wrong' }; }
  const P = props_(), sh = sheet_(PAD_SHEET, PAD_HEADER);
  if (body.op === 'set') {
    if (P.getProperty('padMasterPub') && !body.force) return { ok: false, error: 'exists' };
    if (!/^[A-Za-z0-9+/=]{200,1000}$/.test(String(body.pub || '')) || !/^[A-Za-z0-9+/=.]{200,6000}$/.test(String(body.wpriv || ''))) return { ok: false, error: 'bad' };
    P.setProperty('padMasterPub', String(body.pub)); P.setProperty('padMasterPriv', String(body.wpriv)); return { ok: true };
  }
  if (body.op === 'rewrap') { if (!/^[A-Za-z0-9+/=.]{200,6000}$/.test(String(body.wpriv || ''))) return { ok: false, error: 'bad' }; P.setProperty('padMasterPriv', String(body.wpriv)); return { ok: true }; }
  if (body.op === 'get') { const r = padRead_(sh, padFind_(sh, String(body.name || ''))); return { ok: true, blob: r.blob, t: r.t }; }
  const n = sh.getLastRow(), list = n < 2 ? [] : sh.getRange(2, 1, n - 1, 4).getValues().filter(function (r) { return Number(r[3]) > 0; }).map(function (r) { return { name: String(r[0]), t: String(r[1]) }; });
  return { ok: true, pub: P.getProperty('padMasterPub') || '', wpriv: P.getProperty('padMasterPriv') || '', list: list };
}
/* 👑 선생님 통과: 마스터 관리자 비밀번호면 이 기기는 잠자는 시간·입장 코드를 건너뛰어요 */
function tpass_(body) {
  const c = cache_(), f = Number(c.get('tpassfail') || 0);
  if (f >= 5) Utilities.sleep(Math.min(8000, 1500 * (f - 4)));
  const cf = readRows_().map.config || {}, pin = String(body.tpin || '');
  if (!cf.adminPin || !pin || pin !== String(cf.adminPin)) { try { c.put('tpassfail', String(f + 1), 1800); } catch (e) {} return { ok: false, error: 'wrong' }; }
  return { ok: true, api: API_VERSION, code: String(cf.accessCode || ''), hours: Number(cf.accessHours) || 3, epoch: Number(cf.accessEpoch) || 0 };
}
function teacherAuth_(key) {
  const stored = props_().getProperty('teacherKey');
  if (!stored) return { ok: true, needKey: true };          // 아직 열쇠를 정하지 않았어요
  return { ok: !!key && hash_('T:' + key) === stored, needKey: false };
}

/* ---------------- 공개 정보 (학생 페이지) ---------------- */
function publicState_(map) {
  const pub = map.pub || {};
  const looks = (map.config && map.config.looks) || {};
  const lookAt = map.lookAt || {};
  return {
    title: pub.title || '',
    ds: pub.ds || '',
    clean: pub.clean || [],
    cleanWhy: pub.cleanWhy || {},
    students: (pub.students || []).map(function (s) {
      return { name: s.name, lv: s.lv, lvName: s.lvName, look: looks[s.name] || s.look || {}, lookAt: lookAt[s.name] || 0, status: ((map.statuses || {})[s.name] || {}).t || '' };
    })
  };
}
/* 💤 접속 금지 시간 (선생님이 설정) */
function sleepCfg_() { try { return JSON.parse(props_().getProperty('sleepCfg') || 'null'); } catch (e) { return null; } }
function sleepNow_() {
  const s = sleepCfg_(); if (!s || !s.on || !s.start || !s.end || s.start === s.end) return false;
  const t = Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm');
  return s.start < s.end ? (t >= s.start && t < s.end) : (t >= s.start || t < s.end);
}
function publicGet_(p) {
  if (p.village) return villageState_();
  if (p.room) return roomState_(String(p.room));
  if (p.card) return cardOf_(String(p.card));
  if (p.board) { if (p.cid) touchAnon_(p.cid); return boardOf_(String(p.gate || '')); }
  if (p.guide) { const sc = stuCfg_(); return { ok: true, api: API_VERSION, ver: String(sc.guideVer || ''), notes: String(sc.guideNotes || ''), sleep: sleepCfg_(), reload: reloadInfo_(), now: Date.now() }; }   // 📖 안내 사이트 버전·업데이트 내역
  const v = version_();
  const res = { ok: true, api: API_VERSION, now: Date.now(), v: v, notices: readNotices_(), closing: readList_(CLOSING_SHEET, CLOSING_HEADER), urgent: readList_(URGENT_SHEET, URGENT_HEADER) };
  if (p.since === undefined || Number(p.since) !== v) {
    let pub = cacheGet_('pubv:' + v, null);
    if (!pub) { pub = publicState_(readRows_().map); cachePut_('pubv:' + v, pub); }
    res.pub = pub;
  }
  res.hanaLook = hanaLook_(); res.mega = megaList_(); res.butler = butlerToday_(); res.banners = todayList_('banners');
  res.tickerClear = Number(props_().getProperty('tickerClear') || 0);
  { const sc = stuCfg_(); res.sleep = sleepCfg_(); res.closingAt = sc.closingAt || ''; res.ticker = tickerCfg_(); res.news = newsList_(); res.newsOn = sc.news.on; res.newsKinds = sc.news.kinds; res.askOpen = !featOff_('plaza'); res.feat = feat_(); }
  res.meal = mealPub_(); res.hw = hwPub_(); res.reload = reloadInfo_(); res.mealEn = menuEnToday_(); res.story = storyPub_();
  return res;
}

/* ---------------- 교사: 전체 읽기 ---------------- */
/* 🍱 급식 · 📚 숙제: 출석부와 공지사항 탭에 같이 보여요 (선생님이 출석부에서 써요) */
/* 🔄 모든 기기 새로고침: 선생님이 누르면 1분 뒤 모든 화면이 새 코드로 바뀌어요 (그 전에 알림) */
function reloadInfo_() { const at = Number(props_().getProperty('reloadAt') || 0); return at && at > Date.now() - 300000 ? { at: at, now: Date.now() } : null; }
function mealData_() { try { return JSON.parse(props_().getProperty('meal') || '{}') || {}; } catch (e) { return {}; } }
function hwData_() { try { return JSON.parse(props_().getProperty('hw') || '[]') || []; } catch (e) { return []; } }
function mealPub_() { const m = mealData_(), t = todayStr_(), out = {}; if (m[t]) out[t] = m[t]; return out; }   // 🍱 오늘 것만 (급식 알리미가 따로 있어요)
function hwPub_() { const t = todayStr_(); return hwData_().filter(function (h) { return !h.due || h.due >= t; }); }
/* 📢 공지사항 카드 ✏️: 알림·종례·숙제 = 관리자·부관리자 / 청소 = 관리자·부관리자·지각 관리자 (급식은 mealSet) */
function nbEdit_(body) {
  const c = cache_(), f = Number(c.get('nbfail') || 0);
  if (f >= 5) Utilities.sleep(Math.min(8000, 1500 * (f - 4)));
  const cf = readRows_().map.config || {}, pin = String(body.pin || ''), kind = String(body.kind || '');
  const roles = { notices: ['adminPin', 'subPin'], closing: ['adminPin', 'subPin'], hw: ['adminPin', 'subPin'], clean: ['adminPin', 'subPin', 'latePin'] }[kind];
  if (!roles) return { ok: false, error: 'bad' };
  if (!pin || !roles.some(function (k) { return cf[k] && String(cf[k]) === pin; })) { try { c.put('nbfail', String(f + 1), 600); } catch (e) {} return { ok: false, error: 'wrong' }; }
  try { c.remove('nbfail'); } catch (e) {}
  const ops = kind === 'clean' ? (body.ops || []).slice(0, 40).map(function (o) { return { op: 'clean', ds: todayStr_(), name: String(o.name || '').slice(0, 30), v: !!o.v }; })
    : [{ op: kind, list: Array.isArray(body.list) ? body.list.slice(0, 40) : [] }];
  return handlePost_({ ops: ops }, { ok: true });
}
function mealSet_(body) {
  const c = cache_(), f = Number(c.get('mpfail') || 0);
  if (f >= 5) Utilities.sleep(Math.min(8000, 1500 * (f - 4)));
  const cf = readRows_().map.config || {}, pin = String(body.mpin || '');
  if (!pin || !((cf.mealPin && pin === String(cf.mealPin)) || (cf.adminPin && pin === String(cf.adminPin)))) { try { c.put('mpfail', String(f + 1), 1800); } catch (e) {} return { ok: false, error: 'wrong' }; }
  const lock = lightLock_(15000);
  try {
    const m = mealData_(), t = todayStr_(), text = String(body.text || '').slice(0, 400).trim();
    if (text) m[t] = text; else delete m[t];
    props_().setProperty('meal', JSON.stringify(m));
  } finally { lock.releaseLock(); }
  return { ok: true, meal: mealPub_() };
}
function teacherPull_(body, auth) {
  const v = version_();
  const res = { ok: true, api: API_VERSION, now: Date.now(), v: v, needKey: auth.needKey, notices: readNotices_(), closing: readList_(CLOSING_SHEET, CLOSING_HEADER), urgent: readList_(URGENT_SHEET, URGENT_HEADER), meeting: readMeeting_() };
  if (body.remoteOk) { res.remote = claimRemote_(); res.expq = claimExp_(); }
  res.rcode = rcodeCfg_(); res.fund = fundBoard_();
  res.lockdown = props_().getProperty('lockdown') === '1';
  res.meal = mealData_(); res.hw = hwData_(); res.reload = reloadInfo_(); res.mealEn = menuEnToday_(); res.menuTrN = readMenuTr_(function (x) { return x.status === '대기'; }).length; res.story = storyPub_();
  res.mega = megaList_(); res.hanaLook = hanaLook_(); res.butler = butlerToday_(); res.banners = todayList_('banners'); res.songs = todayList_('songs');
  if (body.since === undefined || Number(body.since) !== v) {
    const map = readRows_().map;
    const st = { config: maskPins_(map.config || null, auth.role), days: {}, acks: {}, statuses: map.statuses || {} };
    Object.keys(map).forEach(function (k) {
      if (k.indexOf('day:') === 0) st.days[k.slice(4)] = map[k];
      if (k.indexOf('acks:') === 0) st.acks[k.slice(5)] = map[k];
    });
    res.state = st;
    res.presence = presence_();
    res.megaMin = stuCfg_().mega.min;
    res.strikes = strikes_(); try { res.strikeFeed = JSON.parse(props_().getProperty('strikeFeed') || '[]'); } catch (e) { res.strikeFeed = []; }
    res.asksOpen = readAsks_(function (a) { return !a.reply && !a.del && !a.done; }).length;
    res.counselUrgent = counselUrgent_();
    res.reqOpen = readReqs_(function (r) { return r.status === '대기'; }).length;
    const all = props_().getProperties(), pinSet = [];
    Object.keys(all).forEach(function (k) { if (k.indexOf('pin:') === 0) pinSet.push(k.slice(4)); });
    res.pinSet = pinSet;
  }
  return res;
}

/* ---------------- 교사: 쓰기 ---------------- */
function handlePost_(body, auth) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const db = readRows_();
    const map = db.map, dirty = {};
    let replaced = false, guarded = false;
    const day = function (ds) {
      const k = 'day:' + ds;
      if (!map[k]) map[k] = { records: {}, bonus: [], cleanDone: {} };
      map[k].records = map[k].records || {};
      map[k].bonus = map[k].bonus || [];
      map[k].cleanDone = map[k].cleanDone || {};
      dirty[k] = true;
      return map[k];
    };
    const result = {};
    (body.ops || []).forEach(function (o) {
      switch (o.op) {
        case 'config': {
          if (looksDefault_(o.data) && !looksDefault_(map.config)) { guarded = true; break; }   // 🛡️ 처음 상태(친구1~5) 출석부가 진짜 명단을 덮지 못하게
          const keepLooks = map.config && map.config.looks;
          { const oe = map.config && map.config.economy, ne = o.data && o.data.economy;   // 🧸 미션·상점 설정은 학생 앱 관리에서 고친 게 이겨요 (rev가 큰 쪽)
            if (oe && (!ne || (Number(oe.rev) || 0) > (Number(ne.rev) || 0))) { o.data = Object.assign({}, o.data || {}, { economy: oe }); } }
          cacheDrop_(['v:pub']);
          ['adminPin', 'subPin', 'latePin', 'mealPin'].forEach(function (k) { if (o.data && o.data[k] === PIN_MASK_) o.data[k] = (map.config || {})[k] || ''; });   // 가린 비밀번호가 돌아오면 원래 값 그대로
          map.config = o.data || {};
          try { props_().setProperty('apins', JSON.stringify(apinList_(o.data || {}))); } catch (e) {}
          if (o.data && o.data.sleep !== undefined) try { props_().setProperty('sleepCfg', JSON.stringify(o.data.sleep || null)); } catch (e) {}
          if (keepLooks) map.config.looks = keepLooks;   // 고양이 모습은 'look'으로만 바뀌어요
          dirty.config = true; break;
        }
        case 'look': {
          map.config = map.config || {};
          map.config.looks = map.config.looks || {};
          if (o.look) map.config.looks[o.name] = o.look; else delete map.config.looks[o.name];
          map.lookAt = map.lookAt || {}; map.lookAt[o.name] = Date.now();
          dirty.config = true; dirty.lookAt = true; cacheDrop_(['v:pub']); break;
        }
        case 'pub': if (pubDefault_(o.data) && !pubDefault_(map.pub)) { guarded = true; break; } map.pub = o.data || {}; dirty.pub = true; cacheDrop_(['v:pub']); break;
        case 'notices': writeNotices_(o.list || []); break;
        case 'closing': writeList_(CLOSING_SHEET, CLOSING_HEADER, o.list || []); break;
        case 'urgent': writeList_(URGENT_SHEET, URGENT_HEADER, (o.list || []).slice(0, 5)); break;
        case 'meeting': writeMeeting_(o.title, (o.items || []).slice(0, 30)); break;
        case 'rec': {
          const d = day(o.ds);
          if (o.rec) d.records[o.name] = o.rec; else delete d.records[o.name];
          break;
        }
        case 'bonusAdd': {
          const d = day(o.ds);
          if (!d.bonus.some(function (b) { return b.id === o.entry.id; })) d.bonus.push(o.entry);
          break;
        }
        case 'bonusDel': {
          const d = day(o.ds);
          d.bonus = d.bonus.filter(function (b) { return b.id !== o.id; });
          break;
        }
        case 'noteAdd': {                        // 📓 우리반 관리 수첩 (욕설 · 수업 지각)
          const d = day(o.ds); d.notes = d.notes || [];
          if (o.entry && !d.notes.some(function (b) { return b.id === o.entry.id; })) d.notes.push(o.entry);
          break;
        }
        case 'noteDel': {
          const d = day(o.ds); d.notes = (d.notes || []).filter(function (b) { return b.id !== o.id; });
          break;
        }
        case 'meal': {                           // 🍱 급식 (날짜별 · 비우면 지워요)
          const m = mealData_(), d0 = String(o.ds || ''), t0 = String(o.text || '').slice(0, 400).trim();
          if (/^\d{4}-\d{2}-\d{2}$/.test(d0)) { if (t0) m[d0] = t0; else delete m[d0]; }
          const keys = Object.keys(m).sort(); while (keys.length > 40) delete m[keys.shift()];
          props_().setProperty('meal', JSON.stringify(m)); break;
        }
        case 'tt': {                             // 📅 시간표만 (부관리자 기기도 · 설정 전체는 관리자만 바꿀 수 있어서 따로 받아요)
          const t = o.data;
          if (t && typeof t === 'object' && !Array.isArray(t) && JSON.stringify(t).length < 20000) { map.config = Object.assign({}, map.config || {}, { timetable: t }); dirty.config = true; cacheDrop_(['v:pub']); }
          break;
        }
        case 'hw': {                             // 📚 숙제 목록 통째로
          const list = (Array.isArray(o.list) ? o.list : []).slice(0, 40).map(function (h) {
            return { id: Number(h.id) || Date.now(), subj: String(h.subj || '').slice(0, 12), text: String(h.text || '').slice(0, 200), due: /^\d{4}-\d{2}-\d{2}$/.test(String(h.due || '')) ? String(h.due) : '' };
          }).filter(function (h) { return h.text; });
          props_().setProperty('hw', JSON.stringify(list)); break;
        }
        case 'missionUndo': missionUndo_(o.id); break;
        case 'menuTrOk': menuTrSet_(o.id, !!o.ok); break;
        case 'storySet': {                       // 📸 시내T 스토리 올리기 (24시간)
          const type = ['text', 'vote', 'emoji'].indexOf(o.type) >= 0 ? o.type : 'text';
          const opts = type === 'vote' ? (o.opts || []).map(function (x) { return String(x).trim().slice(0, 20); }).filter(String).slice(0, 5) : type === 'emoji' ? ['😍', '😂', '😮', '😢', '👍'] : [];
          const id = Number(props_().getProperty('storySeq') || 0) + 1; props_().setProperty('storySeq', String(id));
          props_().setProperty('story', JSON.stringify({ id: id, q: String(o.q || '').slice(0, 120), type: type, opts: opts, pub: !!o.pub, at: Date.now() }));
          break;
        }
        case 'storyDel': props_().deleteProperty('story'); break;
        case 'reloadAll': props_().setProperty('reloadAt', String(Date.now() + 60000)); break;
        case 'reloadCancel': props_().deleteProperty('reloadAt'); break;
        case 'epoch': {                          // 🔒 모두 다시 입력: 다른 설정은 건드리지 않아요
          map.config = map.config || {}; map.config.accessEpoch = Number(o.v) || Date.now();
          cacheDrop_(['v:pub']); dirty.config = true; break;
        }
        case 'clean': {
          const d = day(o.ds);
          if (o.v) d.cleanDone[o.name] = true; else delete d.cleanDone[o.name];
          break;
        }
        case 'setPins': {
          Object.keys(o.pins || {}).forEach(function (name) {
            const pin = String(o.pins[name] || '');
            if (pin) props_().setProperty('pin:' + name, hash_('S:' + name + ':' + pin));
            else props_().deleteProperty('pin:' + name);
            props_().deleteProperty('fail:' + name);
          });
          break;
        }
        case 'setKey': {
          if (o.newKey) props_().setProperty('teacherKey', hash_('T:' + o.newKey));
          result.keySet = true;
          break;
        }
        case 'chatCfg': props_().setProperty('chatCfg', JSON.stringify(Object.assign(chatCfg_(), o.cfg || {}))); break;
        case 'chatDel': markRow_(CHAT_SHEET, CHAT_HEADER, o.id, 6, '삭제'); chatDelPush_(o.id); break;
        case 'chatSend': appendChat_(String(o.from || '선생님'), String(o.to || ''), String(o.text || '').slice(0, 200)); break;
        case 'askReply': {
          const r = findRow_(ASK_SHEET, ASK_HEADER, o.id);
          if (r) {
            r.sh.getRange(r.row, 7, 1, 2).setValues([[String(o.text || ''), "'" + nowStr_()]]);
            // 📨 로그인 전 연락에 친구 이름을 적었으면 → 답을 그 친구에게 귓속말로도 보내요
            try {
              const row = r.sh.getRange(r.row, 1, 1, 5).getValues()[0], m = String(row[4]).match(/📮 답장: (.+)$/);
              const names = ((map.pub || {}).students || []).map(function (x) { return x.name; });
              if (String(row[3]) === '연락' && m && names.indexOf(m[1].trim()) >= 0 && String(o.text || '').trim()) {
                const tn = names.filter(function (n) { return /(쌤|샘|선생님)$/.test(n); })[0] || '선생님';
                appendChat_(tn, m[1].trim(), '📨 ' + String(row[2]).replace(' (로그인 전)', '') + '에게 전해 줘: ' + String(o.text).trim().slice(0, 150));
              }
            } catch (e) {}
          }
          break;
        }
        case 'askDel': markRow_(ASK_SHEET, ASK_HEADER, o.id, 9, '삭제'); break;
        case 'strikeSet': {                      // 🚫 비속어 제한 풀기 · 횟수 초기화 (선생님)
          const all = strikes_(), s = all[o.name];
          if (s) { if (o.reset) delete all[o.name]; else { s.until = 0; s.perm = false; s.pub = false; } props_().setProperty('strikes', JSON.stringify(all)); }
          break;
        }
        case 'newsSet': stuCfgSet_({ news: Object.assign({}, stuCfg_().news, { on: !!o.on }) }); break;   // 🏘️ 마을 소식 줄 켜기 · 끄기
        case 'stuCfgSet': stuCfgSet_(o.data); break;                // ⚙️ 학생 화면 설정
        case 'askDone': markRow_(ASK_SHEET, ASK_HEADER, o.id, 9, '확인'); break;
        case 'megaDel': props_().setProperty('mega', JSON.stringify(megaList_().filter(function (m) { return m.ts !== Number(o.ts); }))); break;
        case 'hanaReset': props_().setProperty('hanaLook', '{}'); break;
        case 'songDone': props_().setProperty('songs', JSON.stringify(todayList_('songs').map(function (x) { if (x.id === Number(o.id)) x.done = true; return x; }))); break;
        case 'bannerDel': props_().setProperty('banners', JSON.stringify(todayList_('banners').filter(function (x) { return x.ts !== Number(o.ts); }))); break;
        case 'butlerDel': props_().deleteProperty('butler'); break;
        case 'moveTo': if (/^https:\/\/script\.google\.com\/.+\/exec$|^http:\/\/localhost/.test(String(o.url || ''))) props_().setProperty('movedTo', String(o.url)); break;
        case 'tickerClear': props_().setProperty('tickerClear', String(Date.now())); props_().setProperty('mega', '[]'); break;
        case 'chatReset': archiveSheet_(CHAT_SHEET, CHAT_HEADER); cacheDrop_(['v:chat']); break;
        case 'askReset': archiveSheet_(ASK_SHEET, ASK_HEADER); break;
        case 'lockdown': props_().setProperty('lockdown', o.on ? '1' : '0'); if (o.on) props_().setProperty('free', '{}'); break;
        case 'remoteAck': {                    // 출석부가 원격 출석을 기록했어요
          const ids = (o.ids || []).map(String);
          props_().setProperty('remote', JSON.stringify(remoteList_().map(function (x) { if (ids.indexOf(x.n + ':' + x.ts) >= 0) x.done = true; return x; })));
          break;
        }
        case 'expAck': {
          const ids = (o.ids || []).map(String), L = xqLock_();
          try { const q = expqRead_(); expqWrite_(q.filter(function (x) { return ids.indexOf(String(x.id)) < 0; })); } finally { if (L) L.releaseLock(); }
          break;
        }
        case 'rcodeSet': { const c0 = rcodeCfg_(), c = o.cfg || {}; props_().setProperty('rcode', JSON.stringify({ on: c.on !== false, start: /^\d{1,2}:\d{2}$/.test(c.start) ? c.start : c0.start, end: /^\d{1,2}:\d{2}$/.test(c.end) ? c.end : c0.end, step: Math.max(1, Math.min(30, Number(c.step) || 5)), secret: c0.secret })); break; }   // 🔢 원격 출석 코드 설정
        case 'remoteAdd': {                    // 선생님이 대신 원격 출석 (교실 출석부가 등급을 계산해요)
          const ds = todayStr_(), list = remoteList_(), recs = ((map['day:' + ds] || {}).records) || {};
          if (!recs[o.name] && !list.some(function (x) { return x.n === o.name && !x.done; })) { list.push({ n: String(o.name), ts: Date.now(), ds: ds }); props_().setProperty('remote', JSON.stringify(list)); }
          break;
        }
        case 'titleDel': { map.inv = map.inv || {}; if (map.inv[o.name]) { map.inv[o.name].title = ''; dirty.inv = true; } cacheDrop_(['v:inv']); break; }
        case 'ecoSet': {          // 🧸 학생 앱 관리에서 미션 · 상점 · 게임 · 회의 설정 고치기
          const ne = o.economy; if (!ne || typeof ne !== 'object' || !Array.isArray(ne.missions) || !Array.isArray(ne.shop)) break;
          map.config = map.config || {}; const oe = map.config.economy || {};
          ne.rev = Math.max(Number(oe.rev) || 0, Number(ne.rev) || 0) + 1; ne.locked = {}; map.config.economy = ne;
          cacheDrop_(['v:pub']); dirty.config = true; result.ecoRev = ne.rev; break;
        }
        case 'missionGive': {     // 🎯 선생님이 미션 성공 주기 (코인 + EXP · 같은 기간 한 번)
          const m = (economy_(map).missions || []).filter(function (x) { return x.id === o.mid; })[0];
          if (m) (o.names || []).forEach(function (n) { missionPay_(String(n), m, '', '선생님', 'm:' + m.id + ':' + n + ':' + periodKey_(m.limit)); });
          break;
        }
        case 'featSet': {   // 🎛️ 기능 스위치 — 내가 불러온 뒤 다른 기기가 먼저 바꿨거나(rev 다름) 예전 화면이 보낸 거면 안 받아요
          const cur = Number(props_().getProperty('featRev') || 0);
          if (o.rev === undefined || Number(o.rev) !== cur) { result.stale = 'feat'; break; }
          props_().setProperty('feat', JSON.stringify(o.features || {})); props_().setProperty('featRev', String(cur + 1)); result.featRev = cur + 1; bump_(); break; }
        case 'fundSet': {   // 💰 적립금 이벤트 설정
          const f = o.fund || {}, won = {};
          Object.keys(f.won || {}).forEach(function (k) { const v = Math.max(0, Math.round(Number(f.won[k]) || 0)); if (v) won[String(k).slice(0, 40)] = v; });
          const ds = function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : ''; };
          try { CacheService.getScriptCache().remove('fundB'); } catch (e) {}
          const ov0 = fundCfg_().capOv || {};
          props_().setProperty('fund', JSON.stringify({ capOv: ov0, on: !!f.on, start: ds(f.start), end: ds(f.end), cap: Math.max(0, Math.round(Number(f.cap) || 0)), goal: Math.max(0, Math.round(Number(f.goal) || 0)), won: won }));
          break; }
        case 'limitSet': {   // ⏱ 횟수 제한 — 기능 스위치와 같은 보호
          const cur = Number(props_().getProperty('limRev') || 0);
          if (o.rev === undefined || Number(o.rev) !== cur) { result.stale = 'limit'; break; }
          props_().setProperty('limits', JSON.stringify(o.limits || {})); props_().setProperty('limRev', String(cur + 1)); result.limRev = cur + 1; break; }
        case 'expGive': (o.names || []).forEach(function (n) { if (o.exp) expQueue_(String(n), Number(o.exp) || 0, String(o.why || '선생님 지급')); }); break;   // ✨ EXP 주기 (출석부가 받아서 더해요)
        case 'coinAdd': addCoin_(String(o.name), Number(o.amt) || 0, String(o.why || ''), String(o.kind || '선생님'), String(o.key || '')); break;
        case 'reqDone': settleReq_(Number(o.id), !!o.ok, map); break;
        case 'housePlace': {            // 선생님이 집 · 소품을 정리해 줄 때
          map.inv = map.inv || {}; map.inv[o.name] = o.inv || {}; dirty.inv = true; cacheDrop_(['v:inv']); break;
        }
        case 'import': {
          if (looksDefault_(o.state && o.state.config) && !looksDefault_(map.config)) { guarded = true; break; }
          const keepLooks = map.config && map.config.looks, keepInv = map.inv;
          Object.keys(map).forEach(function (k) { delete map[k]; });
          if (keepInv) map.inv = keepInv;      // 냥코인으로 산 집·소품은 남겨요
          cacheDrop_(['v:pub', 'v:inv']);
          if (o.state.config) map.config = o.state.config;
          if (map.config && !map.config.looks && keepLooks) map.config.looks = keepLooks;
          Object.keys(o.state.days || {}).forEach(function (ds) { map['day:' + ds] = o.state.days[ds]; });
          if (o.notices) writeNotices_(o.notices);
          if (o.closing) writeList_(CLOSING_SHEET, CLOSING_HEADER, o.closing);
          replaced = true;
          break;
        }
      }
    });

    if (replaced) {
      const sh = db.sh, now = new Date();
      const n = sh.getLastRow();
      if (n >= 2) sh.getRange(2, 1, n - 1, 3).clearContent();
      const keys = Object.keys(map).sort();
      if (keys.length) sh.getRange(2, 1, keys.length, 3).setValues(keys.map(function (k) { return [k, JSON.stringify(map[k]), now]; }));
      drDrop_();
    } else {
      writeRows_(db, Object.keys(dirty));
    }
    result.ok = true; result.v = bump_(); if (guarded) result.guarded = true;
    return result;
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- 학생: 로그인 · 꾸미기 · 알림 확인 ---------------- */
function checkStudent_(name, pin) {
  const p = props_();
  const stored = p.getProperty('pin:' + name);
  if (!stored) return { ok: false, error: 'nopin' };
  const failRaw = p.getProperty('fail:' + name);
  const fail = failRaw ? JSON.parse(failRaw) : { n: 0, until: 0 };
  const tch = isTeacherName_(name);
  if (fail.until && Date.now() < fail.until) return { ok: false, error: 'locked', until: fail.until };   // 👑 선생님 계정도 잠겨요 (선생님 권한이라 마구 맞혀 보지 못하게)
  if (hash_('S:' + name + ':' + String(pin || '')) !== stored) {
    fail.n = (fail.n || 0) + 1;
    if (fail.n >= (tch ? MAX_FAIL * 2 : MAX_FAIL)) { fail.until = Date.now() + LOCK_MINUTES * 60000; fail.n = 0; }   // 선생님은 10번 틀리면 10분
    p.setProperty('fail:' + name, JSON.stringify(fail));
    return { ok: false, error: 'wrong', left: fail.until ? 0 : (tch ? MAX_FAIL * 2 : MAX_FAIL) - fail.n, until: fail.until || 0 };
  }
  if (failRaw) p.deleteProperty('fail:' + name);
  return { ok: true };
}

function cleanLook_(look, lv, old, name, owned) {
  const out = {};
  LOOK_SLOTS.forEach(function (slot) {
    const v = look && look[slot];
    if (v === '' || v === undefined || v === null) { if (slot !== 'eye' && slot !== 'mouth') out[slot] = ''; return; }
    const parts = String(v).split(':'), rule = ITEM_RULES[parts[0]], ci = Number(parts[1]);
    if (!rule || rule.slot !== slot || !(ci >= 0 && ci < rule.n) || Math.floor(ci) !== ci) return;
    if (rule.lv > lv && !(old && old._free) && !isTeacherName_(name || '')) return;   // 👑 선생님은 모든 아이템
    if (rule.teacher && !isTeacherName_(name || '')) return;
    if (rule.buy && !isTeacherName_(name || '') && (owned || []).indexOf(parts[0]) < 0 && (owned || []).indexOf(parts[0] + ':' + ci) < 0) return;   // 🛒 안 산 꾸미기 (색깔마다 따로 사요)
    out[slot] = parts[0] + ':' + ci;
  });
  if ((old && old._free) || isTeacherName_(name || '')) out._free = true;           // '모든 아이템 열기'는 선생님만 바꿀 수 있어요
  return out;
}

/* 🟢 지금 접속 중: 학생이 서버와 주고받을 때마다 '언제 · 어디서'를 잠깐 기억해요 (캐시 · 30분) */
function touchPres_(name, where) {
  try {
    const c = cache_(), m = JSON.parse(c.get('pres') || '{}'), now = Date.now();
    m[name] = { t: now, w: String(where || '').slice(0, 12) };
    Object.keys(m).forEach(function (k) { if (now - m[k].t > 1800000) delete m[k]; });
    c.put('pres', JSON.stringify(m), 21600);
  } catch (e) {}
}
function touchAnon_(cid) {
  try {
    const c = cache_(), m = JSON.parse(c.get('presAnon') || '{}'), now = Date.now();
    m[String(cid).slice(0, 16)] = now;
    Object.keys(m).forEach(function (k) { if (now - m[k] > 600000) delete m[k]; });
    c.put('presAnon', JSON.stringify(m), 21600);
  } catch (e) {}
}
function presence_() {
  const c = cache_(), now = Date.now();
  let list = {}, anon = {}; try { list = JSON.parse(c.get('pres') || '{}'); anon = JSON.parse(c.get('presAnon') || '{}'); } catch (e) {}
  return { ok: true, now: now, list: list, seen: seenAll_(), anon: Object.keys(anon).filter(function (k) { return now - anon[k] < 120000; }).length };
}
/* 🛟 마지막 접속 · 마지막 활동 (오래 남겨요 · 너무 자주 쓰지 않게 5분마다만) */
const ACT_LABEL_ = { chatSend: '💬 대화 보냄', chatUnsend: '💬 대화 지움', ideaSend: '🎪 광장 글', ideaLike: '🎪 광장 공감', ideaDel: '🎪 광장 글 지움', ideaReport: '🚨 광장 신고', msgReport: '🚨 대화 신고', wReport: '🚨 귓속말 신고',
  buy: '🛒 상점 구매', look: '🎨 꾸미기', pick: '🎯 미션 고르기', done: '🎯 미션 완료', mailSend: '💌 편지', diaryWrite: '📓 일기', padSet: '📔 수첩 저장', move: '🏘️ 마을', emote: '🏘️ 마을', act: '🏘️ 마을',
  cmHi: '👋 인사', menuTr: '🍱 급식 영어', storyAns: '📖 스토리', pinChange: '🔑 비밀번호 바꿈', furnBuy: '🛋 가구', houseSave: '🏠 집 꾸미기' };
function touchSeen_(name, op) {
  try {
    const c = cache_(), now = Date.now(), act = ACT_LABEL_[op] || '';
    let m = null; try { m = JSON.parse(c.get('seenAll') || 'null'); } catch (e) {}
    if (!m) { try { m = JSON.parse(props_().getProperty('seen') || '{}'); } catch (e) { m = {}; } }
    const o = m[name] || {}, flushAt = Number(c.get('seenFlush') || 0);
    o.t = now; if (act) { o.a = act; o.at = now; }
    m[name] = o; c.put('seenAll', JSON.stringify(m), 21600);
    if (act || now - flushAt > 300000) { props_().setProperty('seen', JSON.stringify(m)); c.put('seenFlush', String(now), 21600); }
  } catch (e) {}
}
function seenAll_() {
  let m = null; try { m = JSON.parse(cache_().get('seenAll') || 'null'); } catch (e) {}
  if (!m) { try { m = JSON.parse(props_().getProperty('seen') || '{}'); } catch (e) { m = {}; } }
  return m;
}
function handleStudent_(body) {
  const r = handleStudentCore_(body);
  if (r && r.ok !== false && body.name) { touchPres_(String(body.name), body.where || body.op); touchSeen_(String(body.name), String(body.op || '')); }
  if (body.__strike && r && typeof r === 'object') r.strike = body.__strike;
  return r;
}
/* 🎛️ 기능 스위치 (출석부 👑 관리자 모드): 꺼진 기능은 학생 요청을 막아요 · 선생님은 그대로 */
function feat_() { try { return JSON.parse(props_().getProperty('feat') || '{}') || {}; } catch (e) { return {}; } }
function featOff_(k, f) { f = f || feat_(); return !!f.pause || f[k] === false; }
const FEAT_OPS_ = { buy: ['coin', 'shop'], buyFurn: ['coin', 'shop'], equipHouse: ['coin', 'shop'], game: ['coin', 'game'], missionPick: ['coin', 'missions'], missionReq: ['coin', 'missions'], missionCancel: ['coin', 'missions'], gather: ['village'], gqueue: ['village'], sell: ['village'], sellFurn: ['village', 'shop'], bank: ['coin'], wish: ['village'], find: ['village'],
  move: ['village'], emote: ['village'], act: ['village'], vnews: ['village'], roomSave: ['village'], relocate: ['village'], hallMute: ['village'], cmHi: ['village'],
  hana: ['village', 'hana'], hanaDress: ['village', 'hana'], chatSend: ['chat'], ideaSend: ['plaza'], ideaLike: ['plaza'], ideaReport: ['plaza'],
  padGet: ['pad'], padSet: ['pad'], padReset: ['pad'], storyAns: ['story'], menuTr: ['menuTr'], wordStart: ['eng'], wordSubmit: ['eng'] };
function featGate_(name, op) {
  if (isTeacherName_(name)) return '';
  const f = feat_(); let keys = FEAT_OPS_[op] || [];
  if (/^cafe/.test(op)) keys = ['village', 'cafe']; else if (/^mail/.test(op)) keys = ['mail']; else if (/^diary/.test(op)) keys = ['village', 'diary'];
  for (let i = 0; i < keys.length; i++) if (featOff_(keys[i], f)) return keys[i];
  return '';
}
/* 🔧 v64 패치 한 번: 부지 규칙이 바뀌어서 학생 부지를 모두 길냥이집으로 (낸 부지 값은 돌려줘요) · 집 값 조금 올리기 */
const HOUSE_PRICE_V64_ = { h_tent: 80, h_cabin: 200, h_cottage: 400, h_castle: 800 };
/* 🧹 지난 기록 청소 (하루 한 번 · 첫 학생 요청 때): 날짜가 붙은 하루짜리 기록만 지워요
 *   가방 · 도감 · 은행 · 집 · 코인 · 비밀번호처럼 날짜가 없는 건 절대 안 지워요
 *   14일 지난 하루 기록(판매·채집 횟수 · 소원 · 마을 EXP 등) · 60일 지난 영어 · 압수 기록 */
function propsGc_() {
  const P = PropertiesService.getScriptProperties(), today = todayStr_();
  if (P.getProperty('propsGcDay') === today) return;
  try {
    const ago = function (d) { return Utilities.formatDate(new Date(Date.now() - d * 86400000), 'Asia/Seoul', 'yyyy-MM-dd'); };
    const cut14 = ago(14), cut60 = ago(60), cut21 = ago(21).replace(/-/g, ''), spCut = Math.floor(Date.now() / 900000) - 200;
    const keys = Object.keys(P.getProperties()), del = [];
    keys.forEach(function (k) {
      let m;
      if ((m = /^found:sp(\d+)$/.exec(k))) { if (Number(m[1]) < spCut) del.push(k); return; }
      if ((m = /^found:ch(\d{8})$/.exec(k))) { if (m[1] < cut21) del.push(k); return; }
      m = /(\d{4}-\d{2}-\d{2})/.exec(k); if (!m) return;
      const keep60 = /^(eng|engr|banlog|wtr|wtp):/.test(k);
      if (m[1] < (keep60 ? cut60 : cut14)) del.push(k);
    });
    const batch = del.slice(0, 400);
    batch.forEach(function (k) { P.deleteProperty(k); });
    try { CacheService.getScriptCache().removeAll(batch.map(function (k) { return 'P:' + k; })); } catch (e) {}
    if (del.length <= 400){ P.setProperty('propsGcDay', today); try { coinArchive_(); } catch (e) {} }   // 남았으면 다음 요청 때 이어서 · 📦 냥코인 정리도 하루 한 번
    P.setProperty('propsGcLog', JSON.stringify({ at: new Date().toISOString(), keys: keys.length, del: batch.length, left: del.length - batch.length }));
  } catch (e) {}
}
/* 🔧 v66 한 번만: ① '최  희' · '최 희' → '최희' 통일 ② 시험용 계정 '이하나' 지우기 ③ 마을 EXP 한도 원래대로(10) ④ 크리스마스 가구 */
const RENAME_V66_ = { '최  희': '최희', '최 희': '최희' }, DROP_V66_ = ['이하나'];
const XMAS_FURN_V66_ = [{ id: 'p_santa', name: '산타 인형', icon: '🎅', price: 80 }, { id: 'p_bell', name: '크리스마스 종', icon: '🔔', price: 40 }, { id: 'p_sock', name: '선물 양말', icon: '🧦', price: 40 },
  { id: 'p_gift', name: '선물 더미', icon: '🎁', price: 60 }, { id: 'p_snowlamp', name: '눈꽃 조명', icon: '❄️', price: 70 }, { id: 'p_deer', name: '루돌프', icon: '🦌', price: 120, big: true }, { id: 'p_cookie', name: '진저브레드 쿠키', icon: '🍪', price: 30 }];
function nameFix_(v) {   // JSON 안의 이름(값 · 키 · '+이름')을 바꾸고, 지울 이름은 빼요. 같은 날 두 이름이 다 있으면 EXP 높은 기록을 남겨요
  const nn = function (x) { if (typeof x !== 'string') return x; if (RENAME_V66_[x]) return RENAME_V66_[x]; const m = /^([+-])(.*)$/.exec(x); if (m && RENAME_V66_[m[2]]) return m[1] + RENAME_V66_[m[2]]; return x; };
  const dead = function (x) { return typeof x === 'string' && (DROP_V66_.indexOf(x) >= 0 || DROP_V66_.indexOf(x.replace(/^[+-]/, '')) >= 0); };
  if (Array.isArray(v)) return v.filter(function (x) { if (dead(x)) return false; if (x && typeof x === 'object' && !Array.isArray(x)) { if (dead(x.who) || dead(x.name) || dead(x.n) || dead(x.from) || dead(x.to)) return false; } return true; }).map(nameFix_);
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach(function (k) {
      if (dead(k)) return;
      const k2 = nn(k), val = nameFix_(v[k]);
      if (k2 in o && o[k2] && val && typeof val === 'object' && 'exp' in val) { if ((Number(val.exp) || 0) > (Number(o[k2].exp) || 0)) o[k2] = val; }
      else if (!(k2 in o) || k2 === k) o[k2] = val;
    });
    return o;
  }
  return nn(v);
}
function migrateV66_() {
  if (props_().getProperty('mig:v66') === '1') return;
  let lock; try { lock = LockService.getScriptLock(); lock.waitLock(20000); } catch (e) { return; }
  try {
    if (props_().getProperty('mig:v66') === '1') return;
    const db = readRows_(), keys = [];
    Object.keys(db.map).forEach(function (k) { const a = JSON.stringify(db.map[k]), v = nameFix_(db.map[k]); if (JSON.stringify(v) !== a) { db.map[k] = v; keys.push(k); } });
    const eco = (db.map.config || {}).economy;
    if (eco) { eco.furn = eco.furn || []; XMAS_FURN_V66_.forEach(function (f) { if (!eco.furn.some(function (x) { return x.id === f.id; })) eco.furn.push(f); }); eco.rev = (Number(eco.rev) || 0) + 1; if (keys.indexOf('config') < 0) keys.push('config'); }
    if (keys.length) writeRows_(db, keys);
    // 📄 시트: 이름 칸 바꾸기 (지울 계정은 줄은 그대로 · 기록이 없어요)
    [COIN_SHEET, REQ_SHEET, CHAT_SHEET, MAIL_SHEET, DIARY_SHEET, MENU_SHEET, STORY_SHEET, IDEA_SHEET, ASK_SHEET].forEach(function (nm) {
      const sh = SpreadsheetApp.getActive().getSheetByName(nm); if (!sh || sh.getLastRow() < 2) return;
      const rg = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()), vals = rg.getValues(); let ch = false;
      vals.forEach(function (r) { r.forEach(function (c, i) { if (typeof c === 'string' && RENAME_V66_[c]) { r[i] = RENAME_V66_[c]; ch = true; } }); });
      if (ch) rg.setValues(vals);
    });
    // 🔑 저장소: 이름 붙은 키 옮기기 (비밀번호는 이름이 섞여 있어서 새로 정해야 해요) · 지울 계정 키 삭제 · 값 안의 이름도 바꾸기
    const P = PropertiesService.getScriptProperties(), all = P.getProperties();
    Object.keys(all).forEach(function (k) {
      const parts = k.split(':'), hitDrop = parts.some(function (x) { return DROP_V66_.indexOf(x) >= 0; }), hitRen = parts.some(function (x) { return RENAME_V66_[x]; });
      if (hitDrop || (hitRen && /^(pin|fail):/.test(k))) { props_().deleteProperty(k); return; }
      let v = all[k]; try { const j = JSON.parse(v); if (j && typeof j === 'object') { const j2 = nameFix_(j); if (JSON.stringify(j2) !== JSON.stringify(j)) v = JSON.stringify(j2); } } catch (e) {}
      if (hitRen) { const k2 = parts.map(function (x) { return RENAME_V66_[x] || x; }).join(':'); if (!(k2 in all)) props_().setProperty(k2, v); props_().deleteProperty(k); }
      else if (v !== all[k]) props_().setProperty(k, v);
    });
    // ⏱ 마을 EXP 한도: 0(무제한)으로 저장돼 있으면 기본값 10으로
    try { const L = JSON.parse(props_().getProperty('limits') || '{}') || {}; if (Number(L.vexp) === 0) { delete L.vexp; props_().setProperty('limits', JSON.stringify(L)); } } catch (e) {}
    try { CacheService.getScriptCache().removeAll(['v:pub', 'v:inv', 'v:pos']); } catch (e) {}
    // 🔧 11/27 두 번 압수된 것 돌려주기 · 장은호 · 한수정 채집 EXP 한도 소급 (Lv.5 0 EXP = 620부터)
    const rows0 = readCoins_();
    addCoin_('장은호', 148, '🔧 두 번 압수된 코인 돌려받기 (11/27)', '환불', 'fix66:coin:장은호', rows0);
    expQueue_('김라희', 18, '🔧 두 번 압수된 EXP 돌려받기 (11/27)');
    expQueue_('조영준', 36, '🔧 두 번 압수된 EXP 돌려받기 (11/27)');
    expQueue_('장은호', -27, '🔧 채집 EXP 하루 한도 소급 적용 (Lv.5 0부터)');
    expQueue_('한수정', -13, '🔧 채집 EXP 하루 한도 소급 적용 (Lv.5 0부터)');
    props_().setProperty('mig:v66', '1'); bump_();
  } catch (e) { console.log('mig66 ' + e); } finally { lock.releaseLock(); }
}
/* 🔧 v66b 한 번만: 미션 EXP 1.5배 (냥글리시 단어 시험 보상 EXP도) */
function migrateV66b_() {
  if (props_().getProperty('mig:v66b') === '1') return;
  let lock; try { lock = LockService.getScriptLock(); lock.waitLock(15000); } catch (e) { return; }
  try {
    if (props_().getProperty('mig:v66b') === '1') return;
    const db = readRows_(), eco = (db.map.config || {}).economy;
    if (eco) {
      (eco.missions || []).forEach(function (m) { if (Number(m.exp) > 0) m.exp = Math.round(Number(m.exp) * 1.5); });
      if (eco.engReward && Number(eco.engReward.exp) > 0) eco.engReward.exp = Math.round(Number(eco.engReward.exp) * 1.5);
      eco.rev = (Number(eco.rev) || 0) + 1; writeRows_(db, ['config']); cacheDrop_(['v:pub']);
    }
    props_().setProperty('mig:v66b', '1'); bump_();
  } catch (e) { console.log('mig66b ' + e); } finally { lock.releaseLock(); }
}
/* 🔧 v66c 한 번만: 👕 고양이 옷 12종을 냥냥 상점(고양이 꾸미기)에 넣어요 */
const CLOTHES_V66C_ = [['hoodie', '🧥', '후드티', 120, ['보라', '분홍', '회색']], ['uniform', '👔', '교복', 150, ['남색', '회색', '초록']], ['santasuit', '🎅', '산타옷', 150, ['빨강', '초록']],
  ['hanbok', '👘', '한복', 200, ['노랑·분홍', '연두·빨강', '하늘·보라']], ['overalls', '👖', '멜빵바지', 100, ['청·노랑', '분홍·하양']], ['cape', '🧙', '마법사 망토', 250, ['밤하늘', '빨강']],
  ['stripe', '👕', '줄무늬 티', 80, ['파랑', '빨강', '초록']], ['raincoat', '☔', '우비', 100, ['노랑', '분홍']], ['pajama', '🛌', '잠옷', 100, ['하늘', '분홍']],
  ['tracksuit', '🏃', '체육복', 120, ['초록', '남색']], ['tuxedo', '🤵', '턱시도', 200, ['빨간 나비', '파란 나비']], ['xsweater', '🧶', '크리스마스 스웨터', 150, ['빨강', '초록']]];
function migrateV66c_() {
  if (props_().getProperty('mig:v66c') === '1') return;
  let lock; try { lock = LockService.getScriptLock(); lock.waitLock(15000); } catch (e) { return; }
  try {
    if (props_().getProperty('mig:v66c') === '1') return;
    const db = readRows_(), eco = (db.map.config || {}).economy;
    if (eco) {
      eco.shop = eco.shop || [];
      CLOTHES_V66C_.forEach(function (o) { o[4].forEach(function (cn, ci) { const id = 'k_' + o[0] + '_' + ci; if (!eco.shop.some(function (x) { return x.id === id; })) eco.shop.push({ id: id, cat: 'catitem', item: o[0] + ':' + ci, name: o[1] + ' ' + cn + ' ' + o[2], price: o[3] }); }); });
      eco.rev = (Number(eco.rev) || 0) + 1; writeRows_(db, ['config']); cacheDrop_(['v:pub']);
    }
    props_().setProperty('mig:v66c', '1'); bump_();
  } catch (e) { console.log('mig66c ' + e); } finally { lock.releaseLock(); }
}
function migrateV64_() {
  if (props_().getProperty('mig:v64') === '1') return;
  let lock; try { lock = LockService.getScriptLock(); lock.waitLock(15000); } catch (e) { return; }
  try {
    if (props_().getProperty('mig:v64') === '1') return;
    const db = readRows_(), map = db.map, inv = map.inv || {}, rows = readCoins_(), ds = todayStr_();
    Object.keys(inv).forEach(function (n) {
      const pl = inv[n] && inv[n].plot; if (!pl || isTeacherName_(n)) return;
      let paid = 0; rows.forEach(function (r) { if (r.name === n && r.kind === '구매' && String(r.why).indexOf('부지 구입: ' + pl.id) === 0 && r.amt < 0) paid = -r.amt; });
      inv[n].plot = null; inv[n].evicted = { id: pl.id, ds: ds, patch: 1, refund: paid };
      if (paid) addCoin_(n, paid, '🔧 부지 값 돌려받기 (패치)', '환불', 'mig64:' + n, rows);
    });
    const eco = (map.config || {}).economy;
    if (eco && Array.isArray(eco.shop)) { eco.shop.forEach(function (it) { if (HOUSE_PRICE_V64_[it.id]) it.price = HOUSE_PRICE_V64_[it.id]; }); eco.rev = (Number(eco.rev) || 0) + 1; }
    writeRows_(db, ['inv', 'config']); cacheDrop_(['v:inv', 'v:pub']);
    props_().setProperty('mig:v64', '1');
  } catch (e) {} finally { lock.releaseLock(); }
}
/* 💰 학급비 적립금 이벤트: 정해진 미션을 성공하면 1인 최대 cap원까지 학급비로 모여요 (실제 돈은 선생님이 학급비로)
   따로 장부를 쓰지 않고, 냥코인 기록의 미션 성공(m:…)에서 날짜·미션별 금액으로 계산해요 → 미션 취소(↩)하면 저절로 빠져요 */
const FUND_DEF_ = { on: false, start: '', end: '', cap: 2000, goal: 50000, won: {} };
function fundCfg_() { let c = {}; try { c = JSON.parse(props_().getProperty('fund') || '{}') || {}; } catch (e) {} c = Object.assign({}, FUND_DEF_, c); c.won = c.won || {}; return c; }
function fundCalc_(rows, c) {
  const per = {}, raw = {}; let total = 0;
  if (!c.start || !c.end) return { per: per, raw: raw, total: 0 };
  const undone = {}; rows.forEach(function (r) { if (/^undo:/.test(r.key)) undone[r.key.slice(5)] = 1; });
  rows.forEach(function (r) {
    if (!/^m:/.test(r.key) || r.amt <= 0 || undone[String(r.id)] || isTeacherName_(r.name)) return;
    const d = String(r.t).slice(0, 10); if (d < c.start || d > c.end) return;
    const w = Number(c.won[r.key.split(':')[1]]) || 0; if (w <= 0) return;
    raw[r.name] = (raw[r.name] || 0) + w; per[r.name] = Math.min(Number(c.cap) || 0, raw[r.name]);
  });
  Object.keys(per).forEach(function (k) { total += per[k]; });
  return { per: per, raw: raw, total: total };
}
/* 📺 출석부용 요약 (90초 캐시: 출석부가 자주 물어봐도 냥코인 시트는 가끔만 읽어요) */
function fundBoard_() {
  const C = CacheService.getScriptCache(); let x = null;
  try { const h = C.get('fundB'); if (h) return JSON.parse(h).f; } catch (e) {}
  try {
    const c = fundCfg_();
    if (c.on && c.start && c.end) { const f = fundCalc_(readCoins_(), c), t = todayStr_(); x = { total: f.total, goal: Number(c.goal) || 0, cap: Number(c.cap) || 0, start: c.start, end: c.end, n: Object.keys(f.per).length, live: t >= c.start && t <= c.end, ended: t > c.end }; }
  } catch (e) { return null; }
  try { C.put('fundB', JSON.stringify({ f: x }), 90); } catch (e) {}
  return x;
}
function fundPub_(rows, name) {
  const c = fundCfg_(); if (!c.on) return null;
  const f = fundCalc_(rows, c), t = todayStr_();
  return { start: c.start, end: c.end, cap: Number(c.cap) || 0, goal: Number(c.goal) || 0, won: c.won, total: f.total, mine: f.per[name] || 0, live: t >= c.start && t <= c.end, ended: t > c.end };
}
/* 🔧 v72 한 번만: 💰 12/9~12/15 학급비 적립금 이벤트 설정 + 🏅 상장 제작 미션 없애기 */
function migrateV72_() {
  if (props_().getProperty('mig:v72') === '1') return;
  let lock; try { lock = LockService.getScriptLock(); lock.waitLock(15000); } catch (e) { return; }
  try {
    if (props_().getProperty('mig:v72') === '1') return;
    if (!props_().getProperty('fund')) props_().setProperty('fund', JSON.stringify({ on: true, start: '2026-12-09', end: '2026-12-15', cap: 2000, goal: 50000,
      won: { d_attitude: 500, d_praise: 500, d_board: 500, d_word: 500, d_read: 1000, d_story: 200, w_photo: 1000, w_menu: 700, w_daily: 500, w_study: 2000 } }));
    const db = readRows_(), eco = (db.map.config || {}).economy;
    if (eco && (eco.missions || []).some(function (m) { return m.id === 's_award'; })) {
      eco.missions = eco.missions.filter(function (m) { return m.id !== 's_award'; });
      eco.rev = (Number(eco.rev) || 0) + 1; writeRows_(db, ['config']); cacheDrop_(['v:pub']);
    }
    props_().setProperty('mig:v72', '1'); bump_();
  } catch (e) { console.log('mig72 ' + e); } finally { lock.releaseLock(); }
}
/* 🔧 v73 한 번만: 💰 이벤트 기간 동안 ✍️ 학습태도 서명 · 💌 칭찬편지 인원 제한 풀기, 📱 앱 켜 놓기는 1명 */
function migrateV73_() {
  if (props_().getProperty('mig:v73') === '1') return;
  try { const c = fundCfg_(); c.capOv = { d_attitude: 0, d_praise: 0, d_board: 1 }; props_().setProperty('fund', JSON.stringify(c)); props_().setProperty('mig:v73', '1'); bump_(); } catch (e) {}
}
function handleStudentCore_(body) {
  if (props_().getProperty('migAll') !== '73') {   // 🔧 한 번만 하는 정리들 (다 끝나면 이 한 줄만 확인해요)
    migrateV64_(); migrateV66_(); migrateV66b_(); migrateV66c_(); migrateV72_(); migrateV73_();
    if (['mig:v64', 'mig:v66', 'mig:v66b', 'mig:v66c', 'mig:v72', 'mig:v73'].every(function (k) { return props_().getProperty(k) === '1'; })) props_().setProperty('migAll', '73');
  }
  propsGc_();
  const name = String(body.name || '');
  const chk = checkStudent_(name, body.pin);
  if (!chk.ok) return chk;
  if (!isTeacherName_(name) && sleepNow_()) return { ok: false, error: 'sleep', sleep: sleepCfg_() };   // 💤 하나가 자는 시간
  { const off = featGate_(name, String(body.op || ''));
    if (off) { if (['buy', 'equipHouse', 'missionReq', 'missionPick', 'missionCancel', 'game', 'buyFurn', 'roomSave', 'relocate'].indexOf(body.op) >= 0) { const r0 = studentCoins_(name, { op: 'coins' }) || {}; r0.error = 'off'; r0.off = off; return r0; } return { ok: true, error: 'off', off: off }; } }
  { const g = textGuard_(name, body); if (g) return g; }
  // 대화·건의함은 출석부 데이터를 읽지 않아서 가볍게 처리해요
  if (body.op === 'chatPull' || body.op === 'chatUnsend') return studentChat_(name, body, null);
  if (body.op === 'wReport') return whisperReport_(name, body);
  if (body.op === 'msgReport') {                 // 🚨 대화 말풍선 신고 (귓속말이면 앞뒤 대화를 선생님이 볼 수 있게)
    const id = Number(body.id), m = readChat_(id - 1, function (x) { return x.id === id; })[0];
    if (!m || m.from === name) return { ok: true, error: 'bad' };
    if (isWhisper_(m)) return whisperReport_(name, body);
    const lock = lightLock_(15000);
    try {
      const sh = sheet_(ASK_SHEET, ASK_HEADER), aid = Number(props_().getProperty('askSeq') || 0) + 1; props_().setProperty('askSeq', String(aid));
      sh.appendRow([aid, "'" + nowStr_(), name, '신고', '🚨 대화 신고 · ' + m.from + '의 말 (' + String(m.t).slice(11) + '): ' + String(m.text).slice(0, 150), '', '', '', '']); bump_();
    } finally { lock.releaseLock(); }
    return { ok: true };
  }
  if (body.op === 'cmInfo' || body.op === 'cmHi') {   // 🐱 출석부 고양이 메뉴: 일기 읽기 가능? · 👋 냥 인사 (친구마다 하루 한 번)
    const to = String(body.to || ''), map = readRows_().map, kids = kidNames_(map), ds = todayStr_(), hk = 'hi:' + ds + ':' + name + ':' + to;
    if (kids.indexOf(to) < 0 || to === name) return { ok: true, error: 'bad' };
    let hi = !!cache_().get(hk);
    if (body.op === 'cmHi' && !hi) {
      try { cache_().put(hk, '1', 21600); } catch (e) {}
      const lock = lightLock_(15000);
      try { appendChat_('👋 냥 인사', to, '👋 냥냥! ' + name + '의 인사가 도착했어요 💛'); } finally { lock.releaseLock(); }
      villageExp_(name);
      return { ok: true, sent: true, hi: true };
    }
    return { ok: true, hi: hi, diary: isTeacherName_(name) || diaryReaders_(to).indexOf(name) >= 0 };
  }
  if (/^mail/.test(String(body.op || ''))) return studentMail_(name, body);
  if (/^diary/.test(String(body.op || ''))) return studentDiary_(name, body);
  if (/^cafe/.test(String(body.op || ''))) return studentCafe_(name, body);
  if (/^locker/.test(String(body.op || ''))) return studentLocker_(name, body);
  if (body.op === 'menuTr') return studentMenu_(name, body);
  if (/^story/.test(String(body.op || ''))) return studentStory_(name, body);
  if (body.op === 'chatSend') return studentChat_(name, body, readRows_().map.pub || {});
  if (body.op === 'askSend' || body.op === 'askList') return studentAsk_(name, body);
  if (/^idea/.test(String(body.op || ''))) return studentIdea_(name, body);
  if (/^pad/.test(String(body.op || ''))) return studentPad_(name, body);
  if (body.op === 'pinChange') {                 // 🔑 학생이 자기 로그인 비밀번호 바꾸기 (지금 비밀번호로 로그인한 상태에서)
    const np = String(body.newPin || '');
    if (!/^[0-9A-Za-z]{4,12}$/.test(np)) return { ok: true, error: 'form' };
    props_().setProperty('pin:' + name, hash_('S:' + name + ':' + np));
    return { ok: true, changed: true };
  }
  if (body.op === 'move' || body.op === 'emote' || body.op === 'act') return studentVillage_(name, body);
  if (['gather', 'gqueue', 'sell', 'sellFurn', 'bank', 'wish', 'find', 'bag'].indexOf(body.op) >= 0) return studentGather_(name, body);
  if (body.op === 'hallMute') return hallMute_(name, body);
  if (body.op === 'god') return studentGod_(name, body);
  if (body.op === 'vnews') { addNews_(name, String(body.a || '')); let vx = 0; if (NEWS_KINDS_.slice(0, 16).indexOf(String(body.a || '')) >= 0) { const lock = lightLock_(8000); try { vx = villageExp_(name); } finally { lock.releaseLock(); } } return { ok: true, vexp: vx }; }
  if (body.op === 'hana' || body.op === 'hanaDress') return studentHana_(name, body);
  if (['coins', 'buy', 'equipHouse', 'missionReq', 'missionPick', 'missionCancel', 'game', 'buyFurn', 'roomSave', 'relocate'].indexOf(body.op) >= 0) return studentCoins_(name, body);
  if (body.op === 'profile') return studentProfile_(name, body);
  if (body.op === 'wordStart' || body.op === 'wordSubmit') return studentWord_(name, body);
  if (['checkin', 'look', 'ack', 'status'].indexOf(body.op) < 0) {
    const v = version_(), ds0 = todayStr_(), sk = 'me:' + v + ':' + ds0;
    let snap = cacheGet_(sk, null);
    if (!snap) {
      const m0 = readRows_().map;
      snap = { priv: ((m0.pub || {}).priv) || {}, looks: (m0.config && m0.config.looks) || {}, acks: m0['acks:' + ds0] || {}, statuses: m0.statuses || {} };
      cachePut_(sk, snap);
    }
    const mine0 = []; Object.keys(snap.acks).forEach(function (t) { if ((snap.acks[t] || []).indexOf(name) >= 0) mine0.push(t); });
    return { ok: true, name: name, me: snap.priv[name] || null, look: snap.looks[name] || null, acked: mine0, status: ((snap.statuses || {})[name] || {}).t || '', penalty: penaltyOf_(name), mailNew: mailNew_(name) };
  }
  const lock = lockFor_(true, 20000);
  try {
    const db = readRows_(), map = db.map;
    const pub = map.pub || {}, priv = (pub.priv || {})[name] || null;
    const ds = todayStr_();
    if (body.op === 'checkin') return studentCheckin_(name, map, body);
    if (body.op === 'look') {
      const lv = priv ? priv.lv : 1;
      map.config = map.config || {};
      map.config.looks = map.config.looks || {};
      const old = map.config.looks[name];
      map.config.looks[name] = cleanLook_(body.look || {}, lv, old, name, (((map.inv || {})[name]) || {}).cats || []);
      map.lookAt = map.lookAt || {}; map.lookAt[name] = Date.now();
      writeRows_(db, ['config', 'lookAt']);
      cacheDrop_(['v:pub']);
      bump_();
    } else if (body.op === 'status') {            // 💬 내 상태 (출석부 카드에 떠요)
      const t = cleanText_(String(body.text || '').replace(/[<>]/g, ''), chatCfg_()).slice(0, 20);
      map.statuses = map.statuses || {};
      if (t) map.statuses[name] = { t: t, at: Date.now() }; else delete map.statuses[name];
      writeRows_(db, ['statuses']); bump_();
    } else if (body.op === 'ack') {
      const notices = readNotices_(), text = String(body.text || '');
      if (notices.indexOf(text) >= 0) {
        const k = 'acks:' + ds;
        map[k] = map[k] || {};
        map[k][text] = map[k][text] || [];
        if (map[k][text].indexOf(name) < 0) map[k][text].push(name);
        writeRows_(db, [k]);
        bump_();
      }
    }
    const acks = map['acks:' + ds] || {}, mine = [];
    Object.keys(acks).forEach(function (t) { if (acks[t].indexOf(name) >= 0) mine.push(t); });
    return {
      ok: true, name: name, me: priv,
      look: ((map.config && map.config.looks) || {})[name] || null,
      status: ((map.statuses || {})[name] || {}).t || '',
      acked: mine
    };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- 📱 개인 기기 원격 출석 ---------------- */
function remoteList_() {
  const ds = todayStr_();
  try { return JSON.parse(props_().getProperty('remote') || '[]').filter(function (x) { return x.ds === ds; }); } catch (e) { return []; }
}
// 출석부(교사 화면)가 가져가서 기록한 뒤 '받았어요(remoteAck)'를 보내요.
// 응답이 중간에 끊겨도 잃어버리지 않게, 1분 안에 '받았어요'가 안 오면 다시 보내요.
function claimRemote_() {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { return []; }
  try {
    const now = Date.now(), list = remoteList_();
    const out = list.filter(function (x) { return !x.done && (!x.lease || now - x.lease > 60000); });
    if (out.length) { out.forEach(function (x) { x.lease = now; }); props_().setProperty('remote', JSON.stringify(list)); }
    return out.map(function (x) { return { n: x.n, ts: x.ts }; });
  } finally { lock.releaseLock(); }
}
/* 🔢 원격 출석 코드: 정한 시간 동안 N분마다 바뀌는 4자리 (교실 출석부 맨 위에만 떠요) */
function rcodeCfg_() {
  let c = {}; try { c = JSON.parse(props_().getProperty('rcode') || '{}') || {}; } catch (e) {}
  if (!c.secret) { c.secret = Utilities.getUuid(); props_().setProperty('rcode', JSON.stringify(c)); }
  return { on: c.on !== false, start: c.start || '08:00', end: c.end || '08:50', step: Math.max(1, Number(c.step) || 5), secret: c.secret };
}
function hmMin_(t) { const p = String(t || '0:0').split(':'); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }
function rcodeSlot_(cfg) { const m = hmMin_(Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm')), s = hmMin_(cfg.start), e = hmMin_(cfg.end); return m < s || m >= e ? -1 : Math.floor((m - s) / cfg.step); }
function rcodeAt_(cfg, slot) { return String(1000 + Math.floor(hashF_(cfg.secret + ':' + todayStr_() + ':' + slot) * 9000)); }
function studentCheckin_(name, map, body) {
  const ds = todayStr_();
  const day = map['day:' + ds] || {}, recs = day.records || {};
  if (recs[name]) return { ok: true, error: 'already' };
  const list = remoteList_();
  if (list.some(function (x) { return x.n === name && !x.done; })) return { ok: true, error: 'pending' };
  const rc = rcodeCfg_();
  if (rc.on && !isTeacherName_(name)) {           // 🔢 2차 확인: 교실 화면의 코드 (방금 전 코드까지 인정)
    const sl = rcodeSlot_(rc), code = String((body || {}).code || '').trim();
    if (sl < 0) return { ok: true, error: 'window', start: rc.start, end: rc.end };
    if (!code) return { ok: true, error: 'code' };
    if (code !== rcodeAt_(rc, sl) && !(sl > 0 && code === rcodeAt_(rc, sl - 1))) return { ok: true, error: 'badcode' };
  }
  list.push({ n: name, ts: Date.now(), ds: ds });
  props_().setProperty('remote', JSON.stringify(list));
  bump_();
  return { ok: true, done: true, at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm') };
}

/* ---------------- 💬 우리 반 대화 ---------------- */
function nowStr_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function chatCfg_() {
  const def = { on: true, whisper: true, start: '07:00', end: '22:00', muted: [], ban: [] };
  try { return Object.assign(def, JSON.parse(props_().getProperty('chatCfg') || '{}')); } catch (e) { return def; }
}
/* ⏰ 쉬는 시간 해제: 선생님이 정한 시각까지 시간 제한 없이 열어요 */
function free_() {
  try { return Object.assign({ chat: 0, game: 0 }, JSON.parse(props_().getProperty('free') || '{}')); } catch (e) { return { chat: 0, game: 0 }; }
}
/* 🌙 마을은 vclose(기본 18:00)부터 문 닫아요 (대화는 그대로) */
function villageOpen_(cfg) {
  if (!chatOpen_(cfg)) return false;
  if (free_().chat > Date.now()) return true;
  let vc = '18:00'; try { const L = limits_(); if (L && L.vclose !== undefined) vc = String(L.vclose || ''); } catch (e) {}
  if (!vc) return true;
  const t = Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm');
  return t >= '07:00' && t < vc;
}
function chatOpen_(cfg) {
  if (props_().getProperty('lockdown') === '1') return false;    // 🚫 선생님 긴급 잠금
  if (free_().chat > Date.now()) return true;
  if (!cfg.on) return false;
  if (!cfg.start || !cfg.end) return true;
  const t = Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm');
  return cfg.start <= cfg.end ? (t >= cfg.start && t < cfg.end) : (t >= cfg.start || t < cfg.end);
}
/* 🙊 욕설·비속어 거르기: 띄어쓰기·숫자·기호를 끼워 넣어도(시 1 발, ㅅ.ㅂ) 찾아서 애교 말로 바꿔요 */
const BAD_PATTERNS = [
  // 시발 계열
  '[시씨쉬쒸싀쓔][이]?[발빨팔벌뻘]', '[씨쒸]파', '[시씨쉬쒸][바빠](?![견다닥람구나퀴위지르로탕뀌라])', '십[새쌔할알팔]', '씹[새쌔년놈창할]', '씹(?![어었다는고을으])', '[ㅅㅆ][ㅂㅃ]', 'ㅅ발', '시ㅂ', '쌉[가소]', '썅', '쌍[년놈]', '시방새',
  // 병신 계열
  '[병븅빙벼][엉]?[신씬쉰딱]', 'ㅂㅅ', 'ㅄ', '등신',
  // 좆·존나 계열
  '[좆좃졷좇]', '[존졸][나내만]', '졸라', 'ㅈㄴ', 'ㅈ같', '[조좃]까', '좆밥', '(?<![가민친귀부수혈왕유만])[족졷좃][같갓까]',
  // 새끼 계열
  '[개게][새쌔섀][끼기키히ㄲ]?', '[새쌔섀][끼키ㄲ]', '세[끼키]야', '[색섹쌕][기끼히]', 'ㅅㄲ', '개[같색쉐씹뼈소년놈빡]', '개쓰레기',
  // 지랄·미친
  '[지쥐][랄럴롤]', 'ㅈㄹ', '미[친쳤칀틴]', 'ㅁㅊ', '[또똘][라롸]이', '똘아이', '돌아이', 'ㄸㄹㅇ',
  // 꺼져·닥쳐·죽어
  '닥[쳐치처]', 'ㄷㅊ', '꺼[져저](?![있서요버었])', 'ㄲㅈ', '뒈[져지진질]', '뒤질래', '뒤진다', '디질래', '디져', '죽[어을여](?![도서요야가])', '죽일', '자살', '엿[먹머]',
  // 엄마·아빠 욕
  '[니느][애에]?[미비]', '느[금그]', 'ㄴㄱㅁ', '[엠앰엄]창', '[애에][미비](?![나])', '니엄마', 'ㄴㅇㅁ',
  // 성적인 말
  '섹[스쓰]', '보지(?![마말않못도요])', '자지(?![마말않못도요])', '야동', '창[녀년]', '걸레', '화냥', '빠구리', '딸[딸치]', '자위',
  // 비하
  '찐따', 'ㅉㄸ', '꼴통', '애자', '한남충', '김치녀', '틀딱', '맘충', '급식충', '일베', '운지', 'ㅗㅗ',
  // 영어·한글 자판
  'f+u*c+k', 'fxck', 'shit', 'bitch', 'sibal', 'ssibal', 'tlqkf', 'qudtls', 'whssk', 'wlfkf', 'dick', 'pussy'
];
let BAD_RE_ = null;
function badRe_() { if (!BAD_RE_) BAD_RE_ = new RegExp(BAD_PATTERNS.join('|'), 'gi'); return BAD_RE_; }
const LETTER_RE_ = /[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z]/;
// 🙈 욕은 민망한 애교 말로 바뀌어요 (한 덩어리마다 무작위 하나)
const AEGYO_ = ['아잉', '뿌잉뿌잉', '우쭈쭈', '꺄르륵', '힝구리퐁퐁', '앙대영', '냥냥펀치', '쪼아쪼아', '뀨잉', '몰랑몰랑', '히잉', '데헷', '오구오구', '부끄부끄', '깜찍깜찍', '꾸잉꾸잉', '하트뿅뿅', '사랑해용', '귀요미', '꼬물꼬물', '헤헤헷', '잉잉잉', '냐앙', '쀼잉'];
function maskBad_(t, extra) {
  // 띄어쓰기·숫자·기호를 빼고 글자만 모아서 찾아요 (시 1 발 · ㅅ.ㅂ 도 잡아요)
  const idx = [], keep = [];
  for (let i = 0; i < t.length; i++) { const ch = t.charAt(i); if (LETTER_RE_.test(ch)) { keep.push(ch); idx.push(i); } }
  const norm = keep.join(''), hit = new Array(t.length).fill(false);
  const mark = function (re) {
    re.lastIndex = 0; let m;
    while ((m = re.exec(norm))) {
      if (!m[0]) { re.lastIndex++; continue; }
      const a = idx[m.index], b = idx[m.index + m[0].length - 1];
      // '다시 발표'처럼 단어 중간에서 시작해서 띄어쓰기를 건너뛴 건 욕이 아니에요
      if (/\s/.test(t.slice(a, b + 1)) && a > 0 && LETTER_RE_.test(t.charAt(a - 1))) { re.lastIndex = m.index + 1; continue; }
      for (let k = a; k <= b; k++) hit[k] = true;
    }
  };
  mark(badRe_());
  (extra || []).forEach(function (w) { w = String(w || '').replace(/\s+/g, ''); if (w) mark(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')); });
  const r18 = /(개\s*)?1\s*8\s*(놈|년|새|련)|개\s*1\s*8/g; let m2;     // 숫자 욕 (18놈 · 개18)
  while ((m2 = r18.exec(t))) for (let k = m2.index; k < m2.index + m2[0].length; k++) hit[k] = true;
  let out = '', run = 0;
  for (let i = 0; i < t.length; i++) {
    if (hit[i]) { if (run === 0) out += AEGYO_[Math.floor(Math.random() * AEGYO_.length)]; run++; } else { out += t.charAt(i); run = 0; }
  }
  return out;
}
/* 🚫 비속어 단계별 제한: 1회 경고 · 2회 1분 · 3회 10분(공개) · 4회 1시간(공개) · 5회 10일 · 6회부터 영구(공개)
 *  글을 쓰는 모든 곳(대화·상태·질문·의견·카드·상점 글)에서 잡아요. 선생님(출석부)께 바로 알림이 가요 */
const STRIKE_RULES_ = [null, { s: 0 }, { s: 60 }, { s: 600, pub: 1 }, { s: 3600, pub: 1 }, { s: 864000 }, { perm: 1, pub: 1 }];
const TEXT_OPS_ = { chatSend: 1, askSend: 1, ideaSend: 1, status: 1, profile: 1, buy: 1, mailSend: 1, diarySave: 1 };
function strikes_() { try { return JSON.parse(props_().getProperty('strikes') || '{}') || {}; } catch (e) { return {}; } }
function penaltyOf_(name, all) {
  const s = (all || strikes_())[name]; if (!s) return null;
  const active = !!s.perm || Number(s.until || 0) > Date.now();
  return { n: s.n || 0, until: Number(s.until || 0), perm: !!s.perm, pub: !!s.pub, active: active };
}
function addStrike_(name, op, text) {
  const lock = lightLock_(10000);
  try {
    const all = strikes_(), s = all[name] || { n: 0 };
    s.n = (s.n || 0) + 1;
    const r = STRIKE_RULES_[Math.min(s.n, 6)];
    s.perm = !!r.perm; s.pub = !!r.pub; s.until = r.perm ? 0 : (r.s ? Date.now() + r.s * 1000 : 0); s.at = Date.now();
    all[name] = s;
    const feed = JSON.parse(props_().getProperty('strikeFeed') || '[]');
    feed.push({ ts: Date.now(), n: name, k: s.n, op: op, text: String(text || '').slice(0, 60) });
    props_().setProperty('strikeFeed', JSON.stringify(feed.slice(-30)));
    props_().setProperty('strikes', JSON.stringify(all));
    try { sheet_('비속어', ['시간', '이름', '횟수', '어디서', '쓴 글']).appendRow(["'" + nowStr_(), name, s.n, op, String(text || '').slice(0, 200)]); } catch (e) {}
    bump_();
    return penaltyOf_(name, all);
  } finally { lock.releaseLock(); }
}
function publicPunish_() {
  const all = strikes_(), out = {};
  Object.keys(all).forEach(function (n) { const p = penaltyOf_(n, all); if (p && p.active && p.pub) out[n] = { until: p.until, perm: p.perm, n: p.n }; });
  return out;
}
/* 글쓰기 전에 확인: 제한 중이면 막고, 비속어면 횟수를 올려요 */
function textGuard_(name, body) {
  if (!TEXT_OPS_[body.op] || isTeacherName_(name)) return null;
  const pen = penaltyOf_(name);
  if (pen && pen.active) return { ok: true, error: 'penalty', penalty: pen };
  const ban = chatCfg_().ban || [];
  const texts = body.op === 'profile' ? Object.keys(body.data || {}).map(function (k) { return body.data[k]; }) : [body.text];
  const bad = texts.filter(function (t) { t = String(t || ''); return t && maskBad_(t, ban) !== t; })[0];
  if (bad) body.__strike = addStrike_(name, body.op, bad);   // 글은 애교 말로 바뀌어서 올라가고, 횟수만 올라가요
  return null;
}
function hasBad_(text) { const t = String(text || ''); return maskBad_(t, []) !== t; }
function cleanText_(text, cfg) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  return maskBad_(t, (cfg && cfg.ban) || []);   // BASE_BAN의 말은 모두 BAD_PATTERNS가 잡아요 (+ 선생님이 추가한 금지어)
}
function appendChat_(from, to, text) {
  const sh = sheet_(CHAT_SHEET, CHAT_HEADER);
  const id = Number(props_().getProperty('chatSeq') || 0) + 1;
  props_().setProperty('chatSeq', String(id));
  sh.appendRow([id, "'" + nowStr_(), from, to, text, '']);
  if (!to) cachePush_('v:chat', { n: from, text: text, ts: Date.now() }, 30);
  return id;
}
/* 🤫 귓속말은 두 사람만 봐요. 받은 사람이 🚨 신고하면 선생님은 그 두 사람의 앞뒤 10분 대화만 볼 수 있어요 */
function wReports_() { try { return JSON.parse(props_().getProperty('wreports') || '[]') || []; } catch (e) { return []; } }
function isWhisper_(m) { return !!m.to && m.to.charAt(0) !== '#'; }
function tMin_(t) { const x = String(t || '').match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/); return x ? Date.UTC(+x[1], +x[2] - 1, +x[3], +x[4], +x[5]) / 60000 : 0; }
function repHit_(m, reps) { const tm = tMin_(m.t); return reps.some(function (r) { return ((m.from === r.a && m.to === r.b) || (m.from === r.b && m.to === r.a)) && Math.abs(tm - r.m) <= 10; }); }
function teacherSees_(m, reps, me) { if (!isWhisper_(m)) return true; if (me && (m.from === me || m.to === me)) return true; return repHit_(m, reps); }
function markRep_(m, reps) { if (isWhisper_(m) && repHit_(m, reps)) m.rep = true; return m; }
function whisperReport_(name, body) {
  const id = Number(body.id), m = readChat_(id - 1, function (x) { return x.id === id; })[0];
  if (!m || !isWhisper_(m) || (m.to !== name && m.from !== name)) return { ok: true, error: 'bad' };
  const other = m.from === name ? m.to : m.from, reps = wReports_();
  if (reps.some(function (r) { return r.id === id; })) return { ok: true, already: true };
  const lock = lightLock_(15000);
  try {
    reps.push({ id: id, a: name, b: other, m: tMin_(m.t), at: nowStr_() });
    props_().setProperty('wreports', JSON.stringify(reps.slice(-100)));
    const sh = sheet_(ASK_SHEET, ASK_HEADER), aid = Number(props_().getProperty('askSeq') || 0) + 1;
    props_().setProperty('askSeq', String(aid));
    sh.appendRow([aid, "'" + nowStr_(), name, '신고', '🚨 귓속말 신고 · ' + name + ' ↔ ' + other + ' (' + String(m.t).slice(11) + ' 무렵) · 💬 대화 관리에서 그 앞뒤 대화를 볼 수 있어요', '', '', '', '']);
    bump_();
  } finally { lock.releaseLock(); }
  return { ok: true };
}
function readChat_(after, keep) {
  const sh = sheet_(CHAT_SHEET, CHAT_HEADER), n = sh.getLastRow();
  if (n < 2) return [];
  const start = Math.max(2, n - 299);
  return sh.getRange(start, 1, n - start + 1, 6).getValues()
    .map(function (r) { return { id: Number(r[0]), t: String(r[1]), from: String(r[2]), to: String(r[3]), text: String(r[4]), del: String(r[5]) === '삭제' }; })
    .filter(function (m) { return m.id > after && keep(m); });
}
function findRow_(name, header, id) {
  const sh = sheet_(name, header), n = sh.getLastRow();
  if (n < 2) return null;
  const ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (Number(ids[i][0]) === Number(id)) return { sh: sh, row: i + 2 };
  return null;
}
function markRow_(name, header, id, col, value) {
  const r = findRow_(name, header, id);
  if (r) r.sh.getRange(r.row, col).setValue(value);
}
/* 👀 읽음: 학생마다 '어디까지 봤는지'를 따로 적어 둬요 (all = 전체 방에서 다 봄, t = 모둠 방별, w = 귓속말 친구별) */
function chatSeenAll_() {
  const all = props_().getProperties(), out = {}, pos = cacheGet_('v:pos', {});
  Object.defineProperty(out, '__tb', { value: function (n) { const p = pos[n]; return (p && p.sc === 'hall' && p.s && Date.now() - p.ts < 600000) ? p.s : ''; } });
  Object.keys(all).forEach(function (k) { if (k.indexOf('cs:') === 0) try { out[k.slice(3)] = JSON.parse(all[k]); } catch (e) {} });
  return out;
}
function chatSeenMark_(name, view, maxId) {
  const P = props_(), k = 'cs:' + name; let s = {}; try { s = JSON.parse(P.getProperty(k) || '{}') || {}; } catch (e) {}
  const before = JSON.stringify(s);
  if (view === '') s.all = Math.max(Number(s.all) || 0, maxId);
  else if (view === '👑') s.k = Math.max(Number(s.k) || 0, maxId);   // 👑 시내T 방 (선생님 말만)
  else if (view.charAt(0) === '#') { s.t = s.t || {}; s.t[view] = Math.max(Number(s.t[view]) || 0, maxId); }
  else { s.w = s.w || {}; s.w[view] = Math.max(Number(s.w[view]) || 0, maxId); }
  if (JSON.stringify(s) !== before) P.setProperty(k, JSON.stringify(s));
}
/* 이 말을 읽은 사람 수 (보낸 사람 빼고): 대화방을 본 기록 + 그 뒤에 같은 방에서 말한 친구(답했으면 읽은 거예요 · 예전 대화도) */
function chatReaders_(m, seen, recent) {
  const id = m.id, who = {};
  Object.keys(seen).forEach(function (w) {
    if (w === m.from) return; const s = seen[w] || {}, all = Number(s.all) || 0;
    if (isTeacherName_(m.from) && (Number(s.k) || 0) >= id && (!m.to || m.to === w || (m.to.charAt(0) === '#' && seen.__tb(w) === m.to.slice(1)))) { who[w] = 1; return; }
    if (!m.to) { if (all >= id) who[w] = 1; }
    else if (m.to.charAt(0) === '#') { if ((Number((s.t || {})[m.to]) || 0) >= id || (all >= id && seen.__tb(w) === m.to.slice(1))) who[w] = 1; }
    else if (w === m.to && (Number(((s.w || {})[m.from])) || 0) >= id) who[w] = 1;   // 🤫 귓속말은 그 방을 열어 봐야 읽음
  });
  (recent || []).forEach(function (x) {
    if (x.id <= id || x.from === m.from || x.from === '📮 우체부' || x.from === '👋 냥 인사' || x.from === '🎯 미션') return;
    if (!m.to ? !x.to : m.to.charAt(0) === '#' ? x.to === m.to : (x.from === m.to && x.to === m.from)) who[x.from] = 1;
  });
  return Object.keys(who).length;
}
/* 읽음 기록은 이 번호부터 시작 (그 전 대화는 🗑 지우기 금지) */
function chatReadStart_() {
  const P = props_(); let v = P.getProperty('chatReadStart');
  if (v === null) { v = String(Number(P.getProperty('chatSeq') || 0) + 1); P.setProperty('chatReadStart', v); }
  return Number(v);
}
function chatDels_() { try { return JSON.parse(props_().getProperty('chatDels') || '[]') || []; } catch (e) { return []; } }
function chatDelPush_(id) { const d = chatDels_(); d.push(Number(id)); props_().setProperty('chatDels', JSON.stringify(d.slice(-100))); }
function studentChat_(name, body, pub) {
  const T = isTeacherName_(name);   // 👑 선생님은 쉬는 시간·잠금·속도 제한 없이
  const cfg = chatCfg_(), muted = !T && (cfg.muted || []).indexOf(name) >= 0, open = T || chatOpen_(cfg);
  const names = ((pub && pub.students) || []).map(function (s) { return s.name; });
  let error = '';
  if (body.op === 'chatSend') {
    const to = String(body.to || ''), text = cleanText_(body.text, cfg);
    const last = Number(props_().getProperty('chatLast:' + name) || 0);
    if (!open) error = 'closed';
    else if (muted) error = 'muted';
    else if (!T && hallMuted_(name)) error = 'hallmute';
    else if (!text) error = 'empty';
    else if (!T && Date.now() - last < 3000) error = 'slow';
    else if (!T && to && to.charAt(0) === '#' && myTable_(name) !== to.slice(1)) error = 'group';
    else if (to && to.charAt(0) !== '#' && ((!cfg.whisper && !T) || names.indexOf(to) < 0 || to === name)) error = 'whisper';
    else {
      const lock = lightLock_(15000);
      try { if (!error) { appendChat_(name, to, text); props_().setProperty('chatLast:' + name, String(Date.now())); } }
      finally { lock.releaseLock(); }
    }
  }
  if (body.op === 'chatUnsend') {                 // 🗑 아무도 안 읽었을 때만 지울 수 있어요 (선생님은 언제나)
    const id = Number(body.id), m = readChat_(id - 1, function (x) { return x.id === id; })[0];
    if (!m || m.from !== name || m.del) error = 'bad';
    else if (!T && (id < chatReadStart_() || chatReaders_(m, chatSeenAll_(), readChat_(id, function (x) { return !x.del; })) > 0)) error = 'read';
    else { const lock = lightLock_(15000); try { markRow_(CHAT_SHEET, CHAT_HEADER, id, 6, '삭제'); chatDelPush_(id); } finally { lock.releaseLock(); } }
  }
  const tb = myTable_(name), isT = /(쌤|샘|선생님)$/.test(name), reps = isT ? wReports_() : [];   // 👑 선생님은 모둠 대화는 모두, 🤫 귓속말은 신고된 것만 봐요
  const msgs = readChat_(Number(body.after || 0), function (m) { return !m.del && (isT ? teacherSees_(m, reps, name) : (m.to === '' || m.to === name || m.from === name || (tb && m.to === '#' + tb))); }).map(function (m) { return isT ? markRep_(m, reps) : m; });
  const recent = readChat_(0, function (m) { return !m.del; });
  if (typeof body.view === 'string' && recent.length) chatSeenMark_(name, body.view, recent[recent.length - 1].id);   // 지금 대화방을 보고 있으면 '읽음'
  const seen = chatSeenAll_(), reads = {}, rs = chatReadStart_();
  recent.forEach(function (m) { if (m.from === name) { const n = chatReaders_(m, seen, recent); reads[m.id] = n || (m.id < rs && !T ? -1 : 0); } });   // -1 = 예전 대화 (지우기 금지)
  return { ok: true, error: error, sent: body.op === 'chatSend' ? cleanText_(body.text, cfg) : undefined, table: tb, cfg: { on: !!cfg.on || open, open: open, whisper: !!cfg.whisper || T, start: cfg.start, end: cfg.end }, muted: muted, msgs: msgs, reads: reads, dels: chatDels_() };
}

/* ---------------- 📮 질문 · 건의함 ---------------- */
function readAsks_(keep) {
  const sh = sheet_(ASK_SHEET, ASK_HEADER), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 9).getValues()
    .map(function (r) { return { id: Number(r[0]), t: String(r[1]), from: String(r[2]), kind: String(r[3]), text: String(r[4]), anon: String(r[5]) === '예', reply: String(r[6] || ''), rt: String(r[7] || ''), del: String(r[8]) === '삭제', done: String(r[8]) === '확인' }; })
    .filter(keep);
}
// 🚨 아직 선생님이 확인하지 않은 긴급 상담 수
function counselUrgent_() {
  try { return readAsks_(function (a) { return a.kind === '긴급' && !a.reply && !a.del && !a.done; }).length; } catch (e) { return 0; }
}
function studentAsk_(name, body) {
  let error = '';
  if (body.op === 'askSend') {
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    const last = Number(props_().getProperty('askLast:' + name) || 0);
    if (!text) error = 'empty';
    else if (body.kind !== '신고' && !isTeacherName_(name) && !stuCfg_().askOpen) error = 'askoff';     // 💌 지금은 신고만 받아요
    else if (Date.now() - last < 15000 && body.kind !== '긴급' && !isTeacherName_(name)) error = 'slow';
    else {
      const lock = lightLock_(15000);
      try {
        const sh = sheet_(ASK_SHEET, ASK_HEADER);
        const id = Number(props_().getProperty('askSeq') || 0) + 1;
        props_().setProperty('askSeq', String(id));
        const kind = ['건의', '상담', '긴급', '신고'].indexOf(body.kind) >= 0 ? body.kind : '질문';
        const counsel = kind === '상담' || kind === '긴급' || kind === '신고';
        sh.appendRow([id, "'" + nowStr_(), name, kind, text, body.anon && !counsel ? '예' : '', '', '', '']);
        if (kind === '긴급' || kind === '신고') bump_();
        props_().setProperty('askLast:' + name, String(Date.now()));
      } finally { lock.releaseLock(); }
    }
  }
  const mine = readAsks_(function (a) { return a.from === name && !a.del; })
    .map(function (a) { return { id: a.id, t: a.t, kind: a.kind, text: a.text, anon: a.anon, reply: a.reply, rt: a.rt, done: a.done }; });
  return { ok: true, error: error, asks: mine.reverse() };
}

/* 💡 마을 개선 의견 게시판: 이름 · 익명 · 🔒 비밀 제보(선생님만) · ❤️ 좋아요
 *  선생님(OO쌤)은 비밀 제보도 보고, 익명을 눌러 누가 썼는지 볼 수 있어요. 시트 '마을의견' 탭에 모두 남아요 */
function readIdeas_() {
  const sh = sheet_(IDEA_SHEET, IDEA_HEADER), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 12).getValues().map(function (r, i) {
    let likes = []; try { likes = JSON.parse(String(r[6] || '[]')) || []; } catch (e) {}
    const cat = IDEA_CATS_.indexOf(String(r[8])) >= 0 ? String(r[8]) : 'village';
    return { row: i + 2, id: Number(r[0]), t: String(r[1]), from: String(r[2]), anon: String(r[3]) === '예', secret: String(r[4]) === '예', text: String(r[5]), likes: likes, del: String(r[7]) === '삭제',
      cat: cat, reply: String(r[9] || ''), rt: String(r[10] || ''), st: IDEA_ST_.indexOf(String(r[11] || '')) >= 0 ? String(r[11] || '') : '' };
  }).filter(function (x) { return x.id && !x.del; });
}
function studentIdea_(name, body) {
  const isT = isTeacherName_(name);
  let error = '';
  if (body.op === 'ideaSend') {
    const text = maskBad_(String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 300), (chatCfg_().ban) || []);
    const last = Number(props_().getProperty('ideaLast:' + name) || 0);
    if (!text) error = 'empty';
    else if (Date.now() - last < 15000 && !isT) error = 'slow';
    else {
      const lock = lightLock_(15000);
      try {
        const id = Number(props_().getProperty('ideaSeq') || 0) + 1; props_().setProperty('ideaSeq', String(id));
        const cat = IDEA_CATS_.indexOf(String(body.cat)) >= 0 ? String(body.cat) : 'village', secret = !!body.secret && cat !== 'free';
        const sh = sheet_(IDEA_SHEET, IDEA_HEADER);
        if (String(sh.getRange(1, 12).getValues()[0][0]) !== '진행') sh.getRange(1, 1, 1, IDEA_HEADER.length).setValues([IDEA_HEADER]);
        sh.appendRow([id, "'" + nowStr_(), name, body.anon ? '예' : '', secret ? '예' : '', text, '[]', '', cat, '', '']);
        if (!body.anon && !secret && cat === 'village') addNews_(name, 'idea');
        props_().setProperty('ideaLast:' + name, String(Date.now()));
      } finally { lock.releaseLock(); }
    }
  } else if (body.op === 'ideaReply') {
    if (!isT) error = 'auth';
    else {
      const lock = lightLock_(15000);
      try {
        const it = readIdeas_().filter(function (x) { return x.id === Number(body.id); })[0], sh = sheet_(IDEA_SHEET, IDEA_HEADER);
        const text = String(body.text || '').trim().slice(0, 300);
        if (!it) error = 'none'; else { sh.getRange(it.row, 10, 1, 2).setValues([[text, text ? "'" + nowStr_() : '']]); }
      } finally { lock.releaseLock(); }
    }
  } else if (body.op === 'ideaStatus') {          // 🏷️ 진행 상태 (선생님만)
    if (!isT) error = 'auth';
    else if (IDEA_ST_.indexOf(String(body.st || '')) < 0) error = 'bad';
    else {
      const lock = lightLock_(15000);
      try {
        const it = readIdeas_().filter(function (x) { return x.id === Number(body.id); })[0], sh = sheet_(IDEA_SHEET, IDEA_HEADER);
        if (String(sh.getRange(1, 12).getValues()[0][0]) !== '진행') sh.getRange(1, 1, 1, IDEA_HEADER.length).setValues([IDEA_HEADER]);
        if (!it) error = 'none'; else sh.getRange(it.row, 12).setValue(String(body.st || ''));
      } finally { lock.releaseLock(); }
    }
  } else if (body.op === 'ideaReport') {
    const it = readIdeas_().filter(function (x) { return x.id === Number(body.id); })[0];
    const last = Number(props_().getProperty('askLast:' + name) || 0);
    if (!it) error = 'none';
    else if (Date.now() - last < 15000 && !isT) error = 'slow';
    else {
      const lock = lightLock_(15000);
      try {
        const sh = sheet_(ASK_SHEET, ASK_HEADER), aid = Number(props_().getProperty('askSeq') || 0) + 1; props_().setProperty('askSeq', String(aid));
        sh.appendRow([aid, "'" + nowStr_(), name, '신고', '🚨 광장 글 신고 · #' + it.id + ' · 쓴 사람: ' + it.from + (it.anon ? ' (익명)' : '') + ' · ' + String(body.why || '').slice(0, 30) + ' · 「' + it.text.slice(0, 80) + '」', '', '', '', '']);
        bump_(); props_().setProperty('askLast:' + name, String(Date.now()));
      } finally { lock.releaseLock(); }
    }
  } else if (body.op === 'ideaLike' || body.op === 'ideaDel') {
    const lock = lightLock_(15000);
    try {
      const it = readIdeas_().filter(function (x) { return x.id === Number(body.id); })[0], sh = sheet_(IDEA_SHEET, IDEA_HEADER);
      if (!it) error = 'none';
      else if (body.op === 'ideaDel') { if (isT || it.from === name) sh.getRange(it.row, 8).setValue('삭제'); else error = 'auth'; }
      else if (!(it.secret && !isT && it.from !== name)) {
        const k = it.likes.indexOf(name); if (k >= 0) it.likes.splice(k, 1); else it.likes.push(name);
        sh.getRange(it.row, 7).setValue(JSON.stringify(it.likes));
      }
    } finally { lock.releaseLock(); }
  }
  const list = readIdeas_().filter(function (x) { return !x.secret || isT || x.from === name; }).map(function (x) {
    const mine = x.from === name;
    return { id: x.id, t: x.t, text: x.text, anon: x.anon, secret: x.secret, mine: mine, from: x.anon && !mine ? '' : x.from,
      real: isT ? x.from : undefined, n: x.likes.length, liked: x.likes.indexOf(name) >= 0, cat: x.cat, reply: x.reply, rt: x.rt, st: x.st };
  }).reverse();
  return { ok: true, error: error, ideas: list, teacher: isT };
}

/* 📔 내 수첩: 학생 기기에서 '수첩 비밀번호'로 잠근 글자만 저장해요 (선생님도 못 읽어요 · 시트 '수첩' 탭)
 *  한 칸에 다 못 들어가면 여러 칸으로 나눠 담아요 · 버전이 다르면(다른 기기에서 먼저 저장) 'conflict' */
const PAD_SHEET = '수첩', PAD_HEADER = ['이름', '저장 시간', '버전', '조각 수'], PAD_CHUNK_ = 45000, PAD_MAX_ = 450000;
function padFind_(sh, name) {
  const n = sh.getLastRow(); if (n < 2) return 0;
  const names = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < names.length; i++) if (String(names[i][0]) === name) return i + 2;
  return 0;
}
function padRead_(sh, row) {
  if (!row) return { blob: '', ver: 0 };
  const head = sh.getRange(row, 1, 1, 4).getValues()[0], k = Number(head[3]) || 0;
  const blob = k ? sh.getRange(row, 5, 1, k).getValues()[0].map(String).join('') : '';
  return { blob: blob, ver: Number(head[2]) || 0, t: String(head[1] || '') };
}
function studentPad_(name, body) {
  const sh = sheet_(PAD_SHEET, PAD_HEADER);
  if (body.op === 'padGet') { const r = padRead_(sh, padFind_(sh, name)); return { ok: true, blob: r.blob, ver: r.ver, mpub: props_().getProperty('padMasterPub') || '' }; }
  if (body.op === 'padAlert') {                 // 🆘 수첩에 위험한 말: 1번은 학생에게 경고, 2번째부터(또는 스스로 요청하면) 선생님께 바로 알려요
    const k = 'crisis:' + name, n = (Number(props_().getProperty(k)) || 0) + (body.self ? 0 : 1); props_().setProperty(k, String(n));
    const report = !!body.self || n >= 2;
    if (report) {
      const lock = lightLock_(15000);
      try {
        const ash = sheet_(ASK_SHEET, ASK_HEADER), aid = Number(props_().getProperty('askSeq') || 0) + 1; props_().setProperty('askSeq', String(aid));
        ash.appendRow([aid, "'" + nowStr_(), name, '🆘 위기', (body.self ? '🙋 학생이 선생님과 이야기하고 싶대요 · ' : '🆘 수첩에 위험한 말 (' + n + '번째) · ') + String(body.snip || '').slice(0, 200), '', '', '', '']);
        bump_();
      } finally { lock.releaseLock(); }
    }
    return { ok: true, n: n, warn: !report, reported: report };
  }
  const lock = lightLock_(15000);
  try {
    let row = padFind_(sh, name); const cur = padRead_(sh, row);
    if (body.op === 'padReset') {
      if (row) { const k = Math.max(1, Number(sh.getRange(row, 4).getValues()[0][0]) || 0); sh.getRange(row, 2, 1, 3 + k).setValues([["'" + nowStr_(), cur.ver + 1, 0].concat(new Array(k).fill(''))]); }
      return { ok: true, blob: '', ver: cur.ver + 1 };
    }
    if (body.op !== 'padSet') return { ok: false, error: 'op' };
    const blob = String(body.blob || '');
    if (blob.length > PAD_MAX_) return { ok: false, error: 'big' };
    if (!/^v[12]\.[zn]\.[A-Za-z0-9+/=.\-]+$/.test(blob)) return { ok: false, error: 'bad' };
    if (Number(body.base || 0) !== cur.ver) return { ok: true, error: 'conflict', blob: cur.blob, ver: cur.ver };
    const parts = []; for (let i = 0; i < blob.length; i += PAD_CHUNK_) parts.push(blob.slice(i, i + PAD_CHUNK_));
    const oldK = row ? Number(sh.getRange(row, 4).getValues()[0][0]) || 0 : 0, width = Math.max(parts.length, oldK, 1);
    const vals = [name, "'" + nowStr_(), cur.ver + 1, parts.length].concat(parts); while (vals.length < 4 + width) vals.push('');
    if (!row) { sh.appendRow(vals); } else sh.getRange(row, 1, 1, vals.length).setValues([vals]);
    return { ok: true, ver: cur.ver + 1 };
  } finally { lock.releaseLock(); }
}

/* 📨 로그인 못 하는 학생의 연락 (비밀번호 분실 등) → 건의함에 '연락'으로 */
const SOS_REASONS = ['🔑 비밀번호를 잊어버렸어요', '🚫 로그인이 안 돼요', '📋 출석이 잘못 기록됐어요', '📱 출석 버튼이 안 눌려요', '🐛 화면이 이상하거나 오류가 나요', '✏️ 기타'];
function sos_(body) {
  const who = String(body.who || '').replace(/[^가-힣a-zA-Z0-9 ]/g, '').trim().slice(0, 10);
  const reason = SOS_REASONS.indexOf(String(body.reason || '')) >= 0 ? String(body.reason) : '✏️ 기타';
  const reply = String(body.reply || '').replace(/[^가-힣a-zA-Z0-9 @._+-]/g, '').trim().slice(0, 40);
  const detail = maskBad_(String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 200), (chatCfg_().ban) || []);
  if (!who) return { ok: true, error: 'who' };
  if (!reply) return { ok: true, error: 'reply' };
  if (reason === '✏️ 기타' && !detail) return { ok: true, error: 'empty' };
  const c = cache_(), dk = 'sosN:' + todayStr_(), n = Number(c.get(dk) || 0);
  if (c.get('sosLast')) return { ok: true, error: 'slow' };
  if (n >= 30) return { ok: true, error: 'full' };
  const text = reason + (detail ? ' · ' + detail : '') + (reply ? ' · 📮 답장: ' + reply : '');
  const lock = lightLock_(15000);
  try {
    const sh = sheet_(ASK_SHEET, ASK_HEADER), id = Number(props_().getProperty('askSeq') || 0) + 1;
    props_().setProperty('askSeq', String(id));
    sh.appendRow([id, "'" + nowStr_(), who + ' (로그인 전)', '연락', text, '', '', '', '']);
    bump_();
    try { c.put('sosLast', '1', 20); c.put(dk, String(n + 1), 21600); } catch (e) {}
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* ---------------- ⚡ 빠른 저장소 (마을용) ---------------- */
function cache_() { return CacheService.getScriptCache(); }
function cacheGet_(k, def) { try { const v = cache_().get(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function cachePut_(k, v) { try { cache_().put(k, JSON.stringify(v), 21600); } catch (e) {} }
function cacheDrop_(keys) { try { keys.forEach(function (k) { cache_().remove(k); }); } catch (e) {} }
function cachePush_(k, item, max) {
  const list = cacheGet_(k, []); list.push(item);
  const cut = Date.now() - 120000;
  cachePut_(k, list.filter(function (x) { return x.ts > cut; }).slice(-max));
}

/* ---------------- 🏘️ 마을 ---------------- */
function villageState_() {
  let pubLite = cacheGet_('v:pub', null), inv = cacheGet_('v:inv', null);
  if (!pubLite || !inv) {
    const map = readRows_().map;
    if (!pubLite) { pubLite = publicState_(map); cachePut_('v:pub', pubLite); }
    if (!inv) { inv = {}; const raw = map.inv || {}; Object.keys(raw).forEach(function (n) { inv[n] = { house: raw[n].house || '', decor: (raw[n].decor || []).slice(0, 4), title: raw[n].title || '', plot: raw[n].plot || null }; }); cachePut_('v:inv', inv); }
  }
  const cut = Date.now() - 90000;
  return {
    ok: true, api: API_VERSION, open: villageOpen_(chatCfg_()), title: pubLite.title,
    students: pubLite.students.map(function (s) { return { name: s.name, lv: s.lv, look: s.look }; }),
    pos: cacheGet_('v:pos', {}), inv: inv,
    emo: cacheGet_('v:emo', []).filter(function (x) { return x.ts > cut; }),
    chat: cacheGet_('v:chat', []).filter(function (x) { return x.ts > cut; }),
    hanaLook: hanaLook_(), mega: megaList_(), butler: butlerToday_(), banners: todayList_('banners'), hallMute: Object.keys(hallMuteList_()),
    finds: findsNow_(), now: Date.now()
  };
}
/* 🏘️ 마을 활동 EXP (소소하게): 놀이 · 하나랑 놀기 · 인사 3번마다 +2 EXP, 하루 최대 +10 */
const VEXP_EVERY_ = 3, VEXP_GAIN_ = 2, VEXP_MAX_ = 20;
/* ---------------- ⏱ 횟수 제한 (학생 앱 👑 관리 → RPG → 횟수 제한) ----------------
 * 0 = 무제한 · 학생별로 따로 정하거나(per) 막을 수 있어요(block) · event 날짜는 그날 하루 전부 무제한 */
const LIMIT_DEF_ = { hana: HANA_DAILY, act: VILLAGE_ACT_DAILY, game: null, bet: null, vexp: VEXP_MAX_, gather: 60, gatherExp: 20, vcoin: 60, vclose: '18:00', gatherGap: 3, gatherRun: 20, gatherRest: 3, sell: 0, find: 0 };
function limitsRaw_() { try { return JSON.parse(props_().getProperty('limits') || '{}') || {}; } catch (e) { return {}; } }
function limits_() {
  const L = limitsRaw_(), out = {};
  Object.keys(LIMIT_DEF_).forEach(function (k) { out[k] = L[k] != null && L[k] !== '' ? Number(L[k]) : LIMIT_DEF_[k]; });
  out.vclose = L.vclose != null ? String(L.vclose) : LIMIT_DEF_.vclose;   // 🌙 마을 문 닫는 시각 ('' = 안 닫음)
  out.event = String(L.event || ''); out.per = L.per || {};
  return out;
}
/* 이 학생의 한도: -1 = 막힘 · 0 = 무제한 · 그 외 = 하루 횟수 */
function lim_(key, name, fallback) {
  const L = limits_(), p = (L.per || {})[name] || {};
  if (isTeacherName_(name)) return key === 'gatherGap' ? 3 : key === 'gatherRest' ? 1 : 0;
  if ((p.block || []).indexOf(key) >= 0) return -1;
  if (L.event === todayStr_() && ['gatherGap', 'bet', 'gatherRun', 'gatherRest'].indexOf(key) < 0) return 0;
  if (p[key] != null && p[key] !== '') return Number(p[key]);
  const v = L[key]; return v == null ? (fallback == null ? 0 : fallback) : v;
}
function dayCount_(k, add) { const key = k + ':' + todayStr_(); let n = Number(props_().getProperty(key) || 0); if (add) { n += add; props_().setProperty(key, String(n)); } return n; }

/* ---------------- 🎣 채집 (1맵 1채집) · 🏪 시장 · 🏦 은행 · 🍀 우연 ---------------- */
// 아이템: [id, 이름, 아이콘, 희귀도(0 보통 · 1 희귀 · 2 아주 희귀 · 3 전설), 기본 값]
const GATHER_ = {
  fish:  { spot: 'rock', spots: ['rock', 'pond'], verb: '낚았어요', shop: 'fish', items: [['f_anchovy', '멸치', '🐟', 0, 3], ['f_mackerel', '고등어', '🐟', 0, 4], ['f_squid', '오징어', '🦑', 0, 5], ['f_bream', '도미', '🐠', 1, 12], ['f_puffer', '복어', '🐡', 1, 14], ['f_tuna', '참치', '🐟', 2, 40], ['f_gold', '황금 물고기', '🌟', 3, 120]] },
  fruit: { spot: 'berry', verb: '주웠어요', shop: 'fruit', items: [['r_acorn', '도토리', '🌰', 0, 2], ['r_berry', '산딸기', '🍓', 0, 3], ['r_apple', '사과', '🍎', 0, 4], ['r_mush', '버섯', '🍄', 1, 10], ['r_grape', '머루', '🍇', 1, 12], ['r_pine', '송이버섯', '🍄', 2, 35], ['r_gold', '황금 사과', '🍏', 3, 90]] },
  star:  { spot: 'starnet', verb: '모았어요', shop: 'star', items: [['s_dust', '별가루', '✨', 0, 3], ['s_small', '작은 별', '⭐', 0, 4], ['s_moon', '초승달 조각', '🌙', 0, 5], ['s_shine', '반짝 별', '🌟', 1, 12], ['s_meteor', '유성 조각', '☄️', 1, 15], ['s_rainbow', '무지개 별', '🌈', 2, 45], ['s_wish', '소원 별 조각', '💫', 3, 100]] },
  trash: { spot: 'trash', verb: '찾았어요', shop: 'junk', items: [['t_can', '빈 캔', '🥫', 0, 1], ['t_bone', '생선뼈', '🦴', 0, 2], ['t_sock', '낡은 양말', '🧦', 0, 1], ['t_toy', '고양이 장난감', '🪀', 1, 8], ['t_marble', '반짝이 구슬', '🔮', 1, 10], ['t_map', '보물 지도 조각', '🗺️', 2, 50], ['t_crown', '낡은 왕관', '👑', 3, 110]] },
  coin:  { spot: 'fountain', verb: '건졌어요', shop: '', items: [['c_1', '동전 1개', '🪙', 0, 1], ['c_3', '동전 3개', '🪙', 1, 3], ['c_10', '반짝 동전 10개', '💰', 2, 10], ['c_30', '금화 30개', '👑', 3, 30]] }
};
const GATHER_EXP_ = [2, 6, 20, 20];              // 보통 · 희귀 · 아주 희귀 · 전설
const GATHER_ODDS_ = [0.80, 0.16, 0.035, 0.005];
const SHOP_BUYS_ = { fish: ['fish'], fruit: ['fruit'], star: ['star'], junk: ['trash'] };
function gatherItem_(id) { let f = null; Object.keys(GATHER_).forEach(function (g) { GATHER_[g].items.forEach(function (it) { if (it[0] === id) f = { g: g, id: it[0], name: it[1], ic: it[2], rar: it[3], base: it[4] }; }); }); return f; }
function bagOf_(name) { try { const b = JSON.parse(props_().getProperty('bag:' + name) || '{}') || {}; b.items = b.items || {}; b.dex = b.dex || {}; return b; } catch (e) { return { items: {}, dex: {} }; } }
function hashF_(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h % 100000) / 100000; }
/* 💹 오늘의 시세: 날마다 0.8~1.25배 · 오늘 반 전체가 많이 판 물건은 값이 내려가요 (최대 절반까지) */
function mktSold_() { try { return JSON.parse(props_().getProperty('mkt:' + todayStr_()) || '{}') || {}; } catch (e) { return {}; } }
/* 💹 개인별로 같은 물건을 팔수록 값이 내려가요: 100% → 80% → 60% → 40% → 20% → 6번째부터 0원 (하나가 먹어요) */
const SELL_STEPS_ = [1, 0.8, 0.6, 0.4, 0.2];
function priceOf_(id, k) {
  const it = gatherItem_(id); if (!it || !it.base) return 0;
  const step = SELL_STEPS_[k || 0]; if (step == null) return 0;
  const day = 0.8 + hashF_(todayStr_() + id) * 0.45;
  return Math.max(1, Math.round(it.base * day * step));
}
function marketView_(name) {
  const out = {};
  Object.keys(GATHER_).forEach(function (g) { if (!GATHER_[g].shop) return; GATHER_[g].items.forEach(function (it) { const k = name ? dayCount_('ps:' + name + ':' + it[0]) : 0; out[it[0]] = { p: priceOf_(it[0], k), base: it[4], full: priceOf_(it[0], 0), name: it[1], ic: it[2], rar: it[3], g: g, mine: k }; }); });
  return out;
}
/* 🏦 냥냥 은행: 하루 1% 이자 (100코인부터 1코인씩) · 한 번에 최대 30일치 */
const BANK_RATE_ = 0.005, BANK_CAP_ = 500;   // 🏦 하루 0.5% · 이자는 500코인까지만 붙어요
function bankOf_(name) {
  let b = {}; try { b = JSON.parse(props_().getProperty('bank:' + name) || '{}') || {}; } catch (e) {}
  b.a = Number(b.a) || 0; const today = todayStr_();
  if (!b.d) b.d = today;
  const days = Math.min(30, Math.max(0, Math.round((new Date(today + 'T00:00:00') - new Date(b.d + 'T00:00:00')) / 86400000)));
  let gain = 0; for (let i = 0; i < days; i++) { const g = Math.floor(Math.min(b.a, BANK_CAP_) * BANK_RATE_); b.a += g; gain += g; }
  if (days) { b.d = today; props_().setProperty('bank:' + name, JSON.stringify(b)); }
  b.gain = gain; return b;
}
/* 🍀 길에서 동전 줍기 (15분마다 어딘가에 반짝) · 🎁 숲속 보물상자 (일주일에 한 번) */
const FIND_MAPS_ = { out: [[200, 900], [1500, 960], [1000, 960], [120, 640]], west: [[700, 950], [1450, 700], [560, 300]], east: [[700, 980], [1000, 420], [140, 300]], south: [[300, 650], [1300, 650], [800, 960]], mall: [[200, 820], [1400, 820], [800, 640]], alley: [[700, 960], [1200, 960], [400, 960]] };
function findsNow_() {
  const out = [], w = Math.floor(Date.now() / 900000), maps = Object.keys(FIND_MAPS_);
  [w, w - 1].forEach(function (k) {
    if (hashF_('spark' + k) > 0.75) return;
    const mp = maps[Math.floor(hashF_('sm' + k) * maps.length)], pts = FIND_MAPS_[mp], pt = pts[Math.floor(hashF_('sp' + k) * pts.length)];
    const id = 'sp' + k; if (props_().getProperty('found:' + id)) return;
    out.push({ id: id, map: mp, x: pt[0], y: pt[1], kind: 'coin' });
  });
  const wk = missionWeek_(), cid = 'ch' + wk.replace(/-/g, '');
  if (!props_().getProperty('found:' + cid)) { const pts = [[1500, 960], [120, 980], [980, 300], [1560, 520]], pt = pts[Math.floor(hashF_(cid) * pts.length)]; out.push({ id: cid, map: 'east', x: pt[0], y: pt[1], kind: 'chest' }); }
  return out;
}
/* ⏳ 채집터 줄 서기 · 양보: 줄이 생기면 5분 넘게 앉은 친구 중 오늘 많이 한 친구부터 30초 뒤 양보 */
const GQ_FRESH_ = 90000, GQ_SIT_ = 300000, GQ_WARN_ = 30000;
function gqOf_(o) { const now = Date.now(); return (cacheGet_('gq:' + o, []) || []).filter(function (x) { return now - x.ts < GQ_FRESH_; }); }
function gqSet_(o, list) { cachePut_('gq:' + o, list); }
/* 💰 마을 코인 하루 상한 (판매 · 분수 동전 · 줍기 · 보물상자 · 소원 별 합쳐서): 넘기는 마지막 한 번은 제값, 그다음부터 0 */
function vcoinFull_(name) { if (isTeacherName_(name)) return false; const cap = lim_('vcoin', name); return cap < 0 || (cap > 0 && dayCount_('vc:' + name) >= cap); }
function vcoinTake_(name, amt) {
  if (isTeacherName_(name) || !(amt > 0)) return amt;
  const cap = lim_('vcoin', name); if (cap < 0) return 0; if (cap === 0) return amt;
  if (dayCount_('vc:' + name) >= cap) return 0;
  dayCount_('vc:' + name, amt); return amt;
}
function vcoinLeft_(name) { const cap = lim_('vcoin', name); return cap > 0 ? Math.max(0, cap - dayCount_('vc:' + name)) : -1; }
function gsOf_(name) { try { return JSON.parse(props_().getProperty('gs:' + name) || 'null'); } catch (e) { return null; } }
function studentGather_(name, body) {
  const cfg = chatCfg_(), T = isTeacherName_(name), op = body.op, ds = todayStr_();
  if (!T && !villageOpen_(cfg)) return { ok: true, error: 'closed' };
  if (!T && CLASS_OPS_.indexOf(op) >= 0) {        // 🚨 수업 시간 · 압수된 날
    if (banOf_(name)) return { ok: true, error: 'banned' };
    const map0 = readRows_().map;
    if (inClass_(map0)) { const lk = lightLock_(10000); let cut; try { cut = confiscate_(name, map0, false); } finally { lk.releaseLock(); } return { ok: true, error: 'confiscated', cut: cut }; }
  }
  const lock = lightLock_(10000);
  try {
    let error = '', res = {};
    if (op === 'gather') {
      const g = Object.keys(GATHER_).filter(function (k) { return (GATHER_[k].spots || [GATHER_[k].spot]).indexOf(String(body.o || '')) >= 0; })[0], lm = lim_('gather', name), gap = lim_('gatherGap', name) || 3;
      const last = Number(props_().getProperty('gl:' + name) || 0), cnt = dayCount_('gc:' + name);
      const ecap = lim_('gatherExp', name), eGot = dayCount_('ge:' + name);
      const here = (cacheGet_('v:pos', {}) || {})[name];
      const o = String(body.o || ''), now = Date.now();
      let gs = gsOf_(name); if (!gs || gs.o !== o || now - (gs.last || 0) > 300000) gs = { o: o, n: 0, t0: now, last: now };
      let rest = null; try { rest = JSON.parse(props_().getProperty('gr:' + name) || 'null'); } catch (e) {}
      // ⏳ 줄 선 친구가 있으면 양보할 사람 고르기 (5분 넘게 앉은 친구 중 오늘 많이 한 친구)
      let yieldNow = false, warn = false;
      if (!T && g) {
        const sitters = (function () { const pos = cacheGet_('v:pos', {}) || {}; return Object.keys(pos).filter(function (n) { const q = pos[n]; return q && q.s === o && now - q.ts < 600000; }); })();
        const q = gqOf_(o).filter(function (x) { return x.n !== name && sitters.indexOf(x.n) < 0; });
        if (q.length) {
          const cand = sitters.filter(function (n) { const s0 = gsOf_(n); return s0 && s0.o === o && now - s0.t0 >= GQ_SIT_; }).sort(function (a, b) { return dayCount_('gc:' + b) - dayCount_('gc:' + a); });
          if (cand[0] === name) { const w = Number(props_().getProperty('gw:' + name) || 0); if (w && now - w >= GQ_WARN_) yieldNow = true; else { if (!w) props_().setProperty('gw:' + name, String(now)); warn = true; } }
        } else props_().deleteProperty('gw:' + name);
      }
      if (!g) error = 'bad';
      else if (!T && (!here || here.s !== String(body.o))) error = 'seat';   // 그 자리에 앉아 있어야 해요
      else if (yieldNow) { error = 'yield'; props_().deleteProperty('gw:' + name); props_().deleteProperty('gs:' + name); }
      else if (rest && rest.o === o && now < rest.until) { error = 'rest'; res.restLeft = Math.ceil((rest.until - now) / 1000); }
      else if (lm < 0) error = 'blocked';
      else if (lm > 0 && cnt >= lm) error = 'limit';
      else if (Date.now() - last < (gap - 3) * 1000) error = 'slow';
      else {
        const lucky = props_().getProperty('gb:' + name) === '1'; if (lucky) props_().deleteProperty('gb:' + name);   // 🍀 양보 보너스: 희귀 이상 확률 2배
        const odds = lucky ? [1 - 2 * (1 - GATHER_ODDS_[0]), GATHER_ODDS_[1] * 2, GATHER_ODDS_[2] * 2, GATHER_ODDS_[3] * 2] : GATHER_ODDS_;
        const roll = Math.random(); let rar = 0, acc = 0; for (let i = 0; i < odds.length; i++) { acc += odds[i]; if (roll < acc) { rar = i; break; } rar = i; }
        let pool = GATHER_[g].items.filter(function (it) { return it[3] === rar; }); if (!pool.length) pool = GATHER_[g].items.filter(function (it) { return it[3] === 0; });
        const it = pool[Math.floor(Math.random() * pool.length)];
        let exp = GATHER_EXP_[it[3]] || 2; if (ecap > 0) exp = Math.max(0, Math.min(exp, ecap - eGot));
        props_().setProperty('gl:' + name, String(Date.now())); dayCount_('gc:' + name, 1); if (exp) dayCount_('ge:' + name, exp);
        if (exp && !T) expQueue_(name, exp, '채집: ' + it[1]);
        let coins = 0, res0cap = false;
        if (g === 'coin') { coins = vcoinTake_(name, it[4]); if (!coins) res0cap = true; if (coins && !T) addCoin_(name, coins, '분수 동전: ' + it[1], '채집', '', []); }
        else { const b = bagOf_(name); b.items[it[0]] = (b.items[it[0]] || 0) + 1; b.dex[it[0]] = 1; props_().setProperty('bag:' + name, JSON.stringify(b)); }
        if (it[3] >= 2) addNews_(name, 'gather:' + it[1]);
        res = { item: { id: it[0], name: it[1], ic: it[2], rar: it[3] }, g: g, verb: GATHER_[g].verb, exp: exp, coins: coins, count: cnt + 1, left: lm > 0 ? lm - cnt - 1 : -1, gap: gap, warn: warn, lucky: lucky, vcap: res0cap, expCap: ecap > 0 && !exp };
        gqSet_(o, gqOf_(o).filter(function (x) { return x.n !== name; }));
        // 😪 지침: 한 자리에서 N번 연속하면 M분 쉬어야 해요 (다른 지도 채집터는 바로 OK)
        const run = lim_('gatherRun', name), restM = lim_('gatherRest', name) || 3;
        gs.n += 1; gs.last = now;
        if (run > 0 && gs.n >= run) { props_().setProperty('gr:' + name, JSON.stringify({ o: o, until: now + restM * 60000 })); props_().deleteProperty('gs:' + name); res.tired = restM; }
        else props_().setProperty('gs:' + name, JSON.stringify(gs));
        res.run = { n: gs.n, max: run };
      }
    } else if (op === 'gqueue') {                  // ⏳ 줄 서기 (90초마다 다시 서야 해요) · leave: 그만 기다리기
      const o = String(body.o || ''); let q = gqOf_(o).filter(function (x) { return x.n !== name; });
      if (!body.leave && Object.keys(GATHER_).some(function (k) { return (GATHER_[k].spots || [GATHER_[k].spot]).indexOf(o) >= 0; })) { const old = gqOf_(o).filter(function (x) { return x.n === name; })[0]; q.push({ n: name, ts: Date.now(), at: old ? old.at : Date.now() }); q.sort(function (a, b) { return a.at - b.at; }); }
      gqSet_(o, q); res = { queue: q.map(function (x) { return x.n; }).indexOf(name) + 1 };
    } else if (op === 'sell') {                    // 🏪 시장에 팔기 (그 가게가 사는 것만)
      const shop = String(body.shop || ''), id = String(body.item || ''), n = Math.max(1, Math.min(99, Math.floor(Number(body.n) || 1)));
      const it = gatherItem_(id), b = bagOf_(name), lm = lim_('sell', name), cnt = dayCount_('sc:' + name);
      if (!it || !SHOP_BUYS_[shop] || SHOP_BUYS_[shop].indexOf(it.g) < 0) error = 'bad';
      else if (lm < 0) error = 'blocked';
      else if (lm > 0 && cnt >= lm) error = 'limit';
      else if ((b.items[id] || 0) < n) error = 'noitem';
      else {
        const k0 = dayCount_('ps:' + name + ':' + id); let total = 0, eaten = 0;
        for (let i = 0; i < n; i++) { const p0 = priceOf_(id, k0 + i); total += p0; if (!p0) eaten++; }
        const scap = T ? 0 : lim_('vcoin', name);   // 💰 마을 코인 하루 한도 (판매 · 분수 · 줍기 · 소원 합쳐서)
        if (total > 0 && vcoinFull_(name)) { error = 'sellcap'; res.sellCap = scap; }
        else {
        total = vcoinTake_(name, total); const capped = vcoinFull_(name) ? 1 : 0;
        dayCount_('ps:' + name + ':' + id, n);
        b.items[id] -= n; if (!b.items[id]) delete b.items[id]; props_().setProperty('bag:' + name, JSON.stringify(b));
        dayCount_('sc:' + name, 1);
        if (!T && total) addCoin_(name, total, '판매: ' + it.name + ' ×' + (n - eaten), '판매', '', []);
        res = { sold: { name: it.name, n: n, coins: total, eaten: eaten, capped: capped, cap: scap, left: vcoinLeft_(name) } };
        }
      }
    } else if (op === 'sellFurn') {                // 🔁 중고 장터: 안 쓰는 가구를 반값에
      const map = readRows_().map, eco = economy_(map), inv = (map.inv || {})[name] || {}, f = findFurn_(eco, String(body.item || ''));
      const placed = (((inv.room || {}).items) || []).filter(function (x) { return x[0] === (f && f.id); }).length, have = ((inv.furn || {})[f && f.id] || 0);
      if (!f || f.kind !== 'furn' || !(f.price > 0)) error = 'bad';
      else if (have - placed < 1) error = 'placed';
      else {
        const db = readRows_(); const iv = db.map.inv[name]; iv.furn[f.id] = have - 1; if (!iv.furn[f.id]) delete iv.furn[f.id]; writeRows_(db, ['inv']); cacheDrop_(['room:' + name]);
        const c = Math.floor(f.price / 2); if (!T) addCoin_(name, c, '중고 장터: ' + f.name, '판매', '', []);
        res = { sold: { name: f.name, n: 1, coins: c } };
      }
    } else if (op === 'bank') {                    // 🏦 맡기기 · 찾기
      const b = bankOf_(name), amt = Math.floor(Number(body.amt) || 0);
      if (!(amt > 0)) error = 'bad';
      else if (body.dep) { const rows = readCoins_(); if (balanceOf_(rows, name) < amt && !T) error = 'poor'; else { if (!T) addCoin_(name, -amt, '은행에 맡기기', '은행', '', rows); b.a += amt; } }
      else { if (b.a < amt) error = 'poor'; else { b.a -= amt; if (!T) addCoin_(name, amt, '은행에서 찾기', '은행', '', []); } }
      if (!error) { b.d = ds; props_().setProperty('bank:' + name, JSON.stringify({ a: b.a, d: b.d })); }
    } else if (op === 'wish') {                    // 🌟 소원 별: 하루 한 번 0~10코인
      if (props_().getProperty('wish:' + name + ':' + ds)) error = 'done';
      else {
        const r = Math.random(), c0 = r < 0.3 ? 0 : r < 0.75 ? 1 + Math.floor(Math.random() * 3) : r < 0.95 ? 4 + Math.floor(Math.random() * 4) : 8 + Math.floor(Math.random() * 3);
        const c = vcoinTake_(name, c0); props_().setProperty('wish:' + name + ':' + ds, String(c)); if (c && !T) addCoin_(name, c, '소원 별', '우연', '', []);
        res = { wish: c, vcap: c0 > 0 && !c };
      }
    } else if (op === 'find') {                    // ✨ 반짝이는 동전 · 🎁 보물상자 (먼저 누른 친구만)
      const id = String(body.id || ''), f = findsNow_().filter(function (x) { return x.id === id; })[0], lm = lim_('find', name), cnt = dayCount_('fc:' + name);
      if (!f) error = 'gone';
      else if (lm < 0) error = 'blocked';
      else if (lm > 0 && cnt >= lm) error = 'limit';
      else {
        props_().setProperty('found:' + id, name); dayCount_('fc:' + name, 1);
        const c = vcoinTake_(name, f.kind === 'chest' ? 20 + Math.floor(Math.random() * 31) : 1 + Math.floor(Math.random() * 3));
        if (!T && c) addCoin_(name, c, f.kind === 'chest' ? '숲속 보물상자' : '길에서 주운 동전', '우연', '', []);
        if (f.kind === 'chest') addNews_(name, 'chest');
        res = { found: { kind: f.kind, coins: c, vcap: !c } };
      }
    }
    const b = bagOf_(name), bk = bankOf_(name);
    return Object.assign({ ok: true, error: error, bag: b.items, dex: b.dex, market: marketView_(name), bank: { a: bk.a, gain: bk.gain, rate: BANK_RATE_, cap: BANK_CAP_ }, wished: props_().getProperty('wish:' + name + ':' + ds) != null,
      banned: banOf_(name), gathered: dayCount_('gc:' + name), gatherLeft: (function () { const l = lim_('gather', name); return l < 0 ? 0 : l === 0 ? -1 : Math.max(0, l - dayCount_('gc:' + name)); })(), gap: lim_('gatherGap', name) || 3, finds: findsNow_(), vcoin: { got: dayCount_('vc:' + name), cap: lim_('vcoin', name) } }, res);
  } finally { lock.releaseLock(); }
}
/* 🚨 수업 시간 압수: 시간표의 'N교시' 시간(점심 제외)에 채집 · 팔기 등을 하면 경고 없이
 *   ① 가방 전부 압수 ② 오늘 수업 시간에 얻은 코인 · EXP 되돌리기 ③ 오늘 채집 · 낚시 · 팔기 금지
 *   풀려면 관리자(마스터) 또는 부관리자 비밀번호가 필요해요 */
const CLASS_OPS_ = ['gather', 'gqueue', 'sell', 'sellFurn', 'find', 'wish'];
function classPeriods_(map) {
  const tt = ((map || readRows_().map).config || {}).timetable || {}, times = Array.isArray(tt.times) ? tt.times : [], subj = tt.subj || {};
  const dow = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'u')); if (dow > 5) return [];
  const sj = subj[dow] || []; let pi = -1; const out = [];
  times.forEach(function (x) { if (/점심|lunch/i.test(x.name || '')) return; pi++; if (sj.length && pi >= sj.length) return; out.push([hmMin_(x.start), hmMin_(x.end)]); });
  return out;
}
function inClass_(map, hm) { const m = hmMin_(hm || Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm')); return classPeriods_(map).some(function (p) { return m >= p[0] && m < p[1]; }); }
function banOf_(name) { return props_().getProperty('ban:' + name + ':' + todayStr_()) === '1'; }
/* 오늘 수업 시간에 얻은 것 되돌리기 (dry = 미리 세기만) */
function confiscate_(name, map, dry) {
  const ds = todayStr_(), rows = readCoins_(), cut = { coins: 0, exp: 0, items: 0 };
  rows.forEach(function (r) { if (r.name !== name || String(r.t).slice(0, 10) !== ds || ['채집', '판매', '우연'].indexOf(r.kind) < 0 || r.amt <= 0) return; if (inClass_(map, String(r.t).slice(11, 16))) cut.coins += r.amt; });
  (((map['day:' + ds] || {}).bonus) || []).forEach(function (b) { if (b.who === name && /^채집/.test(b.item || '') && b.t && inClass_(map, b.t)) cut.exp += Number(b.exp) || 0; });
  const XL = dry ? null : xqLock_();
  try {
  let q = expqRead_();
  const keep = q.filter(function (x) { const hm = Utilities.formatDate(new Date(x.ts), 'Asia/Seoul', 'HH:mm'); const hit = x.n === name && /^채집/.test(x.why || '') && Utilities.formatDate(new Date(x.ts), 'Asia/Seoul', 'yyyy-MM-dd') === ds && inClass_(map, hm) && !x.lease; if (hit) cut.expq = (cut.expq || 0) + (Number(x.exp) || 0); return !hit; });
  // 이미 오늘 압수한 만큼은 빼요 (다시 '압수 찾기'를 눌러도 두 번 빼앗지 않게)
  const prevC = rows.reduce(function (a, r) { return a + (r.name === name && String(r.t).slice(0, 10) === ds && r.kind === '압수' && r.amt < 0 ? -r.amt : 0); }, 0);
  let prevE = (((map['day:' + ds] || {}).bonus) || []).reduce(function (a, b0) { return a + (b0.who === name && /^🚨 압수/.test(b0.item || '') && Number(b0.exp) < 0 ? -Number(b0.exp) : 0); }, 0);
  q.forEach(function (x) { if (x.n === name && /^🚨 압수/.test(x.why || '') && Number(x.exp) < 0 && Utilities.formatDate(new Date(x.ts), 'Asia/Seoul', 'yyyy-MM-dd') === ds) prevE += -Number(x.exp); });
  cut.coins = Math.max(0, cut.coins - prevC); cut.exp = Math.max(0, cut.exp - prevE);
  const b = bagOf_(name); cut.items = Object.keys(b.items).reduce(function (a, k) { return a + b.items[k]; }, 0);
  if (dry) return cut;
  if (q.length !== keep.length) expqWrite_(keep);
  if (cut.coins) addCoin_(name, -cut.coins, '🚨 압수: 수업 시간에 얻은 코인', '압수', 'cf:' + name + ':' + ds + ':' + Date.now(), rows);
  if (cut.exp) expQueue_(name, -cut.exp, '🚨 압수: 수업 시간 채집 EXP');
  b.items = {}; props_().setProperty('bag:' + name, JSON.stringify(b));
  props_().setProperty('ban:' + name + ':' + ds, '1');
  let log = []; try { log = JSON.parse(props_().getProperty('banlog:' + ds) || '[]'); } catch (e) {}
  log.push({ n: name, at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm'), coins: cut.coins, exp: cut.exp + (cut.expq || 0), items: cut.items }); props_().setProperty('banlog:' + ds, JSON.stringify(log.slice(-100)));
  return cut;
  } finally { if (XL) XL.releaseLock(); }
}
/* 👑 오늘 수업 시간에 채집 · 팔기 한 학생 전부 찾아서 압수 (dry = 미리 보기) */
function classSweep_(dry) {
  const map = readRows_().map, ds = todayStr_(), rows = readCoins_(), who = {};
  rows.forEach(function (r) { if (String(r.t).slice(0, 10) === ds && ['채집', '판매', '우연'].indexOf(r.kind) >= 0 && r.amt > 0 && inClass_(map, String(r.t).slice(11, 16))) who[r.name] = 1; });
  (((map['day:' + ds] || {}).bonus) || []).forEach(function (b) { if (/^채집/.test(b.item || '') && b.t && inClass_(map, b.t)) who[b.who] = 1; });
  const q = expqRead_();
  q.forEach(function (x) { if (/^채집/.test(x.why || '') && Utilities.formatDate(new Date(x.ts), 'Asia/Seoul', 'yyyy-MM-dd') === ds && inClass_(map, Utilities.formatDate(new Date(x.ts), 'Asia/Seoul', 'HH:mm'))) who[x.n] = 1; });
  const out = Object.keys(who).filter(function (n) { return !isTeacherName_(n); }).map(function (n) { return Object.assign({ name: n }, confiscate_(n, map, dry)); });
  return { ok: true, dry: dry, list: out, periods: classPeriods_(map) };
}
function unban_(name, code, map) {
  const cf = (map.config || {}), c = String(code || '');
  if (!c || !((cf.adminPin && c === String(cf.adminPin)) || (cf.subPin && c === String(cf.subPin)))) return { ok: true, error: 'wrong' };
  props_().deleteProperty('ban:' + name + ':' + todayStr_());
  return { ok: true };
}
/* 👑 선생님: 오늘 채집 · 판매 현황 */
function gatherStats_(map) {
  return kidNames_(map).map(function (n) { const b = bagOf_(n), bk = bankOf_(n); return { name: n, ban: banOf_(n), gc: dayCount_('gc:' + n), ge: dayCount_('ge:' + n), sc: dayCount_('sc:' + n), fc: dayCount_('fc:' + n), items: Object.keys(b.items).reduce(function (s, k) { return s + b.items[k]; }, 0), dex: Object.keys(b.dex).length, bank: bk.a }; });
}
function villageExp_(name) {
  if (isTeacherName_(name)) return 0;
  const k = 'vx:' + name + ':' + todayStr_(), n = Number(props_().getProperty(k) || 0) + 1; props_().setProperty(k, String(n));
  const cap = lim_('vexp', name, VEXP_MAX_); if (cap < 0) return 0;
  if (n % VEXP_EVERY_ === 0 && (cap === 0 || (n / VEXP_EVERY_) * VEXP_GAIN_ <= cap)) { expQueue_(name, VEXP_GAIN_, '🏘️ 마을 활동'); return VEXP_GAIN_; }
  return 0;
}
function studentVillage_(name, body) {
  const cfg = chatCfg_(), T = isTeacherName_(name);
  if (!T && !villageOpen_(cfg)) return { ok: true, error: 'closed' };
  const lock = lightLock_(10000);
  try {
    if (body.op === 'act') {                     // 🎣 츄르 뽑기·낚시·마시멜로 같은 마을 놀이는 하루 20번
      if (isTeacherName_(name)) return { ok: true, left: 999 };
      const k = 'act:' + name + ':' + todayStr_(), n = Number(props_().getProperty(k) || 0);
      const lm = lim_('act', name, VILLAGE_ACT_DAILY);
      if (lm < 0 || (lm > 0 && n >= lm)) return { ok: true, error: 'actlimit', left: 0 };
      props_().setProperty(k, String(n + 1));
      return { ok: true, left: lm === 0 ? 999 : lm - n - 1 };
    }
    if (body.op === 'move') {
      const x = Math.max(0, Math.min(1600, Math.round(Number(body.x) || 0))), y = Math.max(0, Math.min(1000, Math.round(Number(body.y) || 0)));
      let sc = String(body.sc || 'out');
      if (!/^(out|west|east|south|mall|alley|hall|arcade|hana|eng|cafe|house:.{1,20})$/.test(sc)) sc = 'out';
      const pos = cacheGet_('v:pos', {}), now = Date.now();
      const p = { x: x, y: y, sc: sc, ts: now };
      const sit = String(body.s || ''), seat = Math.floor(Number(body.t));
      if (sit) {
        const cap = (SEAT_CAP[sc] || {})[sit];
        if (!cap || !(seat >= 0 && seat < cap)) return { ok: true, error: 'bad' };
        const taken = Object.keys(pos).some(function (n) { const q = pos[n]; return n !== name && q && q.sc === sc && q.s === sit && q.t === seat && now - q.ts < 600000; });
        if (taken) return { ok: true, error: 'full' };
        p.s = sit; p.t = seat;
        if (body.a) p.a = String(body.a).slice(0, 12);
      }
      Object.keys(pos).forEach(function (n) { if (now - pos[n].ts > 3600000 || !pos[n].sc) delete pos[n]; });   // 오래된 자리 정리
      pos[name] = p; cachePut_('v:pos', pos);
    } else {
      if (!T && (cfg.muted || []).indexOf(name) >= 0) return { ok: true, error: 'muted' };
      if (!T && hallMuted_(name)) return { ok: true, error: 'hallmute' };
      const e = String(body.e || '');
      if (EMOTES.indexOf(e) < 0) return { ok: true, error: 'bad' };
      const last = Number(props_().getProperty('emoLast:' + name) || 0);
      if (!T && Date.now() - last < 1500) return { ok: true, error: 'slow' };
      props_().setProperty('emoLast:' + name, String(Date.now()));
      cachePush_('v:emo', { n: name, e: e, ts: Date.now() }, 40);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------------- 🏘️ 마을: 모둠 자리 · 집 · 하나 · 확성기 ---------------- */
/* 🎤 학급회의 진행자(회장석·부회장석)는 회의실 친구의 말을 잠깐 막을 수 있어요 (30분 · 회의실 안에서만) */
function chairOf_(name) {
  const p = cacheGet_('v:pos', {})[name];
  return !!(p && p.sc === 'hall' && (p.s === 'PRES' || p.s === 'VICE') && Date.now() - p.ts < 600000);
}
function hallMuteList_() { const now = Date.now(), m = cacheGet_('hall:mute', {}); Object.keys(m).forEach(function (k) { if (m[k] < now) delete m[k]; }); return m; }
function hallMuted_(name) {
  const m = hallMuteList_(); if (!m[name]) return false;
  const p = cacheGet_('v:pos', {})[name];
  return !!(p && p.sc === 'hall' && Date.now() - p.ts < 600000);
}
function hallMute_(name, body) {
  if (!chairOf_(name) && !isTeacherName_(name)) return { ok: true, error: 'notchair' };
  const m = hallMuteList_(), who = String(body.who || '');
  if (who && who !== name) { if (body.on) m[who] = Date.now() + 1800000; else delete m[who]; }
  cachePut_('hall:mute', m);
  return { ok: true, muted: Object.keys(m) };
}
function myTable_(name) {
  const p = cacheGet_('v:pos', {})[name];
  return (p && p.sc === 'hall' && p.s && Date.now() - p.ts < 600000) ? p.s : '';
}
function todayList_(key) {
  const ds = todayStr_();
  try { return JSON.parse(props_().getProperty(key) || '[]').filter(function (x) { return x.ds === ds; }); } catch (e) { return []; }
}
function butlerToday_() {
  try { const b = JSON.parse(props_().getProperty('butler') || 'null'); return b && b.ds === todayStr_() ? b.n : ''; } catch (e) { return ''; }
}
/* ✨📢 마을 공지 설정 (선생님): 새로 꾸몄어요 · 확성기 켜기/끄기와 떠 있는 시간(분) */
/* ⚙️ 학생 화면 설정 (학생 화면 👑 관리 → 학생 화면 설정에서 시내쌤이 바꿔요 · 출석부 설정과 따로 저장) */
const NEWS_GROUPS_ = { look: [], play: ['drink', 'fish', 'churu', 'camp', 'swing', 'slide', 'nap', 'boat', 'surf', 'climb', 'yarn', 'scratch', 'sunbath', 'build', 'hide', 'photo'], eng: ['eng'], hana: ['hana'], house: ['house'], idea: ['idea'] };
function stuCfg_() {
  const P = props_(); let s = null;
  try { s = JSON.parse(P.getProperty('stuCfg') || 'null'); } catch (e) {}
  if (!s) {      // 처음 한 번: 예전 설정(출석부 설정에 있던 값)을 옮겨 와요
    let t = {}; try { t = JSON.parse(P.getProperty('tickerCfg') || '{}') || {}; } catch (e) {}
    let cf = {}; try { cf = readRows_().map.config || {}; } catch (e) {}
    s = { news: { on: P.getProperty('newsOn') !== '0', min: Number(t.lookMin) || 60, kinds: { look: t.look !== false, play: true, eng: true, hana: true, house: true, idea: true } },
      mega: { on: t.mega !== false, min: Number(t.megaMin) || 60 },
      closingAt: P.getProperty('closingAt') !== null ? String(P.getProperty('closingAt')) : String(cf.closingAt === undefined ? '15:00' : (cf.closingAt || '')),
      guideVer: String(cf.guideVer || ''), guideNotes: String(cf.guideNotes || '') };
    try { P.setProperty('stuCfg', JSON.stringify(s)); } catch (e) {}
  }
  s.news = Object.assign({ on: true, min: 60 }, s.news || {}); s.news.kinds = Object.assign({ look: true, play: true, eng: true, hana: true, house: true, idea: true }, s.news.kinds || {});
  s.mega = Object.assign({ on: true, min: 60 }, s.mega || {});
  s.askOpen = s.plazaOpen !== false;   // 💬 우리 반 광장 (기본: 열림 · 선생님이 끌 수 있어요)
  return s;
}
function stuCfgSet_(d) {
  const s = stuCfg_(), n = d || {}, num = function (v, def) { v = Math.round(Number(v)); return v >= 1 && v <= 1440 ? v : def; };
  if (n.news) { s.news.on = !!n.news.on; s.news.min = num(n.news.min, s.news.min); Object.keys(s.news.kinds).forEach(function (k) { if (n.news.kinds && k in n.news.kinds) s.news.kinds[k] = !!n.news.kinds[k]; }); }
  if (n.mega) { s.mega.on = !!n.mega.on; s.mega.min = num(n.mega.min, s.mega.min); }
  if (typeof n.closingAt === 'string') s.closingAt = /^\d\d:\d\d$/.test(n.closingAt) ? n.closingAt : '';
  if (typeof n.guideVer === 'string') s.guideVer = n.guideVer.slice(0, 12);
  if (typeof n.guideNotes === 'string') s.guideNotes = n.guideNotes.slice(0, 1500);
  if ('askOpen' in n) s.plazaOpen = !!n.askOpen;
  props_().setProperty('stuCfg', JSON.stringify(s)); bump_();
  return s;
}
function tickerCfg_() { const s = stuCfg_(); return { look: s.news.on && s.news.kinds.look, lookMin: s.news.min, mega: s.mega.on, megaMin: s.mega.min }; }
/* 🏘️ 마을 소식: 물 마시기 · 시험 통과 같은 소소한 일 (캐시 · 3시간) */
const NEWS_KINDS_ = ['drink', 'fish', 'churu', 'camp', 'swing', 'slide', 'nap', 'boat', 'surf', 'climb', 'yarn', 'scratch', 'sunbath', 'build', 'hide', 'photo', 'eng', 'hana', 'house', 'idea'];
function addNews_(name, k) {
  if (NEWS_KINDS_.indexOf(k) < 0 || isTeacherName_(name)) return;
  try {
    const c = cache_(), now = Date.now(); let list = JSON.parse(c.get('news') || '[]');
    if (list.some(function (x) { return x.n === name && x.k === k && now - x.ts < 600000; })) return;   // 같은 일은 10분에 한 번만
    list.push({ ts: now, n: name, k: k }); list = list.filter(function (x) { return now - x.ts < 10800000; }).slice(-40);
    c.put('news', JSON.stringify(list), 21600);
  } catch (e) {}
}
function newsList_() { try { return JSON.parse(cache_().get('news') || '[]'); } catch (e) { return []; } }
function megaList_() {
  const now = Date.now(), cut = now - (Number(stuCfg_().mega.min) || 60) * 60000;
  try { return JSON.parse(props_().getProperty('mega') || '[]').filter(function (m) { return m.until ? m.until > now : m.ts > cut; }); } catch (e) { return []; }
}
function houseReady_(inv, id) {
  const i = HOUSE_ORDER.indexOf(id);
  if (i <= 0) return true;
  return i === 1 || (inv.houses || []).indexOf(HOUSE_ORDER[i - 1]) >= 0;
}
function findFurn_(eco, id) {
  const lists = [['furn', eco.furn || []], ['wall', eco.walls || []], ['floor', eco.floors || []]];
  for (let i = 0; i < lists.length; i++) {
    const f = lists[i][1].filter(function (x) { return x.id === id; })[0];
    if (f) return Object.assign({ kind: lists[i][0] }, f);
  }
  return null;
}
const ROOM_SIZE = { h_box: [6, 4], h_tent: [7, 4], h_cabin: [8, 5], h_cottage: [9, 6], h_castle: [11, 7] };
function roomSizeOf_(inv, big) {
  if (big) return [13, 7];                          // 👑 선생님 하늘 궁전은 넓어요
  let best = 'h_box';
  (inv.houses || []).forEach(function (h) { if (HOUSE_ORDER.indexOf(h) > HOUSE_ORDER.indexOf(best)) best = h; });
  return ROOM_SIZE[best];
}
function cleanRoom_(room, eco, inv, lv) {
  const size = roomSizeOf_(inv, lv >= 99), out = { wall: '', floor: '', items: [] }, used = {};
  const okSkin = function (id, list) {
    if (!id) return true;
    const f = (list || []).filter(function (x) { return x.id === id; })[0];
    if (!f) return false;
    if (lv >= 99) return true;                       // 👑 선생님은 모든 벽지·바닥
    return f.price > 0 ? (inv.skins || []).indexOf(id) >= 0 : (f.lv || 1) <= lv;
  };
  if (!okSkin(room.wall, eco.walls)) return { error: 'locked' };
  if (!okSkin(room.floor, eco.floors)) return { error: 'locked' };
  out.wall = String(room.wall || ''); out.floor = String(room.floor || '');
  const items = Array.isArray(room.items) ? room.items.slice(0, 30) : [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i], f = (eco.furn || []).filter(function (x) { return x.id === String(it[0]); })[0];
    const x = Math.floor(Number(it[1])), y = Math.floor(Number(it[2]));
    if (!f || !(x >= 0 && x < size[0] && y >= 0 && y < size[1])) return { error: 'bad' };
    if (f.price > 0) { used[f.id] = (used[f.id] || 0) + 1; if (used[f.id] > ((inv.furn || {})[f.id] || 0) && lv < 99) return { error: 'locked' }; }
    else if ((f.lv || 1) > lv) return { error: 'locked' };
    out.items.push([f.id, x, y, it[3] ? 1 : 0]);
  }
  return { room: out };
}
function roomState_(owner) {
  const hit = cacheGet_('room:' + owner, null);
  if (hit) return hit;
  const map = readRows_().map, inv = (map.inv || {})[owner] || {};
  const st = { ok: true, owner: owner, house: inv.house || 'h_box', houses: inv.houses || [], size: roomSizeOf_(inv, isTeacherName_(owner)), room: inv.room || null };
  cachePut_('room:' + owner, st);
  return st;
}
function hanaLook_() { try { return JSON.parse(props_().getProperty('hanaLook') || '{}'); } catch (e) { return {}; } }
function hanaOf_(name) { try { return JSON.parse(props_().getProperty('hana:' + name) || '{}'); } catch (e) { return {}; } }
function hanaRank_() {
  const all = props_().getProperties(), out = [];
  Object.keys(all).forEach(function (k) { if (k.indexOf('hana:') === 0 && !isTeacherName_(k.slice(5))) { try { out.push({ n: k.slice(5), p: JSON.parse(all[k]).p || 0 }); } catch (e) {} } });   // 👑 선생님은 순위에서 빠져요
  return out.sort(function (a, b) { return b.p - a.p; }).slice(0, 5);
}
function hanaLvOf_(p) { let lv = 0; HANA_LV.forEach(function (t, i) { if (p >= t) lv = i; }); return lv; }
// 🐱 하나와 놀기 · 하나 꾸미기 (Lv.5 이상)
function studentHana_(name, body) {
  const T = isTeacherName_(name), ds = todayStr_();
  const lock = lightLock_(10000);   // 하나는 출석부 데이터를 쓰지 않아요 (코인은 시트 줄 추가)
  try {
    const map = readRows_().map, eco = economy_(map), hana = eco.hana || {};
    const st = hanaOf_(name); st.p = st.p || 0; if (st.d !== ds) { st.d = ds; st.c = {}; }
    let error = '', gained = 0, line = '', gift = 0, vexpGot = 0;
    if (body.op === 'hana' && body.act) {
      const a = (hana.acts || []).filter(function (x) { return x.id === body.act; })[0];
      if (!a) error = 'bad';
      else if (hanaLvOf_(st.p) < (a.need || 0) && !T) error = 'locked';
      else if ((st.c[a.id] || 0) >= (a.day || 1) && !T) error = 'limit';
      else if (!T && (function () { const lm = lim_('hana', name, HANA_DAILY); return lm < 0 || (lm > 0 && Object.keys(st.c).reduce(function (n, k) { return n + (st.c[k] || 0); }, 0) >= lm); })()) error = 'daylimit';
      else {
        if (a.cost && !T) {
          const rows = readCoins_();
          if (balanceOf_(rows, name) < a.cost) error = 'poor';
          else addCoin_(name, -a.cost, '하나: ' + a.name, '하나', '', rows);
        }
        if (!error) {
          st.c[a.id] = (st.c[a.id] || 0) + 1; gained = a.aff || 1;
          if (gained < 0 && a.flip != null && hanaLvOf_(st.p) >= Number(a.flip)) gained = -gained + 1;   // 😽 친해지면 오히려 좋아해요
          st.p = Math.max(0, st.p + gained); if (gained > 0) addNews_(name, 'hana');
          vexpGot = villageExp_(name);
          props_().setProperty('hana:' + name, JSON.stringify(st));
          cachePush_('v:emo', { n: '하나', e: gained > 0 ? '💛' : '💢', ts: Date.now() }, 40);
          if (gained > 0 && !T) {                // 🎁 하나의 선물: 친할수록 자주 · 많이 물어 와요
            const hl = hanaLvOf_(st.p);
            if (Math.random() < 0.03 + 0.03 * hl) { gift = 1 + Math.floor(Math.random() * (2 + hl * 2)); addCoin_(name, gift, '하나의 선물', '우연', '', []); }
          }
        }
      }
    } else if (body.op === 'hanaDress') {
      const lv = (((map.pub || {}).priv || {})[name] || {}).lv || 1;
      const slot = String(body.slot || ''), item = String(body.item || '');
      const it = (hana.items || []).filter(function (x) { return x.id === item; })[0];
      const last = Number(props_().getProperty('hanaDressLast:' + name) || 0);
      const bt = butlerToday_();
      if (bt && bt !== name && !T) error = 'butler';
      else if (!bt && lv < 5 && !T) error = 'lv';
      else if (['head', 'face', 'mouth', 'body'].indexOf(slot) < 0 || (item && (!it || it.slot !== slot))) error = 'bad';
      else if (Date.now() - last < 20000 && !T) error = 'slow';
      else {
        const look = hanaLook_(); look[slot] = item; look.by = name; look.at = Date.now();
        props_().setProperty('hanaLook', JSON.stringify(look)); props_().setProperty('hanaDressLast:' + name, String(Date.now()));
        bump_();
      }
    }
    return { ok: true, error: error, gained: gained, gift: gift, vexp: vexpGot, aff: st.p, lv: hanaLvOf_(st.p), counts: st.c || {}, rank: hanaRank_(), look: hanaLook_(), hanaLeft: (function () { const lm = lim_('hana', name, HANA_DAILY); return lm < 0 ? 0 : lm === 0 ? -1 : Math.max(0, lm - Object.keys(st.c).reduce(function (n, k) { return n + (st.c[k] || 0); }, 0)); })() };
  } finally { lock.releaseLock(); }
}

/* ---------------- 🪪 프로필 (ID 카드) ---------------- */
const PROFILE_FIELDS = { nick: 12, bday: 10, mbti: 4, food: 20, hobby: 20, subject: 12, dream: 20, motto: 40, song: 30 };
function studentProfile_(name, body) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const db = readRows_(), map = db.map, cfg = chatCfg_(), out = {};
    Object.keys(PROFILE_FIELDS).forEach(function (k) { const v = cleanText_((body.data || {})[k], cfg).slice(0, PROFILE_FIELDS[k]); if (v) out[k] = v; });
    map.profiles = map.profiles || {}; map.profiles[name] = out;
    writeRows_(db, ['profiles']); cacheDrop_(['card:' + name]);
    return { ok: true, profile: out };
  } finally { lock.releaseLock(); }
}
/* 👑 선생님 마법 (마을에서 'OO쌤'만): 아무 친구의 집·하나 친밀도·칭호·꾸밈·이사·코인을 바로 바꿔요 */
function studentGod_(name, body) {
  if (!isTeacherName_(name)) return { ok: true, error: 'notteacher' };
  const who = String(body.who || '').trim(); if (!who) return { ok: true, error: 'bad' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const db = readRows_(), map = db.map; map.inv = map.inv || {};
    const inv = map.inv[who] = map.inv[who] || { house: '', houses: [], decor: [] };
    let invDirty = false;
    if (body.house != null) {
      const i = HOUSE_ORDER.indexOf(String(body.house));
      if (i < 0) return { ok: true, error: 'bad' };
      inv.houses = HOUSE_ORDER.slice(1, i + 1); inv.house = i === 0 ? '' : HOUSE_ORDER[i]; invDirty = true;
    }
    if (body.title != null) { inv.title = String(body.title).replace(/[<>]/g, '').trim().slice(0, 8); invDirty = true; }
    if (body.decorClear) { inv.decor = []; invDirty = true; }
    if (body.decorAdd) { const d = String(body.decorAdd); if (/^d_[a-z]+$/.test(d)) { inv.decor = (inv.decor || []).concat([d]).slice(-6); invDirty = true; } }
    if (body.plot !== undefined) {
      const plot = String(body.plot || '');
      if (plot && !(PLOT_PRICE_[plot] && plot !== 'S0')) return { ok: true, error: 'bad' };
      if (plot && Object.keys(map.inv).some(function (n) { return n !== who && map.inv[n] && map.inv[n].plot && map.inv[n].plot.id === plot; })) return { ok: true, error: 'taken' };
      inv.plot = plot ? { id: plot, ready: todayStr_() } : null; invDirty = true;
    }
    if (invDirty) { writeRows_(db, ['inv']); cacheDrop_(['v:inv', 'room:' + who, 'card:' + who]); }
    let aff = null;
    if (body.aff != null || body.affAdd != null || body.hanaReset) {
      const st = hanaOf_(who); st.p = st.p || 0;
      if (body.aff != null) st.p = Math.max(0, Math.min(9999, Math.round(Number(body.aff) || 0)));
      if (body.affAdd != null) st.p = Math.max(0, Math.min(9999, st.p + Math.round(Number(body.affAdd) || 0)));
      if (body.hanaReset) st.c = {};
      props_().setProperty('hana:' + who, JSON.stringify(st)); cacheDrop_(['card:' + who]); aff = st.p;
    }
    if (body.coins) {
      const amt = Math.round(Number(body.coins) || 0);
      if (amt) addCoin_(who, amt, '👑 선생님 마법' + (body.why ? ': ' + String(body.why).slice(0, 20) : ''), '선생님', '', readCoins_());
    }
    bump_();
    const h = hanaOf_(who);
    return { ok: true, error: '', inv: inv, aff: aff != null ? aff : (h.p || 0), hanaLv: hanaLvOf_(aff != null ? aff : (h.p || 0)), coins: balanceOf_(readCoins_(), who) };
  } finally { lock.releaseLock(); }
}
/* 👀 출석부 보기 전용 (학생 페이지 → 출석부 보러가기). 선생님이 정한 입장 코드가 맞아야 보여줘요 */
function boardOf_(code) {
  const v = version_();
  let b = cacheGet_('board:' + v, null);
  if (!b) {
    const map = readRows_().map, pub = map.pub || {}, priv = pub.priv || {}, cfg = map.config || {}, st = map.statuses || {};
    b = { code: String(cfg.accessCode || ''), hours: Number(cfg.accessHours) || 3, data: {
      ok: true, api: API_VERSION, now: Date.now(), title: pub.title || cfg.mainTitle || '', ds: pub.ds || '', late: cfg.lateTimeSetting || '', tiers: cfg.expTiers || null,
      students: (pub.students || []).map(function (s) { const pv = priv[s.name] || {}; return { name: s.name, lv: s.lv, exp: pv.exp || 0, look: ((cfg.looks || {})[s.name]) || s.look || {}, status: (st[s.name] || {}).t || '' }; }),
      epoch: Number(cfg.accessEpoch) || 0, cleanWhy: pub.cleanWhy || {}, clean: pub.ds && pub.ds === todayStr_() ? (pub.clean || []) : [], cleanCnt: pub.ds && pub.ds === todayStr_() ? (pub.cleanCnt || {}) : {}, bubble: cfg.bubbleCfg || null, timetable: cfg.timetable || null,
      board: (function () { const o = {}; Object.keys(priv).forEach(function (n) { if (priv[n] && priv[n].today) o[n] = priv[n].today; }); return o; })()
    } };
    cachePut_('board:' + v, b);
  }
  if (b.code && code !== b.code) {
    const f = Number(cache_().get('gatefail') || 0) + 1; try { cache_().put('gatefail', String(f), 60); } catch (e) {}
    return { ok: false, error: f > 30 ? 'slow' : 'gate', api: API_VERSION };
  }
  const out = b.data; out.now = Date.now(); out.fund = fundBoard_(); out.sleep = sleepCfg_(); out.punish = publicPunish_(); out.hours = b.hours; out.notices = readNotices_(); out.closing = readList_(CLOSING_SHEET, CLOSING_HEADER); out.urgent = readList_(URGENT_SHEET, URGENT_HEADER); out.meal = mealPub_(); out.hw = hwPub_(); out.reload = reloadInfo_(); out.mealEn = menuEnToday_(); out.menuPick = menuPickers_();
  return out;
}
function cardOf_(name) {
  const hit = cacheGet_('card:' + name, null); if (hit) return hit;
  const map = readRows_().map, pub = publicState_(map), s = (pub.students || []).filter(function (x) { return x.name === name; })[0];
  if (!s) return { ok: false, error: 'none' };
  const inv = (map.inv || {})[name] || {}, hana = hanaOf_(name);
  const card = { ok: true, name: name, lv: s.lv, lvName: s.lvName, look: s.look, profile: (map.profiles || {})[name] || {}, title: inv.title || '',
    house: inv.house || 'h_box', hana: hana.p || 0, status: ((map.statuses || {})[name] || {}).t || '' };
  try { cache_().put('card:' + name, JSON.stringify(card), 120); } catch (e) {}
  return card;
}

/* ---------------- 📚 영어 학원 ---------------- */
// ▶ 처음 한 번: Apps Script 위쪽 함수 목록에서 '드라이브권한확인'을 고르고 실행 → 권한 허용 → 새 버전으로 배포
/* 🚚 서버 이사 (일반 계정 → 학교 계정)
 * 1) 지금(옛) 시트에서 이사준비 실행 → '_이사' 시트에 설정(학생 비밀번호 등)을 옮겨 적어요
 * 2) 새 계정에서 시트 '사본 만들기' → 사본의 Apps Script에서 이사마무리 실행
 * 3) 사본에서 새 배포 → 새 주소를 출석부 ⚙️ 설정 → 🚚 서버 이사 칸에 넣기 */
function 이사준비() {
  const all = PropertiesService.getScriptProperties().getProperties(), ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('_이사'); if (sh) ss.deleteSheet(sh);
  sh = ss.insertSheet('_이사');
  const rows = Object.keys(all).filter(function (k) { return k !== 'movedTo'; }).map(function (k) { return [k, all[k]]; });
  sh.getRange(1, 1, 1, 2).setValues([['이사용 설정 (이사마무리 후 자동으로 지워져요)', '']]);
  if (rows.length) sh.getRange(2, 1, rows.length, 2).setNumberFormat('@').setValues(rows);
  Logger.log('✅ 이사 준비 끝: 설정 ' + rows.length + '개를 _이사 시트에 적었어요. 이제 새 계정에서 이 시트의 사본을 만들어 주세요.');
}
function 이사마무리() {
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('_이사');
  if (!sh) { Logger.log('❌ _이사 시트가 없어요. 옛 시트에서 이사준비를 먼저 실행하고 사본을 다시 만들어 주세요.'); return; }
  const vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues() : [], o = {};
  vals.forEach(function (r) { if (r[0]) o[String(r[0])] = String(r[1]); });
  PropertiesService.getScriptProperties().setProperties(o, false);
  Object.keys(o).forEach(function (k) { CacheService.getScriptCache().remove('P:' + k); });
  PropertiesService.getScriptProperties().deleteProperty('movedTo'); CacheService.getScriptCache().remove('P:movedTo');
  ss.deleteSheet(sh);
  const it = DriveApp.getFoldersByName('냥냥 영어 문제'); if (!it.hasNext()) DriveApp.createFolder('냥냥 영어 문제');
  Logger.log('✅ 이사 마무리 끝: 설정 ' + Object.keys(o).length + '개를 옮겼어요. 이제 [배포] → [새 배포] (웹 앱 · 실행: 나 · 액세스: 모든 사용자)를 해 주세요.');
}
function 이사취소() {
  PropertiesService.getScriptProperties().deleteProperty('movedTo'); CacheService.getScriptCache().remove('P:movedTo');
  Logger.log('✅ 이사 표시를 지웠어요. 이 서버를 다시 써요.');
}

function 드라이브권한확인() {
  const it = DriveApp.getFoldersByName('냥냥 영어 문제'), folder = it.hasNext() ? it.next() : DriveApp.createFolder('냥냥 영어 문제');
  Logger.log('✅ 드라이브 권한 OK · 폴더: ' + folder.getName());
}
function normAns_(v) {
  return String(v == null ? '' : v).toLowerCase().replace(/[①-⑩]/g, function (c) { return String('①②③④⑤⑥⑦⑧⑨⑩'.indexOf(c) + 1); })
    .replace(/[\s.,!?'"`~()\[\]{}·]/g, '');
}
function engReward_(name, map) {
  const eco = economy_(map), r = eco.engReward || { coins: 25, exp: 25 };
  if (addCoin_(name, r.coins, '영어 학원 통과', '영어', 'eng:' + todayStr_() + ':' + name)) expQueue_(name, r.exp, '📚 영어 학원 통과');
}
/* ---------------- 📝 냥글리시 단어 시험 (중2 교과서 New Words · 학생마다 랜덤 10문제 · 100점) ----------------
 * [단어, 뜻, 예문, 예문 해석, 단원, 예문 속 모양(빈칸용)] */
const WORDS_ = [["aquarium","수족관","I saw a big turtle in the aquarium.","나는 큰 거북이 한 마리를 수족관에서 보았다.",1,"aquarium"],["at the same time","동시에","When we heard the story, we all laughed at the same time.","우리는 그 이야기를 들었을 때, 다 같이 동시에 웃었다.",1,"at the same time"],["blog","블로그","My mom started a travel blog last year.","우리 엄마는 작년에 여행 블로그를 시작하셨다.",1,"blog"],["ceremony","의식","The wedding ceremony was held in this building.","결혼식은 이 건물에서 열렸다.",1,"ceremony"],["chance","기회","I had a chance to visit Spain.","나는 스페인을 방문할 기회가 있었다.",1,"chance"],["cleanup","대청소","The children helped with the cleanup.","아이들이 청소를 도왔다.",1,"cleanup"],["dolphin","돌고래","We took a boat trip to see the dolphins.","우리는 돌고래를 보러 보트 여행을 했다.",1,"dolphins"],["emotional","감정적인","She always gets emotional during sad movies.","그녀는 슬픈 영화를 볼 때 항상 감정적이 된다.",1,"emotional"],["endangered","멸종 위기에 처한","Many plants are endangered because of global warming.","많은 식물들이 지구 온난화 때문에 멸종 위기에 처해 있다.",1,"endangered"],["experience","경험","Traveling to new countries is always a great experience.","새로운 나라로 여행하는 것은 항상 멋진 경험이다.",1,"experience"],["fishing net","고기잡이 그물","The man threw his fishing net into the water to catch the fish.","그 남자는 물고기를 잡기 위해 고기잡이 그물을 물에 던졌다.",1,"fishing net"],["global","지구의","Global weather is different in each place.","지구의 날씨는 각 지역마다 다르다.",1,"Global"],["issue","문제, 사안","There is an issue with the Internet at home.","집에서 인터넷에 문제가 있다.",1,"issue"],["luckily","운 좋게도","Luckily, it didn't rain during our picnic.","운 좋게도, 우리가 소풍하는 동안 비가 오지 않았다.",1,"Luckily"],["quite","꽤, 상당히","The movie was quite exciting.","그 영화는 꽤 흥미진진했다.",1,"quite"],["run an errand","심부름하다","After school, I ran an errand to buy some vegetables.","나는 방과 후에 채소를 사러 심부름을 갔다.",1,"ran an errand"],["search","찾다","I am searching for the perfect gift for her.","나는 그녀를 위한 완벽한 선물을 찾고 있다.",1,"searching"],["survive","살아남다, 생존하다","Only one person survived the fire in the building.","그 건물의 화재에서 오직 한 사람만 살아남았다.",1,"survived"],["take part in","~에 참여하다","He took part in the cooking class and learned new recipes.","그는 요리 수업에 참여해서 새로운 요리법을 배웠다.",1,"took part in"],["various","다양한","The store sells various shoes for all ages.","그 가게는 모든 연령대를 위한 다양한 신발을 판매한다.",1,"various"],["wave","손을 흔들다","He smiled and waved hello.","그는 미소지으며 손을 흔들어 인사했다.",1,"waved"],["wild","야생, 대자연","The wild is home to many animals.","야생은 많은 동물들에게 집이다.",1,"wild"],["wonderful","아주 멋진","The sunrise made a wonderful time at the park.","일출은 그 공원에서의 시간을 멋지게 만들었다.",1,"wonderful"],["airport","공항","There is a bus from the airport to the hotel.","공항에서 호텔까지 가는 버스가 있다.",2,"airport"],["apologize","사과하다","She apologized for her mistake.","그녀는 자신의 실수에 대해 사과했다.",2,"apologized"],["arrival","도착","The arrival of the train was on time.","그 기차의 도착은 정시에 이루어졌다.",2,"arrival"],["capital","수도","I want to visit Seoul, the capital of South Korea.","나는 한국의 수도인 서울을 방문하고 싶다.",2,"capital"],["casual","평상시의","We wear casual clothes on special days at school.","우리는 학교에서 특별한 날에 평상복을 입는다.",2,"casual"],["communicate","의사소통을 하다","Animals communicate with each other through sounds.","동물은 소리를 통해서 서로 의사소통을 한다.",2,"communicate"],["correctly","제대로","The machine isn't working correctly.","그 기계는 제대로 작동하고 있지 않다.",2,"correctly"],["differently","다르게","The movie ended differently than I expected.","그 영화는 내가 예상했던 것과 다르게 끝났다.",2,"differently"],["emoji","이모지(그림 문자)","Sally loves using heart emojis in her messages.","Sally는 자신의 메시지에 하트 이모지를 사용하는 것을 정말 좋아한다.",2,"emojis"],["expression","표현","A smile is an expression of happiness.","미소는 행복의 표현이다.",2,"expression"],["gift","선물","My parents gave me a gift for Christmas.","나의 부모님은 크리스마스 선물을 나에게 주셨다.",2,"gift"],["in addition","게다가","In addition, there is a gym in the building.","게다가, 그 건물에는 체육관이 있다.",2,"In addition"],["loud","(소리가) 큰\nadv. (소리가) 크게","The loud music woke me up. They're playing the music so loud.","큰 소리의 음악이 나를 깨웠다. 그들은 음악을 너무 크게 틀어 놓고 있다.",2,"loud"],["meaning","의미, 뜻","I didn't understand the meaning of the joke.","나는 그 농담의 의미를 이해하지 못했다.",2,"meaning"],["misunderstanding","오해, 착오","She thought I was angry, but it was just a misunderstanding.","그녀는 내가 화났다고 생각했지만, 그것은 단지 오해였다.",2,"misunderstanding"],["probably","아마","They are probably tired after the long trip.","그들은 긴 여행 후에 아마 피곤할 것이다.",2,"probably"],["repeat","반복하다","Can you repeat the question, please?","그 질문을 한 번 더 말해 줄래요?",2,"repeat"],["sensitive","민감한, 예민한","She gets sensitive when she's hungry.","그녀는 배고플 때 예민해진다.",2,"sensitive"],["simple","간단한, 단순한","The game is simple. Just follow the rules.","그 게임은 간단하다. 그냥 규칙을 따르면 된다.",2,"simple"],["spell","철자를 말하다","Please spell the word slowly.","그 단어의 철자를 천천히 말해 주세요.",2,"spell"],["talk behind one's back","~에 대해 험담하다","I can't believe that she talked behind my back.","나는 그녀가 내 험담을 했다는 것을 믿을 수 없다.",2,""],["wonder","궁금하다","I wonder how they made that movie.","나는 그들이 그 영화를 어떻게 만들었는지 궁금하다.",2,"wonder"],["ash","재, 잿더미","The wood turned into ash after the fire.","그 나무는 화재 이후에 재로 변했다.",3,"ash"],["century","세기, 100년","The painting is from the 17th century.","그 그림은 17세기부터 존재했다.",3,"century"],["correct","바로잡다, 정정하다","He corrected the mistake on the report.","그는 보고서에서 실수를 바로잡았다.",3,"corrected"],["crop","(농)작물","The farmers grew crops and sold them to the market.","농부들은 작물을 재배하고 그것을 시장에 팔았다.",3,"crops"],["disappointing","실망스러운","The ending of the book was disappointing.","그 책의 결말은 실망스러웠다.",3,"disappointing"],["explode","폭발하다","The volcano can explode at any moment.","그 화산은 언제든지 폭발할 수 있다.",3,"explode"],["huge","거대한","The elephant is a huge animal.","코끼리는 거대한 동물이다.",3,"huge"],["invent","발명하다","Alexander Graham Bell invented the telephone in 1876.","Alexander Graham Bell은 1876년에 전화기를 발명했다.",3,"invented"],["invention","발명","The invention of the car changed the world.","자동차의 발명은 세상을 바꿨다.",3,"invention"],["lab","실험실","The scientists worked hard in the lab.","과학자들은 실험실에서 열심히 일했다.",3,"lab"],["necessity","필요(성)","A phone is a necessity in modern life.","전화기는 현대 생활에서 필수이다.",3,"necessity"],["network","통신망","The office network allows users to share files.","사무실 통신망은 사용자들이 파일을 공유하게 해 준다.",3,"network"],["notice","알아차리다","I waved to him, but he didn't notice it.","나는 그에게 손을 흔들었지만, 그는 그것을 알아차리지 못했다.",3,"notice"],["pedal","페달","You need to keep your feet on the pedals.","발을 페달에 올려놓아야 한다.",3,"pedals"],["pot","항아리, 단지","She kept the honey in a pot on the shelf.","그녀는 꿀을 선반 위의 단지에 보관했다.",3,"pot"],["present-day","오늘날의, 현대의","The present-day world is full of technology.","오늘날의 세계는 기술로 가득 차 있다.",3,"present-day"],["researcher","연구원","The researcher interviewed 100 people for the survey.","그 연구원은 설문 조사를 위해 100명의 사람들을 인터뷰했다.",3,"researcher"],["set up","설치하다, 준비하다","Dad and I spent two hours setting up the tent.","아빠와 나는 텐트를 설치하는 데 두 시간을 보냈다.",3,""],["solution","해결책, 해법","The solution to the problem is not simple.","그 문제에 대한 해법은 간단하지 않다.",3,"solution"],["volcano","화산","The old volcano exploded many years ago.","그 오래된 화산은 여러 해 전에 폭발했다.",3,"volcano"],["webcam","웹캠","I turned on the webcam to talk to my friends online.","나는 친구들과 온라인으로 대화하기 위해 웹캠을 켰다.",3,"webcam"],["wheel","바퀴","The front wheel on my bike is broken.","내 자전거 앞바퀴가 고장이 났다.",3,"wheel"],["whiteout","수정액","I used whiteout to cover the spelling mistake.","나는 철자 실수를 가리기 위해 수정액을 사용했다.",3,"whiteout"],["whole","전체의","The whole class is excited about the trip.","반 전체가 그 여행에 대해 신이 나 있다.",3,"whole"],["wooden","나무로 된","My brother fixed the wooden chair.","내 남동생은 나무 의자를 고쳤다.",3,"wooden"],["advice","조언,  충고","Fred always gives me helpful advice.","Fred는 항상 나에게 도움이 되는 조언을 해 준다.",4,"advice"],["allowance","용돈","How much is your allowance?","너의 용돈은 얼마나 되니?",4,"allowance"],["anchor","닻을 내리다\nn. 닻","The boat anchored near the island. The boat dropped the anchor into the sea.","그 배는 섬 근처에 닻을 내렸다. 그 배는 바다에 닻을 내렸다.",4,"anchored"],["budget","예산","We made a budget for our trip.","우리는 여행을 위한 예산을 세웠다.",4,"budget"],["discount","할인","The store is offering a discount on all shoes today.","그 상점은 오늘 모든 신발에 대해 할인을 제공하고 있다.",4,"discount"],["fall for","~에 속다","Don't fall for his lies.","그의 거짓말에 속지 말아라.",4,"fall for"],["hold on","기다리다, 멈추다","Please hold on for just a few more minutes.","잠시만 더 기다려 주세요.",4,"hold on"],["hunger","배고픔","I couldn't sleep last night because of hunger.","나는 어젯밤에 배고픔 때문에 잠을 잘 수 없었다.",4,"hunger"],["influence","영향을 주다","Social media can influence our lives.","소셜 미디어는 우리 삶에 영향을 미칠 수 있다.",4,"influence"],["limited","한정된, 제한된","The building has limited space for parking.","그 건물은 주차할 수 있는 공간이 한정되어 있다.",4,"limited"],["lipstick","립스틱","I love the color of this lipstick.","나는 이 립스틱 색깔이 마음에 든다.",4,"lipstick"],["popular","인기 있는","This is a popular restaurant in the city.","여기는 도시에서 유명한 식당이다.",4,"popular"],["price","가격","I couldn't believe the price of this cap.","나는 이 모자의 가격을 믿을 수 없었다.",4,"price"],["product","상품, 제품","I bought a new product online.","나는 온라인에서 새 제품을 샀다.",4,"product"],["receipt","영수증","Can you show me the receipt for the skirt?","그 치마에 대한 영수증을 보여 줄 수 있나요?",4,"receipt"],["rely on","의존하다","These days, many people rely on technology too much.","요즘, 많은 사람들이 기술에 너무 많이 의존한다.",4,"rely on"],["salesperson","판매원","I asked the salesperson for more information.","나는 판매원에게 더 많은 정보를 물었다.",4,"salesperson"],["similar","비슷한, 유사한","My brother and I have similar tastes in music.","남동생과 나는 비슷한 음악 취향을 가지고 있다.",4,"similar"],["spread","퍼지다, 확산되다","The fire spread across the field.","그 화재는 들판 전체로 퍼졌다.",4,"spread"],["strategy","전략","His strategy in the game worked perfectly.","그의 게임 전략은 완벽하게 효과가 있었다.",4,"strategy"],["total","합계","We need a total of 10 volunteers for the event.","우리는 그 행사에 10명의 자원봉사자가 필요하다.",4,"total"],["treadmill","트레드밀 (달리기 및 걷기를 위한 운동 기구)","I run on a treadmill every morning to stay healthy.","나는 건강을 유지하기 위해 매일 아침 트레드밀에서 뛴다.",4,"treadmill"],["viral","급속히 퍼지는","The video went viral on social media.","그 영상은 소셜 미디어에서 급속하게 퍼졌다.",4,"viral"],["virus","바이러스","The virus is spreading quickly from person to person.","그 바이러스는 사람들 사이에서 빠르게 퍼지고 있다.",4,"virus"],["widely","널리","This program is widely used by designers.","이 프로그램은 디자이너들에 의해 널리 사용된다.",4,"widely"],["artwork","미술품","We learned about famous artworks in art class.","우리는 미술 수업에서 유명한 미술 작품들에 대해 배웠다.",5,"artworks"],["ballet","발레","The ballet dancer jumped high.","그 발레 무용수는 높이 뛰었다.",5,"ballet"],["canvas","캔버스","He painted a dog on the canvas.","그는 캔버스에 강아지 한 마리를 그렸다.",5,"canvas"],["chew","(음식을) 씹다","Please chew your food slowly.","음식을 천천히 씹으세요.",5,"chew"],["cinema","영화관","I like to watch movies at the cinema.","나는 영화관에서 영화를 보는 것을 좋아한다.",5,"cinema"],["clue","단서","Can you give me a clue for the answer?","답에 대한 단서를 줄 수 있나요?",5,"clue"],["dirty","더러운","My little brother's hands were so dirty.","내 남동생의 손이 너무 더러웠다.",5,"dirty"],["dot","점","I placed a dot at the end of the sentence.","나는 문장 끝에 점 하나를 찍었다.",5,"dot"],["figure","인물 (모습)","The figure in the drawing is holding a flower.","그림 속의 인물은 꽃 한 송이를 들고 있다.",5,"figure"],["final","마지막의","The final scene of the movie was very sad.","그 영화의 마지막 장면은 매우 슬펐다.",5,"final"],["hall","(공공의) 건물","The concert hall was filled with energy when the band played their first song.","그 밴드가 첫 번째 노래를 연주할 때 콘서트 홀은 에너지로 가득 찼다.",5,"hall"],["hip","세련된, 최신 유행에 밝은","Her fashion is always so hip and stylish.","그녀의 패션은 항상 세련되고 멋지다.",5,"hip"],["leafless","잎이 없는","The tree was leafless in the winter.","그 나무는 겨울에 잎이 없었다.",5,"leafless"],["lively","활기 넘치는","The park was lively during the festival.","공원은 축제 동안 활기가 넘쳤다.",5,"lively"],["modern","현대의","I like modern music more than old music.","나는 옛 음악보다 현대 음악을 더 좋아한다.",5,"modern"],["opinion","의견","Everyone has a different opinion on the topic.","모든 사람이 그 주제에 대해 다른 의견을 갖고 있다.",5,"opinion"],["past","과거","In the past, this area was a quiet village.","과거에 이 지역은 조용한 마을이었다.",5,"past"],["pleasure","기쁨, 즐거움","Fred gets a lot of pleasure from helping others.","Fred는 다른 사람을 돕는 것에서 많은 기쁨을 얻는다.",5,"pleasure"],["represent","나타내다","What does this mark represent?","이 표시는 무엇을 나타내나요?",5,"represent"],["spray","뿌리다","She sprayed paint on the wall.","그녀는 벽에 페인트를 뿌렸다.",5,"sprayed"],["sprayer","분무기","He used a sprayer to water the plants.","그는 식물에 물을 주기 위해 분무기를 사용했다.",5,"sprayer"],["stadium","경기장","We watched the game from the top of the stadium.","우리는 경기장의 가장 높은 곳에서 경기를 봤다.",5,"stadium"],["station","역","They waited for the train at the station.","그들은 역에서 기차를 기다렸다.",5,"station"],["tiny","아주 작은","There were tiny pieces of glass all over the street.","거리 곳곳에 아주 작은 유리 조각들이 있었다.",5,"tiny"],["article","(신문·잡지의) 글,  기사","I read an interesting article about space travel.","나는 우주여행에 관한 흥미로운 기사를 하나 읽었다.",6,"article"],["bury","묻다","Tommy and I buried the time capsule under the tree.","Tommy와 나는 나무 아래에 타임캡슐을 묻었다.",6,"buried"],["cemetery","묘지","There is an old cemetery near my house.","내 집 근처에 오래된 묘지가 있다.",6,"cemetery"],["continue","계속하다","They continued to play soccer in the rain.","그들은 비가 오는 중에도 축구를 계속했다.",6,"continued"],["curry","카레","I love eating curry with rice.","나는 밥과 함께 카레를 먹는 것을 정말 좋아한다.",6,"curry"],["foreign","외국의","I want to work in a foreign country in the future.","나는 미래에 외국에서 일하고 싶다.",6,"foreign"],["foreigner","외국인","Jisu spoke to the foreigner in English.","지수는 그 외국인에게 영어로 말했다.",6,"foreigner"],["gather","모이다","We will gather at the park for running.","우리는 달리기를 하러 공원에 모일 것이다.",6,"gather"],["government","정부","The government decided to build a new hospital.","정부는 새로운 병원을 짓기로 결정했다.",6,"government"],["hide","숨다","The children were hiding under the bed.","그 아이들은 침대 아래에 숨어 있었다.",6,"hiding"],["historic","역사적으로 중요한","Rome is famous for its historic buildings.","로마는 역사적인 건물들로 유명하다.",6,"historic"],["independence","독립","Students played an important role in the independence movement.","학생들은 독립운동에서 중요한 역할을 했다.",6,"independence"],["independent","독립적인","India became an independent country in 1947.","인도는 1947년에 독립적인 나라가 되었다.",6,"independent"],["invitation","초청","He gave me an invitation to the party.","그는 나에게 파티 초대장을 줬다.",6,"invitation"],["medicine","의학","She decided to study medicine to become a doctor.","그녀는 의사가 되기 위해 의학을 공부하기로 결심했다.",6,"medicine"],["movement","운동","Let's join the environmental movement to protect the Earth.","지구를 보호하기 위해 환경 운동에 참여하자.",6,"movement"],["novel","(장편) 소설","She enjoys reading historical novels in her free time.","그녀는 여가 시간에 역사 소설을 읽는 것을 즐긴다.",6,"novels"],["recommend","추천하다","Which dish do you recommend for lunch?","점심으로 어떤 요리를 추천하시나요?",6,"recommend"],["research","조사하다","They researched many restaurants before they ate out.","그들은 외식하기 전에 많은 레스토랑을 조사했다.",6,"researched"],["selfless","이타적인","She is a selfless person who always helps others.","그녀는 항상 다른 사람을 돕는 이타적인 사람이다.",6,"selfless"],["stress","강세","The teacher explained the importance of stress in speaking clearly.","선생님은 명확하게 말하는 데 있어 강세의 중요성을 설명했다.",6,"stress"],["unbelievable","믿기 어려울 정도인","We had an unbelievable time in London.","우리는 런던에서 믿기 어려울 정도로 멋진 시간을 보냈다.",6,"unbelievable"],["under the watchful eye of","~의 감시 아래에서","The soccer players trained under the watchful eye of their coach.","축구 선수들은 코치의 감시 아래에서 훈련을 했다.",6,"under the watchful eye of"],["volunteer","자원봉사하다 \nn. 자원봉사자","He plans to volunteer at the hospital next summer. The volunteers worked together to clean up the beach.","그는 내년 여름에 병원에서 자원봉사를 할 계획이다. 자원봉사자들은 해변을 청소하기 위해 함께 일했다.",6,"volunteers"],["altar","제단","The altar was beautifully decorated for the wedding.","결혼식을 위해 제단이 아름답게 장식되었다.",7,"altar"],["burn","태우다","Lisa burned her old letters.","Lisa는 그녀의 오래된 편지들을 태웠다.",7,"burned"],["celebrate","축하하다, 기념하다","We will celebrate her birthday with a big party.","우리는 큰 파티로 그녀의 생일을 축하할 것이다.",7,"celebrate"],["costume","의상, 복장","I will wear a prince costume for the Halloween party.","나는 할로윈 파티를 위해 왕자 복장을 입을 것이다.",7,"costume"],["decorate","장식하다, 꾸미다","Mom decorated the living room with flowers.","엄마는 꽃으로 거실을 꾸몄다.",7,"decorated"],["fireworks","불꽃놀이","What time do the fireworks start?","불꽃놀이는 언제 시작하나요?",7,"fireworks"],["giant","거대한","The giant tree stands in the middle of the park.","거대한 나무가 공원 한가운데에 서 있다.",7,"giant"],["matter","중요하다","The safety of the workers really matters to the company.","근로자의 안전이 회사에 정말 중요하다.",7,"matters"],["parade","퍼레이드, 행진","The children waved their hands when the parade went by their house.","아이들은 퍼레이드가 그들의 집을 지나갈 때 손을 흔들었다.",7,"parade"],["participate","참여하다","Did you decide to participate in the dance contest?","너는 댄스 대회에 참여하기로 결정했니?",7,"participate"],["pole","기둥, 막대기","We used a pole to get the ball from the tree.","우리는 나무에서 공을 꺼내기 위해 막대기를 사용했다.",7,"pole"],["possible","가능한","There are some possible solutions to the problem.","그 문제에 대한 몇 가지 가능한 해결책이 있다.",7,"possible"],["puzzle","퍼즐","I enjoy solving a puzzle in my free time.","나는 여가 시간에 퍼즐 푸는 것을 즐긴다.",7,"puzzle"],["recipe","요리법","She followed the recipe carefully to make the soup.","그녀는 수프를 만들기 위해 그 요리법을 신중하게 따랐다.",7,"recipe"],["reindeer","순록","Santa's reindeer are famous for their names like Rudolph.","산타의 순록은 루돌프와 같은 이름으로 유명하다.",7,"reindeer"],["skeleton","해골","I saw the skeleton of a dinosaur in the museum.","나는 박물관에서 공룡의 해골을 보았다.",7,"skeleton"],["statue","조각상","Many people visit the city to see the famous statue.","많은 사람들이 유명한 조각상을 보기 위해 그 도시를 방문한다.",7,"statue"],["symbolize","상징하다","Red roses often symbolize love.","빨간 장미는 흔히 사랑을 상징한다.",7,"symbolize"],["take place","개최되다, 열리다","The concert will take place in a big stadium.","그 콘서트는 큰 경기장에서 열릴 것이다.",7,"take place"],["appear","나타나다","The sun will appear after the rain stops.","비가 그치고 나면 해가 나올 것이다.",8,"appear"],["at any time","아무때나, 언제라도","The store is open 24 hours, so you can visit at any time.","그 가게는 24시간 열려 있으므로 언제든지 방문할 수 있다.",8,"at any time"],["be covered in","~로 덮이다","The streets were covered in fog.","그 도로는 안개로 덮여 있었다.",8,"were covered in"],["breathe","숨을 쉬다, 호흡하다","You need to breathe through your nose, not your mouth.","너는 입이 아니라 코로 숨을 쉬어야 한다.",8,"breathe"],["by accident","우연히","They met at the café by accident.","그들은 우연히 카페에서 만났다.",8,"by accident"],["cause","일으키다,  …의 원인이 되다","The bad weather is causing problems for many farmers.","나쁜 날씨는 많은 농부들에게 문제를 일으키고 있다.",8,"causing"],["confused","혼란스러워하는","Kate looked confused after she heard the news.","Kate는 그 소식을 듣고 혼란스러워 보였다.",8,"confused"],["dinosaur","공룡","A huge dinosaur appeared in the movie.","영화에서 거대한 공룡이 등장했다.",8,"dinosaur"],["except","…을 제외하고는","Everyone except Tom came to the party.","Tom을 제외한 모든 사람이 파티에 왔다.",8,"except"],["fog","안개","Because of the thick fog, the airplane couldn't land on time.","짙은 안개 때문에 비행기가 제시간에 착륙할 수 없었다.",8,"fog"],["foolish","어리석은","He made a foolish mistake during the exam.","그는 시험 중에 어리석은 실수를 했다.",8,"foolish"],["founder","설립자, 창립자","The founder of the school gave a speech today.","그 학교의 설립자가 오늘 연설을 했다.",8,"founder"],["instruction","지시","He gave clear instructions to his team.","그는 팀에게 명확한 지시를 내렸다.",8,"instructions"],["jungle","정글, 밀림 (지대)","The lion is the king of the jungle.","사자는 정글의 왕이다.",8,"jungle"],["million","100만","There are over a million stars in the sky.","하늘에는 백만 개 이상의 별이 있다.",8,"million"],["mud","진흙","He got mud all over his pants.","그는 바지 전체에 진흙이 묻었다.",8,"mud"],["panic","겁에 질려 어쩔 줄 모르다","I nearly panicked when I lost my smartphone.","나는 내 스마트폰을 잃어버렸을 때 거의 겁에 질려 어쩔 줄 몰랐다.",8,""],["path","길","We walked down the narrow path in the forest.","우리는 숲 속의 좁은 길을 따라 걸었다.",8,"path"],["present","현재, 지금","We should focus on the present, not the past.","우리는 과거가 아닌 현재에 집중해야 한다.",8,"present"],["president","대통령","People gathered to hear the president’s speech.","사람들은 대통령의 연설을 듣기 위해 모였다.",8,"president"],["put ~ in danger","~을 위험에 빠뜨리다","Driving too fast can put everyone in danger.","너무 빠르게 운전하는 것은 모든 사람들을 위험에 빠뜨릴 수 있다.",8,""],["roar","포효","We heard the roar of a lion from far away.","우리는 멀리서 사자의 포효를 들었다.",8,"roar"],["scared","무서워하는, 겁먹은","I was scared when I saw the big dog.","나는 그 큰 개를 보았을 때 무서웠다.",8,"scared"],["shocked","충격을 받은","She was shocked when she heard the news.","그녀는 그 소식을 들었을 때 충격을 받았다.",8,"shocked"],["silence","침묵","His silence made me nervous.","그의 침묵이 나를 불안하게 만들었다.",8,"silence"],["stare","빤히 쳐다보다, 응시하다","He stared at the painting for a long time.","그는 오랫동안 그 그림을 응시했다.",8,"stared"],["suddenly","갑자기","The weather suddenly changed from sunny to rainy.","날씨가 맑았다가 갑자기 비가 오는 날씨로 바뀌었다.",8,"suddenly"],["terrified","무서워하는, 겁이 난","He felt terrified when he was lost in the forest.","그는 숲에서 길을 잃었을 때 겁이 났다.",8,"terrified"],["toward","…을 향하여","My dog ran toward me when I called his name.","나의 개는 내가 이름을 부르자 나에게 달려왔다.",8,"toward"],["unthinkable","상상도 할 수 없는","In the past, space travel was unthinkable.","과거에는, 우주여행은 상상도 할 수 없는 일이었다.",8,"unthinkable"],["whisper","속삭이다","He whispered to me, but I couldn't understand his words.","그는 나에게 속삭였지만, 나는 그의 말을 이해할 수 없었다.",8,"whispered"]];
const WT_PLAN_ = ['mc_ek', 'mc_ek', 'mc_ke', 'mc_ke', 'mc_bl', 'mc_bl', 'sa_ek', 'sa_ke', 'sa_ke', 'sa_bl'];
function wtShuffle_(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function wtMeanParts_(k) { return String(k || '').replace(/\([^)]*\)/g, '').split(/[,/·;]|\s(?:n|v|a|adj|adv)\.\s/).map(function (x) { return x.replace(/^\s*(n|v|a|adj|adv|prep)\.\s*/, '').replace(/[~∼]/g, '').replace(/\s+/g, '').trim(); }).filter(function (x) { return x.length > 0; }); }
function wtMake_(lesson) {
  let pool = []; WORDS_.forEach(function (w, i) { if (!lesson || w[4] === lesson) pool.push(i); });
  if (pool.length < 12) { pool = WORDS_.map(function (w, i) { return i; }); lesson = 0; }
  wtShuffle_(pool);
  const used = {}, pick = function (needBlank) { for (let i = 0; i < pool.length; i++) { const id = pool[i]; if (used[id]) continue; if (needBlank && !WORDS_[id][5]) continue; used[id] = 1; return id; } return pool[0]; };
  const others = function (id, field, n) { const all = wtShuffle_(WORDS_.map(function (w, i) { return i; }).filter(function (i) { return i !== id && WORDS_[i][field] !== WORDS_[id][field]; })), out = [], seen = {}; seen[WORDS_[id][field]] = 1; for (let i = 0; i < all.length && out.length < n; i++) { const v = WORDS_[all[i]][field]; if (!seen[v]) { seen[v] = 1; out.push(v); } } return out; };
  const qs = [], keys = [];
  WT_PLAN_.forEach(function (t) {
    const id = pick(/_bl$/.test(t)), w = WORDS_[id];
    if (t.indexOf('mc_') === 0) {
      const field = t === 'mc_ek' ? 1 : 0, opts = wtShuffle_([w[field]].concat(others(id, field, 3)));
      const q = { t: t, opts: opts };
      if (t === 'mc_ek') q.p = w[0]; else if (t === 'mc_ke') q.p = w[1]; else { q.p = w[2].replace(new RegExp(w[5].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____'); q.h = w[3]; }
      qs.push(q); keys.push({ i: opts.indexOf(w[field]), id: id });
    } else if (t === 'sa_ek') { qs.push({ t: t, p: w[0] }); keys.push({ id: id, mean: w[1] }); }
    else if (t === 'sa_ke') { qs.push({ t: t, p: w[1], hint: w[0].charAt(0) + ' (' + w[0].replace(/[^ ]/g, '_').length + '칸)' }); keys.push({ id: id, word: w[0] }); }
    else { qs.push({ t: t, p: w[2].replace(new RegExp(w[5].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____'), h: w[3], hint: w[5].charAt(0) + '…' }); keys.push({ id: id, word: w[5], alt: w[0] }); }
  });
  return { qs: qs, keys: keys, lesson: lesson || 0 };
}
function wtGrade_(k, a) {
  a = String(a == null ? '' : a).trim(); if (!a) return 0;
  if (k.i != null) return Number(a) === k.i ? 1 : 0;
  if (k.mean != null) { const v = a.replace(/[~∼\s.,]/g, ''); if (v.length < 1) return 0; return wtMeanParts_(k.mean).some(function (m) { return m === v || (v.length >= 2 && (m.indexOf(v) >= 0 || v.indexOf(m) >= 0)); }) ? 1 : 0; }
  const n = normAns_(a); return [k.word, k.alt].filter(Boolean).some(function (x) { return normAns_(x) === n; }) ? 1 : 0;
}
function studentWord_(name, body) {
  const lock = lightLock_(10000);
  try {
    if (body.op === 'wordStart') {
      const lesson = Math.max(0, Math.min(8, Math.floor(Number(body.lesson) || 0))), t = wtMake_(lesson);
      props_().setProperty('wt:' + name, JSON.stringify({ keys: t.keys, ts: Date.now(), lesson: t.lesson }));
      return { ok: true, qs: t.qs, lesson: t.lesson, passed: !!props_().getProperty('wtp:' + todayStr_() + ':' + name) };
    }
    let st = null; try { st = JSON.parse(props_().getProperty('wt:' + name) || 'null'); } catch (e) {}
    if (!st) return { ok: true, error: 'nostart' };
    const ans = (body.answers || []).slice(0, 10), marks = st.keys.map(function (k, i) { return wtGrade_(k, ans[i]); });
    const score = marks.reduce(function (s0, m) { return s0 + m * 10; }, 0), pass = score >= 80;
    const correct = st.keys.map(function (k) { const w = WORDS_[k.id]; return k.i != null ? (k.i + 1) : k.mean != null ? w[1] : k.word; });
    const review = st.keys.map(function (k, i) { if (marks[i]) return null; const w = WORDS_[k.id]; return { w: w[0], k: w[1], ex: w[2], exk: w[3] }; }).filter(Boolean);
    props_().deleteProperty('wt:' + name);
    const pk = 'wtp:' + todayStr_() + ':' + name, already = !!props_().getProperty(pk);
    let rewarded = false;
    if (pass && !already) { props_().setProperty(pk, String(Date.now())); const m1 = readRows_().map; engReward_(name, m1); addNews_(name, 'eng'); rewarded = true; }
    const rk = 'wtr:' + todayStr_() + ':' + name; let rr = {}; try { rr = JSON.parse(props_().getProperty(rk) || '{}'); } catch (e) {}
    rr.tries = (rr.tries || 0) + 1; rr.best = Math.max(rr.best || 0, score); rr.last = score; props_().setProperty(rk, JSON.stringify(rr));
    return { ok: true, score: score, pass: pass, marks: marks, correct: correct, review: review, rewarded: rewarded, already: already };
  } finally { lock.releaseLock(); }
}

/* ---------------- 🛟 안전: 보관(백업) 후 비우기 · 전체 백업 ---------------- */
function archiveSheet_(name, header) {
  const ss = SpreadsheetApp.getActive(), sh = sheet_(name, header), n = sh.getLastRow();
  if (n < 2) return;
  const vals = sh.getRange(1, 1, n, header.length).getValues();
  const bk = ss.insertSheet(name + '_보관_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd_HHmm'));
  bk.getRange(1, 1, vals.length, header.length).setValues(vals);
  sh.getRange(2, 1, n - 1, header.length).clearContent();
}
/* 💾 주간 자동 백업: 매주 월요일 새벽 4시에 '서버 전체 백업'을 드라이브 '냥냥 백업' 폴더에 남겨요 (최근 8개만)
 *  처음 한 번: Apps Script 편집기에서 함수 '자동백업켜기'를 골라 ▶ 실행 → 권한 허용 */
function 자동백업켜기() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'weeklyBackup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(4).inTimezone('Asia/Seoul').create();
  weeklyBackup(); Logger.log('✅ 자동 백업을 켰어요. 매주 월요일 새벽 4시 · 드라이브 \'냥냥 백업\' 폴더 (지금 한 번 만들었어요)');
}
function 자동백업끄기() { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'weeklyBackup') ScriptApp.deleteTrigger(t); }); Logger.log('자동 백업을 껐어요'); }
function weeklyBackup() {
  propsW_ = null;
  const it = DriveApp.getFoldersByName('냥냥 백업'), folder = it.hasNext() ? it.next() : DriveApp.createFolder('냥냥 백업');
  const b = backupAll_(); b.version = 2; b.app = 'nyang-server';
  folder.createFile('냥냥-서버백업-' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd') + '.json', JSON.stringify(b), 'application/json');
  const files = []; const fi = folder.getFiles(); while (fi.hasNext()) files.push(fi.next());
  files.filter(function (f) { return /^냥냥-서버백업-/.test(f.getName()); }).sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); }).slice(8).forEach(function (f) { f.setTrashed(true); });
  props_().setProperty('lastBackup', nowStr_());
}
/* 📦 냥코인 기록 정리 (하루 한 번): 35일 지난 기록은 '냥코인 보관' 시트로 옮기고, 학생마다 합계 한 줄(이월)만 남겨요
 *  잔액은 그대로 · '한 번만' 보상 표시(날짜 없는 중복키)가 있는 줄은 그대로 둬요 */
function coinArchive_() {
  const cut = Utilities.formatDate(new Date(Date.now() - 35 * 86400000), 'Asia/Seoul', 'yyyy-MM-dd');
  const sh = sheet_(COIN_SHEET, COIN_HEADER), n = sh.getLastRow(); if (n < 800) return;
  const lock = lightLock_(20000);
  try {
    const n2 = sh.getLastRow(), vals = sh.getRange(2, 1, n2 - 1, 7).getValues(); let k = 0;
    while (k < vals.length && String(vals[k][1]).replace(/^'/, '').slice(0, 10) < cut) k++;
    if (k < 300) return;
    const old = vals.slice(0, k), keep = [], sums = {};
    old.forEach(function (r) { if (r[6] && !/\d{4}-?\d{2}-?\d{2}/.test(String(r[6]))) keep.push(r); else if (String(r[2])) sums[r[2]] = (sums[r[2]] || 0) + (Number(r[3]) || 0); });
    const arch = sheet_(COIN_SHEET + ' 보관', COIN_HEADER); arch.getRange(arch.getLastRow() + 1, 1, old.length, 7).setValues(old);
    let seq = Number(props_().getProperty('coinSeq') || 0);
    const head = keep.concat(Object.keys(sums).filter(function (nm) { return sums[nm]; }).map(function (nm) { seq++; return [seq, "'" + cut + ' 00:00', nm, sums[nm], '📦 ' + cut + ' 전 기록 합계 (냥코인 보관 시트)', '이월', '']; }));
    props_().setProperty('coinSeq', String(seq));
    if (head.length) sh.getRange(2, 1, head.length, 7).setValues(head);
    if (k > head.length) sh.deleteRows(2 + head.length, k - head.length);
    props_().setProperty('coinArchLog', JSON.stringify({ at: nowStr_(), moved: k, kept: head.length }));
  } finally { lock.releaseLock(); }
}
function backupAll_() {
  const map = readRows_().map, props = props_().getProperties(), safe = {};
  Object.keys(props).forEach(function (k) { if (k.indexOf('pin:') !== 0 && k !== 'teacherKey' && k.indexOf('fail:') !== 0) safe[k] = props[k]; });
  return { ok: true, at: nowStr_(), data: map, props: safe,
    chat: readChat_(0, function () { return true; }), asks: readAsks_(function () { return true; }), coins: readCoins_(), reqs: readReqs_(function () { return true; }) };
}

/* ---------------- 🐾 냥코인 ---------------- */
function economy_(map) {
  const e0 = (map.config && map.config.economy) || { missions: [], shop: [], game: {} }, f = feat_();
  const e = Object.assign({}, e0, { locked: { missions: featOff_('missions', f) || featOff_('coin', f), shop: featOff_('shop', f) || featOff_('coin', f) }, game: Object.assign({}, e0.game || {}, { on: !featOff_('game', f) && !featOff_('coin', f) }) });
  (e.missions || []).forEach(function (m) { const f = MISSION_FLOW_[m.id]; if (f) { if (m.flow === undefined) m.flow = f.flow; if (m.cap === undefined && f.cap) m.cap = f.cap; } if (m.flow === 'menu') delete m.cap; });  
  try {   // 💰 적립금 이벤트 기간에만: 미션 성공 인원(선착) 바꾸기 (0 = 제한 없음) · 원래 설정은 그대로 두고 복사본만 바꿔요
    const fc = fundCfg_(), ov = fc.capOv || {}, t = todayStr_();
    if (fc.on && fc.start && fc.end && t >= fc.start && t <= fc.end && Object.keys(ov).length)
      e.missions = (e.missions || []).map(function (m) { if (!Object.prototype.hasOwnProperty.call(ov, m.id)) return m; const c = Object.assign({}, m), n = Number(ov[m.id]) || 0; if (n > 0) c.cap = n; else delete c.cap; return c; });
  } catch (err) {} // 🇺🇸 급식 번역은 인원 제한 없이
  return e;
}
/* 🎯 미션 종류: 고른 뒤 어떻게 끝나는지 (sign 서명 · praise 칭찬편지 · appon 그날 첫 터치 출석 · eng 영어 80점 · allon 반 전체 제시간 · allon3 주 3일 · good 바른 한 주 · diary 일기장 5일 · cafe 스터디카페 3일 · locker 사물함 가위바위보 · teacher 선생님이 줌) */
const MISSION_FLOW_ = {
  d_attitude: { flow: 'sign', cap: 5 }, d_praise: { flow: 'praise', cap: 10 }, d_board: { flow: 'appon', cap: 2 }, d_word: { flow: 'eng' }, d_story: { flow: 'story' }, w_menu: { flow: 'menu' },
  a_allon: { flow: 'allon' }, w_allon3: { flow: 'allon3' }, w_good: { flow: 'good' }, w_daily: { flow: 'diary' }, w_study: { flow: 'cafe' },
  w_locker: { flow: 'locker' }, w_best: { flow: 'teacher' }
};
const AUTO_FLOWS_ = { appon: 1, eng: 1, allon: 1, allon3: 1, good: 1, diary: 1, cafe: 1, praise: 1, story: 1, menu: 1 };
const NOPICK_FLOWS_ = { allon: 1, allon3: 1, good: 1, teacher: 1, locker: 1 };   // 🏫 반 단위 · 선생님이 주는 미션은 안 골라도 돼요
function readCoins_() {
  const sh = sheet_(COIN_SHEET, COIN_HEADER), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 7).getValues().map(function (r) {
    return { id: Number(r[0]), t: String(r[1]), name: String(r[2]), amt: Number(r[3]) || 0, why: String(r[4]), kind: String(r[5]), key: String(r[6] || '') };
  });
}
// 'OO쌤'처럼 선생님 이름이면 냥코인 무제한이에요 (잔액·게임 횟수 제한 없음, 기록도 안 남겨요)
function isTeacherName_(name) { return /(쌤|샘|선생님|교감|교장)$/.test(String(name).trim()); }
function balanceOf_(rows, name) { return rows.reduce(function (s, r) { return r.name === name ? s + r.amt : s; }, 0); }
function addCoin_(name, amt, why, kind, key, rows) {
  if (!amt) return false;
  rows = rows || readCoins_();
  if (key && rows.some(function (r) { return r.key === key; })) return false;     // 같은 보상은 한 번만
  const sh = sheet_(COIN_SHEET, COIN_HEADER);
  const id = Number(props_().getProperty('coinSeq') || 0) + 1;
  props_().setProperty('coinSeq', String(id));
  sh.appendRow([id, "'" + nowStr_(), name, amt, why, kind, key]);
  rows.push({ id: id, t: nowStr_(), name: name, amt: amt, why: why, kind: kind, key: key });
  return true;
}
/* 👤 이번 시즌 EXP 보너스 내역 (미션 · 선생님 조정) */
function expAdjList_(map) {
  const out = [], st = String(((map.config || {}).level || {}).start || '0000');
  Object.keys(map).forEach(function (k) { if (k.indexOf('day:') !== 0) return; const ds = k.slice(4); if (ds < st) return;
    ((map[k] || {}).bonus || []).forEach(function (b) { out.push({ ds: ds, who: b.who, item: b.item, exp: b.exp, t: b.t || '', adm: !!b.adm, id: b.id }); }); });
  return out.sort(function (a, b) { return (b.ds + b.t).localeCompare(a.ds + a.t); }).slice(0, 400);
}
/* 🧹 시험 기록 정리: 이 시각 전의 냥코인 기록을 지워요 (dry면 미리 세기만) */
function coinPurge_(before, dry) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(before)) return { ok: false, error: 'form' };
  const lock = lightLock_(20000);
  try {
    const sh = sheet_(COIN_SHEET, COIN_HEADER), n = sh.getLastRow(); if (n < 2) return { ok: true, n: 0, sum: {} };
    const vals = sh.getRange(2, 1, n - 1, 7).getValues(), keep = [], sum = {}; let cnt = 0;
    vals.forEach(function (r) { const t = String(r[1]).replace(/^'/, ''); if (t && t.slice(0, 16) < before) { cnt++; sum[r[2]] = (sum[r[2]] || 0) + (Number(r[3]) || 0); } else keep.push(r); });
    if (dry || !cnt) return { ok: true, n: cnt, sum: sum };
    sh.getRange(2, 1, n - 1, 7).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, 7).setValues(keep);
    if (n - 1 > keep.length) { try { sh.deleteRows(keep.length + 2, n - 1 - keep.length); } catch (e) {} }
    bump_();
    return { ok: true, n: cnt, sum: sum, done: true };
  } finally { lock.releaseLock(); }
}
function readReqs_(keep) {
  const sh = sheet_(REQ_SHEET, REQ_HEADER), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 9).getValues().map(function (r) {
    return { id: Number(r[0]), t: String(r[1]), name: String(r[2]), type: String(r[3]), item: String(r[4]), coins: Number(r[5]) || 0, status: String(r[6]), done: String(r[7] || ''), itemId: String(r[8] || '') };
  }).filter(keep);
}
function weekKey_() {
  const d = new Date(Utilities.formatDate(new Date(), 'Asia/Seoul', "yyyy-MM-dd'T'00:00:00"));
  const wd = d.getDay() === 0 ? 7 : d.getDay(); d.setDate(d.getDate() - wd + 1);
  return Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd');
}
// 미션은 매일 아침 7시, 매주 월요일 아침 7시에 새로 시작해요
function missionDay_() { return Utilities.formatDate(new Date(Date.now() - 7 * 3600000), 'Asia/Seoul', 'yyyy-MM-dd'); }
function missionWeek_() {
  const d0 = new Date(Date.now() - 7 * 3600000), u = Number(Utilities.formatDate(d0, 'Asia/Seoul', 'u'));
  return Utilities.formatDate(new Date(d0.getTime() - (u - 1) * 86400000), 'Asia/Seoul', 'yyyy-MM-dd');
}
function periodKey_(limit) { return limit === 'day' ? missionDay_() : limit === 'week' ? missionWeek_() : limit === 'once' ? 'all' : String(Date.now()); }
/* ✨ 서버에서 생긴 EXP(미션·영어 등)는 교실 출석부가 가져가서 기록해요 */
/* ✨ EXP 대기열: 학생마다 'xq:이름' 칸에 나눠 담아요 (속성 한 칸은 9KB까지라 한 줄로 모으면 넘쳐서 EXP가 사라졌어요)
 *  채집 · 마을 활동은 10분 단위로 묶어요 ('채집 ×5') · 출석부가 가져갈 때까지 기다려요 */
function xqKeys_() { return PropertiesService.getScriptProperties().getKeys().filter(function (k) { return k.indexOf('xq:') === 0; }); }
function expqRead_() {
  let q = []; try { q = JSON.parse(props_().getProperty('expq') || '[]') || []; } catch (e) {}
  xqKeys_().forEach(function (k) { try { q = q.concat(JSON.parse(props_().getProperty(k) || '[]') || []); } catch (e) {} });
  return q;
}
function expqWrite_(q) {
  const by = {}; q.forEach(function (x) { (by[x.n] = by[x.n] || []).push(x); });
  xqKeys_().forEach(function (k) { if (!by[k.slice(3)]) props_().deleteProperty(k); });
  Object.keys(by).forEach(function (n) { props_().setProperty('xq:' + n, JSON.stringify(by[n].slice(-80))); });
  if (props_().getProperty('expq') !== null) props_().deleteProperty('expq');
}
function xqLock_() { const l = LockService.getScriptLock(); if (l.hasLock()) return null; try { l.waitLock(8000); return l; } catch (e) { return null; } }
function expQueue_(name, exp, why) {
  if (!exp) return;
  const L = xqLock_();
  try {
    const k = 'xq:' + name; let q = []; try { q = JSON.parse(props_().getProperty(k) || '[]') || []; } catch (e) {}
    const now = Date.now(), grp = /^채집/.test(why) ? '채집' : /마을 활동/.test(why) ? '🏘️ 마을 활동' : '', bk = Math.floor(now / 600000);
    const hit = grp ? q.filter(function (x) { return !x.lease && x.g === grp && x.b === bk && (x.exp > 0) === (exp > 0); })[0] : null;
    if (hit) { hit.exp += exp; hit.c = (hit.c || 1) + 1; hit.why = grp + ' ×' + hit.c; }
    else { const o = { id: now + Math.random(), n: name, exp: exp, why: why, ts: now }; if (grp) { o.g = grp; o.b = bk; } q.push(o); }
    props_().setProperty(k, JSON.stringify(q.slice(-80)));
  } finally { if (L) L.releaseLock(); }
}
function claimExp_() {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { return []; }
  try {
    const q = expqRead_(), now = Date.now(), out = q.filter(function (x) { return !x.lease || now - x.lease > 60000; });
    if (out.length) { out.forEach(function (x) { x.lease = now; }); expqWrite_(q); }
    return out;
  } finally { lock.releaseLock(); }
}
function picksOf_(name) {
  let p = {}; try { p = JSON.parse(props_().getProperty('pick:' + name) || '{}'); } catch (e) {}
  const d = missionDay_(), w = missionWeek_();
  if (!p.d || p.d.k !== d) p.d = { k: d, ids: [] };
  if (!p.w || p.w.k !== w) p.w = { k: w, ids: [] };
  return p;
}
function settleReq_(id, ok, map) {
  const r = findRow_(REQ_SHEET, REQ_HEADER, id); if (!r) return;
  const row = r.sh.getRange(r.row, 1, 1, 9).getValues()[0];
  if (String(row[6]) !== '대기') return;
  const name = String(row[2]), type = String(row[3]), coins = Number(row[5]) || 0, itemId = String(row[8] || '');
  if (type === '미션' && ok) {
    const m = (economy_(map).missions || []).filter(function (x) { return x.id === itemId; })[0];
    const mk = 'm:' + itemId + ':' + name + ':' + periodKey_(m ? m.limit : 'none');
    if (m && m.cap) missionPay_(name, m, '', '미션', mk);   // 🏁 선착 성공
    else if (addCoin_(name, coins, '미션: ' + String(row[4]), '미션', mk))
      expQueue_(name, m && m.exp != null ? Number(m.exp) : Math.round(coins / 2), '미션: ' + String(row[4]));
  }
  if (type === '쿠폰' && !ok) addCoin_(name, coins, '쿠폰 취소 환불: ' + String(row[4]), '환불', 'refund:' + id);
  r.sh.getRange(r.row, 7, 1, 2).setValues([[ok ? (type === '쿠폰' ? '지급 완료' : '승인') : (type === '쿠폰' ? '취소(환불)' : '반려'), "'" + nowStr_()]]);
}
function soldCount_(itemId) { return Number(props_().getProperty('sold:' + itemId) || 0); }
function gameOpen_(game) {
  if (props_().getProperty('lockdown') === '1') return false;
  if (game && free_().game > Date.now()) return true;
  if (!game || !game.on) return false;
  const now = new Date(), wd = Number(Utilities.formatDate(now, 'Asia/Seoul', 'u')) % 7;   // 1=월 … 7→0=일
  const h = (game.hours || {})[wd];
  if (!h || !h[0] || !h[1]) return false;
  const t = Utilities.formatDate(now, 'Asia/Seoul', 'HH:mm');
  return t >= h[0] && t < h[1];
}
/* ---------------- 🎯 미션 도우미 ---------------- */
function kidNames_(map) { return (((map.pub || {}).students) || []).map(function (s) { return s.name; }).filter(function (n) { return !isTeacherName_(n); }); }
function pickCount_(mid, slot, k, except) {
  const all = props_().getProperties(); let n = 0;
  Object.keys(all).forEach(function (key) { if (key.indexOf('pick:') !== 0 || key.slice(5) === except) return; try { const p = JSON.parse(all[key]); if (p[slot] && p[slot].k === k && (p[slot].ids || []).indexOf(mid) >= 0) n++; } catch (e) {} });
  return n;
}
/* 🏁 선착 성공: 인원(cap)이 있는 미션은 누구나 고를 수 있고, 먼저 성공한 N명만 냥코인 · 늦게 성공하면 ✨5 EXP + 미션 고르기가 풀려요 */
const LATE_EXP_ = 5;
function missionPay_(name, m, why, kind, key, rows) {
  const per = periodKey_(m.limit), ck = 'msucc:' + m.id + ':' + per;
  if (!m.cap || isTeacherName_(name) || Number(props_().getProperty(ck) || 0) < Number(m.cap)) {
    if (!addCoin_(name, m.coins, '미션: ' + m.name + (why ? ' ' + why : ''), kind, key, rows)) return false;
    if (m.cap && !isTeacherName_(name)) props_().setProperty(ck, String(Number(props_().getProperty(ck) || 0) + 1));
    expQueue_(name, m.exp != null ? Number(m.exp) : Math.round(m.coins / 2), '미션: ' + m.name);
    return 'coin';
  }
  const lk = 'mlate:' + key; if (props_().getProperty(lk)) return false;
  props_().setProperty(lk, '1');
  expQueue_(name, LATE_EXP_, '미션(늦은 성공): ' + m.name);
  try {   // 🎯 고르기 풀어 주기 → 다른 미션을 골라도 돼요
    const pk = picksOf_(name), sl = m.cat === 'weekly' ? 'w' : 'd', i = pk[sl].ids.indexOf(m.id);
    if (i >= 0) { pk[sl].ids.splice(i, 1); if (pk[sl].at) delete pk[sl].at[m.id]; props_().setProperty('pick:' + name, JSON.stringify(pk)); }
    appendChat_('🎯 미션', name, '🏁 "' + m.name + '" 성공! 아쉽게 선착 ' + m.cap + '명이 먼저 채워져서 냥코인 대신 ✨' + LATE_EXP_ + ' EXP를 받았어요. 미션 고르기가 풀렸으니 다른 미션을 골라도 돼요!');
  } catch (e) {}
  return 'late';
}
function capUsed_(eco) {
  const out = {}, d = missionDay_(), w = missionWeek_(), all = props_().getProperties();
  (eco.missions || []).forEach(function (m) { if (m.cap) out[m.id] = Number(all['msucc:' + m.id + ':' + periodKey_(m.limit)] || 0); });   // 🏁 지금까지 성공한 인원
  return out;
}
function kstHM_(ts) { return Utilities.formatDate(new Date(ts || Date.now()), 'Asia/Seoul', 'HH:mm'); }
function kstDs_(ts) { return Utilities.formatDate(new Date(ts || Date.now()), 'Asia/Seoul', 'yyyy-MM-dd'); }
function weekDates_(wk) { const out = [], b = new Date(wk + 'T12:00:00+09:00'); for (let i = 0; i < 7; i++) out.push(kstDs_(b.getTime() + i * 86400000)); return out; }
function dayAllOnTime_(map, ds, kids) {
  const recs = ((map['day:' + ds] || {}).records) || {};
  if (!kids.length || !kids.every(function (n) { return recs[n]; })) return false;
  const pres = kids.filter(function (n) { return recs[n].status !== 'dungeon'; });
  return pres.length > 0 && pres.every(function (n) { return recs[n].status === 'present'; });
}
/* 🎯 고른 자동 미션을 확인해서 냥코인 주기 (같은 보상은 한 번만) */
/* 📱 등교 후 우리 반 켜 놓기: 그날 교실 화면에서 '터치'로 가장 먼저 출석한 친구 (📱 원격 · ✏️ 고친 출석은 빼요) */
function firstTouch_(map, ds) {
  const recs = ((map['day:' + ds] || {}).records) || {}; let best = null;
  Object.keys(recs).forEach(function (n) {
    const r = recs[n] || {}; if (isTeacherName_(n) || r.remote || r.edited || (r.status !== 'present' && r.status !== 'late')) return;
    const k = r.sec != null ? Number(r.sec) : (function (t) { const p = String(t || '99:99').split(':'); return (+p[0]) * 3600 + (+p[1]) * 60; })(r.time);
    if (!best || k < best.k || (k === best.k && (Number(r.rank) || 99) < best.rank)) best = { name: n, k: k, rank: Number(r.rank) || 99, time: r.time };
  });
  return best;
}
/* 🏗️ 부지 값 [사는 값, 하루 일세] — index.html 의 PLOT_PRICE 와 같아야 해요 (좋은 자리일수록 비싸요) */
const PLOT_PRICE_ = {   // v64: 부지 값 2배 · 일세 2배
  C1: [300, 6], C2: [380, 6], C3: [460, 8], C4: [380, 6], C5: [300, 6],
  M1: [240, 4], M2: [300, 4], M3: [360, 6], M4: [300, 4], M5: [240, 4],
  B1: [220, 4], B2: [300, 6], B3: [220, 4], B4: [180, 4],
  F1: [180, 2], F2: [140, 2], F3: [220, 4], F4: [140, 2],
  P1: [760, 12], P2: [900, 16], P3: [800, 14], P4: [760, 12], P5: [900, 16], P6: [800, 14],
  S0: [0, 0]
};
/* 🧾 일세: 완공 다음 날부터 하루마다 내요. 코인이 모자라면 기다려 주고, 5일 넘게 밀리면 길냥이집으로 돌아가요 */
function plotTax_(name, inv, rows, db) {
  const pl = inv.plot, pp = pl && PLOT_PRICE_[pl.id];
  if (!pl || !pp || !pp[1]) return null;
  const today = todayStr_(), pre = 'tax:' + name + ':';
  let start = pl.ready || today;
  rows.forEach(function (r) { if (r.name === name && r.key && r.key.indexOf(pre) === 0) { const d = r.key.slice(pre.length); if (d > start) start = d; } });
  const days = Math.max(0, Math.min(14, Math.round((new Date(today + 'T00:00:00') - new Date(start + 'T00:00:00')) / 86400000)));
  const due = days * pp[1];
  if (!days) return { id: pl.id, tax: pp[1], due: 0 };
  if (balanceOf_(rows, name) >= due) {
    const key = pre + today, c = cache_();
    if (c.get('pk:' + key)) return { id: pl.id, tax: pp[1], due: 0 };
    try { c.put('pk:' + key, '1', 900); } catch (e) {}
    addCoin_(name, -due, '일세: ' + pl.id + ' 부지 ' + days + '일', '일세', key, rows);
    return { id: pl.id, tax: pp[1], due: 0, paidNow: due };
  }
  if (days > 5) { inv.plot = null; inv.evicted = { id: pl.id, ds: today }; writeRows_(db, ['inv']); cacheDrop_(['v:inv']); return { id: pl.id, tax: pp[1], due: due, evicted: true }; }
  return { id: pl.id, tax: pp[1], due: due, owe: days };
}
function autoSettle_(name, eco, rows, map) {
  const pk = picksOf_(name), paid = [], today = todayStr_(), kids = kidNames_(map);
  const pay = function (m, why) {
    const key = 'm:' + m.id + ':' + name + ':' + periodKey_(m.limit), c = cache_();
    if (c.get('pk:' + key)) return; try { c.put('pk:' + key, '1', 900); } catch (e) {}      // 동시에 두 번 정산되지 않게
    const r = missionPay_(name, m, why, '자동', key, rows); if (r === 'coin') paid.push({ name: m.name, coins: m.coins }); else if (r === 'late') paid.push({ name: m.name + ' (늦은 성공 ✨' + LATE_EXP_ + ')', coins: 0 });
  };
  [['d', pk.d], ['w', pk.w]].forEach(function (pair) {
    const sl = pair[1]; (sl.ids || []).forEach(function (id) {
      const m = (eco.missions || []).filter(function (x) { return x.id === id; })[0]; if (!m || !AUTO_FLOWS_[m.flow] || m.flow === 'praise' || NOPICK_FLOWS_[m.flow]) return;
      const at = (sl.at || {})[id] || 0, atDs = at ? kstDs_(at) : '0000';
      try {
        if (m.flow === 'appon') { const r = firstTouch_(map, today); if (r && r.name === name && (!at || kstHM_(at) <= String(r.time || '99:99'))) pay(m); }
        else if (m.flow === 'eng') { const wp = Number(props_().getProperty('wtp:' + today + ':' + name) || 0); if (wp && (!at || wp === 1 || wp >= at - 60000)) pay(m); }   // 📝 단어 시험 80점 통과
        else if (m.flow === 'story') { const st = storyNow_(); if (st && storyAnsOf_(st.id, name) && (!at || st.at >= at - 86400000)) pay(m); }
        else if (m.flow === 'menu') { const days = weekDates_(sl.k), n = menuDays_(name).filter(function (d) { return days.indexOf(d) >= 0 && d >= atDs; }).length; if (n >= 2) pay(m, '(' + n + '일)'); }
        else if (m.flow === 'diary' || m.flow === 'cafe') {
          const days = weekDates_(sl.k), upto = days.filter(function (d) { return d <= today; });
          if (m.flow === 'diary') { const n = diaryDays_(name).filter(function (d) { return days.indexOf(d) >= 0 && d >= atDs; }).length; if (n >= 5) pay(m, '(' + n + '일)'); }
          else if (m.flow === 'cafe') { const c = cafeOf_(name), n = Object.keys(c.days || {}).filter(function (d) { return days.indexOf(d) >= 0 && d >= atDs && c.days[d] >= 60; }).length; if (n >= 3) pay(m, '(' + n + '일)'); }
        }
      } catch (e) {}
    });
  });
  // 🏫 반 단위 미션: 고르지 않아도 조건을 채우면 모두에게
  const wk = missionWeek_(), days = weekDates_(wk), upto = days.filter(function (d) { return d <= today; });
  (eco.missions || []).forEach(function (m) {
    try {
      if (m.flow === 'allon') { const r = (((map['day:' + today] || {}).records) || {})[name]; if (r && r.status === 'present' && dayAllOnTime_(map, today, kids)) pay(m); }
      else if (m.flow === 'allon3') { if (upto.slice(0, 5).filter(function (d) { return dayAllOnTime_(map, d, kids); }).length >= 3) pay(m); }
      else if (m.flow === 'good') {
        const wd = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'u'));
        if (!(wd >= 6 || (wd === 5 && kstHM_() >= '15:00'))) return;      // 금요일 오후 3시부터 확인해요
        if (!days.slice(0, 5).some(function (d) { return (((map['day:' + d] || {}).records) || {})[name]; })) return;   // 이번 주 출석이 있어야
        const bad = days.slice(0, 5).some(function (d) {
          const day = map['day:' + d] || {}, r = (day.records || {})[name];
          return (r && r.status === 'late') || (day.notes || []).some(function (n) { return n.who === name && ['swear', 'classlate', 'attitude'].indexOf(n.kind) >= 0; });
        });
        const st = strikes_()[name], wk0 = new Date(wk + 'T07:00:00+09:00').getTime();
        if (!bad && !(st && st.at && st.at >= wk0)) pay(m);
      }
    } catch (e) {}
  });
  return paid;
}
/* ↩ 선생님이 미션 성공 취소: 코인을 되돌리고 EXP도 빼요 (같은 기간엔 다시 받을 수 없어요) */
function missionUndo_(id) {
  const rows = readCoins_(), r = rows.filter(function (x) { return x.id === Number(id); })[0];
  if (!r || !/^m:/.test(r.key) || r.amt <= 0) return false;
  if (!addCoin_(r.name, -r.amt, '↩ 미션 취소: ' + String(r.why).replace(/^미션:\s*/, ''), '취소', 'undo:' + r.id, rows)) return false;
  const mid = r.key.split(':')[1], m = (economy_(readRows_().map).missions || []).filter(function (x) { return x.id === mid; })[0];
  expQueue_(r.name, -(m && m.exp != null ? Number(m.exp) : Math.round(r.amt / 2)), '↩ 미션 취소');
  return true;
}
function missionResults_(rows) {
  const undone = {}; rows.forEach(function (r) { if (/^undo:/.test(r.key)) undone[r.key.slice(5)] = 1; });
  return rows.filter(function (r) { return /^m:/.test(r.key) && r.amt > 0; }).slice(-80).reverse().map(function (r) { return { id: r.id, t: r.t, name: r.name, why: r.why, amt: r.amt, kind: r.kind, undone: !!undone[r.id] }; });
}

/* ---------------- 🍱 급식 메뉴 영어 번역 (급식 관리자가 승인) ---------------- */
function readMenuTr_(keep) {
  const sh = sheet_(MENU_SHEET, MENU_HEADER), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 6).getValues().map(function (r, i) { return { row: i + 2, id: Number(r[0]), ds: String(r[1]).replace(/^'/, ''), name: String(r[2]), text: String(r[3]), status: String(r[4]), t: String(r[5]) }; }).filter(keep);
}
function menuPickers_() {   // 🇺🇸 이번 주 '급식 영어 번역' 미션을 고른 학생
  try {
    const m = (economy_(readRows_().map).missions || []).filter(function (x) { return x.flow === 'menu'; })[0]; if (!m) return [];
    const w = missionWeek_(), all = props_().getProperties(), out = [];
    Object.keys(all).forEach(function (k) { if (k.indexOf('pick:') !== 0) return; try { const p = JSON.parse(all[k]); if (p.w && p.w.k === w && (p.w.ids || []).indexOf(m.id) >= 0) out.push(k.slice(5)); } catch (e) {} });
    return out;
  } catch (e) { return []; }
}
function menuDays_(name) { return readMenuTr_(function (x) { return x.name === name && x.status === '승인'; }).map(function (x) { return x.ds; }); }
function menuEnToday_() { const t = todayStr_(), a = readMenuTr_(function (x) { return x.ds === t && x.status === '승인'; }); return a.length ? { name: a[a.length - 1].name, text: a[a.length - 1].text } : null; }
function menuTrList_() { const t = todayStr_(); return readMenuTr_(function (x) { return x.status === '대기' || x.ds === t; }).slice(-40).reverse().map(function (x) { return { id: x.id, ds: x.ds, name: x.name, text: x.text, status: x.status }; }); }
/* 🇺🇸 채택 안 된 친구: 이번 주 승인이 하나도 없으면 '급식 번역' 미션 고르기를 풀어서 다른 미션을 고를 수 있게 */
function menuUnpick_(name) {
  try {
    const m = (economy_(readRows_().map).missions || []).filter(function (x) { return x.flow === 'menu'; })[0]; if (!m) return;
    const pk = picksOf_(name), i = pk.w.ids.indexOf(m.id); if (i < 0) return;
    const days = weekDates_(pk.w.k); if (menuDays_(name).some(function (d) { return days.indexOf(d) >= 0; })) return;   // 이번 주에 이미 승인받았으면 그대로 (이어서 도전)
    pk.w.ids.splice(i, 1); if (pk.w.at) delete pk.w.at[m.id];
    props_().setProperty('pick:' + name, JSON.stringify(pk));
    appendChat_('🎯 미션', name, '🇺🇸 오늘 급식 번역은 다른 친구가 채택됐어요. 미션 고르기가 풀렸으니 냥코인에서 다른 주간 미션을 골라도 돼요!');
  } catch (e) {}
}
function menuTrSet_(id, ok) {
  const it = readMenuTr_(function (x) { return x.id === Number(id); })[0]; if (!it) return;
  if (ok && readMenuTr_(function (x) { return x.ds === it.ds && x.status === '승인' && x.id !== it.id; }).length) return;   // 🇺🇸 하루에 하나만 승인
  const sh = sheet_(MENU_SHEET, MENU_HEADER); sh.getRange(it.row, 5).setValue(ok ? '승인' : '반려');
  if (ok) readMenuTr_(function (x) { return x.ds === it.ds && x.status === '대기'; }).forEach(function (x) { sh.getRange(x.row, 5).setValue('마감'); menuUnpick_(x.name); });   // 나머지 대기는 마감 · 미션 고르기 풀어 주기
  if (ok) { try { const map = readRows_().map; autoSettle_(it.name, economy_(map), readCoins_(), map); } catch (e) {} }
  bump_();
}
function studentMenu_(name, body) {
  const text = maskBad_(String(body.text || '').trim().slice(0, 400), (chatCfg_().ban) || []);
  if (!isTeacherName_(name) && menuPickers_().indexOf(name) < 0) return { ok: true, error: 'nopick' };   // 미션을 고른 학생만
  { const en = menuEnToday_(); if (en) return { ok: true, error: en.name === name ? 'done' : 'closed' }; }   // 🇺🇸 오늘 번역이 승인되면 마감
  if (!mealData_()[todayStr_()]) return { ok: true, error: 'nomenu' };   // 급식 관리자가 오늘 메뉴를 올린 뒤에만
  if (text.replace(/\s/g, '').length < 5) return { ok: true, error: 'short' };
  const lock = lightLock_(15000);
  try {
    const t = todayStr_(), sh = sheet_(MENU_SHEET, MENU_HEADER), it = readMenuTr_(function (x) { return x.name === name && x.ds === t; })[0];
    if (it && it.status === '승인') return { ok: true, error: 'done' };
    if (it) sh.getRange(it.row, 4, 1, 3).setValues([[text, '대기', "'" + nowStr_()]]);
    else { const id = Number(props_().getProperty('menuSeq') || 0) + 1; props_().setProperty('menuSeq', String(id)); sh.appendRow([id, "'" + t, name, text, '대기', "'" + nowStr_()]); }
    bump_();
  } finally { lock.releaseLock(); }
  return { ok: true };
}
function mealAuth_(pin) {
  const c = cache_(), f = Number(c.get('mpfail') || 0);
  if (f >= 5) Utilities.sleep(Math.min(8000, 1500 * (f - 4)));
  const cf = readRows_().map.config || {}; pin = String(pin || '');
  const ok = !!pin && ((cf.mealPin && pin === String(cf.mealPin)) || (cf.adminPin && pin === String(cf.adminPin)));
  if (!ok) try { c.put('mpfail', String(f + 1), 1800); } catch (e) {}
  return ok;
}

/* ---------------- 📸 시내T 스토리 (마을 게시판 · 24시간) ---------------- */
function storyNow_() { try { const s = JSON.parse(props_().getProperty('story') || 'null'); return s && Date.now() - s.at < 86400000 ? s : null; } catch (e) { return null; } }
function storyAnswers_(sid) { const sh = sheet_(STORY_SHEET, STORY_HEADER), n = sh.getLastRow(); if (n < 2) return []; return sh.getRange(2, 1, n - 1, 4).getValues().map(function (r, i) { return { row: i + 2, sid: Number(r[0]), name: String(r[1]), ans: String(r[2]), t: String(r[3]) }; }).filter(function (x) { return x.sid === Number(sid); }); }
function storyAnsOf_(sid, name) { return storyAnswers_(sid).filter(function (x) { return x.name === name; })[0] || null; }
function storyPub_() { const s = storyNow_(); return s ? { id: s.id, q: s.q, type: s.type, opts: s.opts || [], pub: !!s.pub, at: s.at } : null; }
function storyView_(name) {
  const s = storyNow_(); if (!s) return { ok: true, story: null };
  const all = storyAnswers_(s.id), mine = all.filter(function (x) { return x.name === name; })[0], T = isTeacherName_(name);
  const out = { ok: true, story: storyPub_(), mine: mine ? mine.ans : '' };
  if (s.type === 'vote') { const cnt = {}; all.forEach(function (x) { cnt[x.ans] = (cnt[x.ans] || 0) + 1; }); if (mine || T) out.votes = cnt; }
  if (T || (s.pub && mine)) out.answers = all.map(function (x) { return { name: x.name, ans: x.ans, t: x.t }; });
  out.count = all.length;
  return out;
}
function studentStory_(name, body) {
  let error = '';
  if (body.op === 'storyAns') {
    const s = storyNow_(); let ans = maskBad_(String(body.ans || '').trim().slice(0, 100), (chatCfg_().ban) || []);
    if (!s) error = 'none';
    else if (!ans) error = 'empty';
    else if (s.type === 'vote' && (s.opts || []).indexOf(ans) < 0) error = 'bad';
    else {
      const lock = lightLock_(15000);
      try {
        const sh = sheet_(STORY_SHEET, STORY_HEADER), it = storyAnsOf_(s.id, name);
        if (it) sh.getRange(it.row, 3, 1, 2).setValues([[ans, "'" + nowStr_()]]); else sh.appendRow([s.id, name, ans, "'" + nowStr_()]);
      } finally { lock.releaseLock(); }
      try { const map = readRows_().map; autoSettle_(name, economy_(map), readCoins_(), map); } catch (e) {}
    }
  }
  const v = storyView_(name); v.error = error; return v;
}

/* ---------------- 💌 편지함 (마을 집 안) · 칭찬편지 미션 ---------------- */
const enc_ = function (t) { return Utilities.base64Encode(String(t || ''), Utilities.Charset.UTF_8); };
const dec_ = function (t) { try { return Utilities.newBlob(Utilities.base64Decode(String(t || ''), Utilities.Charset.UTF_8)).getDataAsString('UTF-8'); } catch (e) { return ''; } };
function readMail_(keep) {
  const sh = sheet_(MAIL_SHEET, MAIL_HEADER), n = sh.getLastRow(); if (n < 2) return [];
  const now = nowStr_();
  return sh.getRange(2, 1, n - 1, 10).getValues().map(function (r, i) { const at = String(r[9] || '').replace(/^'/, ''); return { row: i + 2, id: Number(r[0]), t: String(r[1]).replace(/^'/, ''), from: String(r[2]), to: String(r[3]), kind: String(r[4]), text: r[5], read: String(r[6]) === 'y', ok: String(r[7]) === 'y', mission: String(r[8]), at: at, came: !at || at <= now }; }).filter(keep);
}
/* 📮 편지는 오후 1시에 한꺼번에 도착: 1시 전에 쓰면 오늘 1시, 1시 이후면 내일 1시 (선생님 편지는 바로) */
function mailArrive_() {
  const d = new Date(), hm = Utilities.formatDate(d, 'Asia/Seoul', 'HH:mm');
  if (hm >= '13:00') d.setTime(d.getTime() + 86400000);
  return Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd') + ' 13:00';
}
/* 새 편지 수: 도착 시간이 지난 대기 편지를 '새 편지'로 옮겨요 */
function mailNew_(name) {
  const P = props_(); let n = Number(P.getProperty('mailN:' + name) || 0);
  let wait = []; try { wait = JSON.parse(P.getProperty('mailP:' + name) || '[]'); } catch (e) {}
  if (wait.length) {
    const now = nowStr_(), due = wait.filter(function (a) { return a <= now; });
    if (due.length) { n += due.length; P.setProperty('mailN:' + name, String(n)); P.setProperty('mailP:' + name, JSON.stringify(wait.filter(function (a) { return a > now; }))); }
  }
  return n;
}
function studentMail_(name, body) {
  const map = readRows_().map, kids = kidNames_(map).concat((((map.pub || {}).students) || []).map(function (s) { return s.name; }).filter(isTeacherName_));
  let error = '', paid = null;
  if (body.op === 'mailSend') {
    const to = String(body.to || ''), praise = body.kind === 'praise', text = maskBad_(String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 300), (chatCfg_().ban) || []);
    if (kids.indexOf(to) < 0 || to === name) error = 'to';
    else if (text.length < (praise ? 20 : 5)) error = 'short';
    else if (Date.now() - Number(props_().getProperty('mailLast:' + name) || 0) < 20000 && !isTeacherName_(name)) error = 'slow';
    else {
      const lock = lightLock_(15000);
      try {
        let mission = '';
        if (praise) {
          const eco = economy_(map), m = (eco.missions || []).filter(function (x) { return x.flow === 'praise'; })[0], pk = picksOf_(name);
          if (m && pk.d.ids.indexOf(m.id) >= 0 && !readMail_(function (x) { return x.from === name && x.mission && x.mission.indexOf(pk.d.k) === 0; }).length) mission = pk.d.k + ':' + m.id;   // 미션 편지는 하루 1통
        }
        const id = Number(props_().getProperty('mailSeq') || 0) + 1; props_().setProperty('mailSeq', String(id));
        const at = isTeacherName_(name) ? '' : mailArrive_();
        sheet_(MAIL_SHEET, MAIL_HEADER).appendRow([id, "'" + nowStr_(), name, to, praise ? '칭찬' : '편지', enc_(text), '', '', mission, at ? "'" + at : '']);
        if (at) { let w = []; try { w = JSON.parse(props_().getProperty('mailP:' + to) || '[]'); } catch (e) {} w.push(at); props_().setProperty('mailP:' + to, JSON.stringify(w)); }
        else { props_().setProperty('mailN:' + to, String(Number(props_().getProperty('mailN:' + to) || 0) + 1)); appendChat_('📮 우체부', to, '📮 새 편지가 도착했어요! 마을 → 우리 집 → 📮 편지함에서 확인해요'); }
        props_().setProperty('mailLast:' + name, String(Date.now()));
        bump_();
        paid = { mission: !!mission, at: at };
      } finally { lock.releaseLock(); }
    }
  } else if (body.op === 'mailOk') {             // 💛 받은 사람이 '덜 친한 친구 · 칭찬 쪽지' 둘 다 맞다고 하면 보낸 친구에게 지급
    const it = readMail_(function (x) { return x.id === Number(body.id) && x.to === name && x.came; })[0];
    if (!it || it.kind !== '칭찬') error = 'bad';
    else if (!it.ok && body.a && body.b) {
      const sh = sheet_(MAIL_SHEET, MAIL_HEADER); sh.getRange(it.row, 7, 1, 2).setValues([['y', 'y']]);
      if (it.mission) {
        const parts = it.mission.split(':'), eco = economy_(map), m = (eco.missions || []).filter(function (x) { return x.id === parts[1]; })[0];
        if (m) missionPay_(it.from, m, '→ ' + name, '자동', 'm:' + m.id + ':' + it.from + ':' + parts[0]);   // 🏁 선착 성공
      }
      // 💌 새 친구 보너스: 아직 칭찬한 적 없는 친구에게 쓰면 10% → 20% → … 100% (칭찬 미션 보상 기준)
      if (!isTeacherName_(it.from)) {
        const before = readMail_(function (x) { return x.from === it.from && x.kind === '칭찬' && x.ok && x.id !== it.id; }).map(function (x) { return x.to; });
        if (before.indexOf(name) < 0) {
          const k = before.filter(function (v, i, a) { return a.indexOf(v) === i; }).length + 1, pct = Math.min(100, 10 * k) / 100;
          const pm = ((economy_(map).missions || []).filter(function (x) { return x.flow === 'praise'; })[0]) || { coins: 20, exp: 20 };
          const c = Math.max(1, Math.round((Number(pm.coins) || 20) * pct)), e = Math.max(1, Math.round((pm.exp != null ? Number(pm.exp) : Number(pm.coins) || 20) * pct));
          addCoin_(it.from, c, '💌 새 친구 칭찬 보너스 (' + k + '번째 · ' + Math.round(pct * 100) + '%)', '칭찬', 'pf:' + it.from + ':' + name);
          expQueue_(it.from, e, '새 친구 칭찬 보너스');
        }
      }
    }
  } else if (body.op === 'mailRead') {
    const it = readMail_(function (x) { return x.id === Number(body.id) && x.to === name && x.came; })[0];
    if (it && !it.read) sheet_(MAIL_SHEET, MAIL_HEADER).getRange(it.row, 7).setValue('y');
  }
  if (body.op === 'mailList' || body.op === 'mailOk' || body.op === 'mailRead') { mailNew_(name); props_().setProperty('mailN:' + name, '0'); }
  const box = readMail_(function (x) { return x.to === name && x.came; }).slice(-40).reverse().map(function (x) { return { id: x.id, t: x.at || x.t, from: x.from, kind: x.kind, text: dec_(x.text), read: x.read, ok: x.ok }; });
  const sent = readMail_(function (x) { return x.from === name; }).slice(-20).reverse().map(function (x) { return { id: x.id, t: x.t, to: x.to, kind: x.kind, ok: x.ok, mission: !!x.mission, at: x.came ? '' : x.at }; });
  return { ok: true, error: error, inbox: box, sent: sent, sentInfo: paid, kids: kids };
}
/* 선생님: 칭찬편지 결과만 (내용 없이) */
function praiseResults_() { return readMail_(function (x) { return x.kind === '칭찬'; }).slice(-60).reverse().map(function (x) { return { t: x.t, from: x.from, to: x.to, ok: x.ok, mission: !!x.mission }; }); }

/* ---------------- 📔 집 안 일기장 (주인만 쓰고, 선생님과 주인이 고른 친구만 읽어요) ---------------- */
const DIARY_MIN = 50;
function readDiary_(keep) {
  const sh = sheet_(DIARY_SHEET, DIARY_HEADER), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 5).getValues().map(function (r, i) { return { row: i + 2, id: Number(r[0]), ds: String(r[1]).replace(/^'/, ''), name: String(r[2]), text: r[3], t: String(r[4]) }; }).filter(keep);
}
function diaryDays_(name) { return readDiary_(function (x) { return x.name === name; }).map(function (x) { return x.ds; }); }
function diaryReaders_(name) { try { return JSON.parse(props_().getProperty('diaryR:' + name) || '[]') || []; } catch (e) { return []; } }
function studentDiary_(name, body) {
  let error = '';
  const ds = todayStr_();
  if (body.op === 'diarySave') {
    const text = maskBad_(String(body.text || '').trim().slice(0, 1000), (chatCfg_().ban) || []);
    if (text.replace(/\s/g, '').length < DIARY_MIN) error = 'short';
    else {
      const lock = lightLock_(15000);
      try {
        const sh = sheet_(DIARY_SHEET, DIARY_HEADER), it = readDiary_(function (x) { return x.name === name && x.ds === ds; })[0];
        if (it) sh.getRange(it.row, 4, 1, 2).setValues([[enc_(text), "'" + nowStr_()]]);
        else { const id = Number(props_().getProperty('diarySeq') || 0) + 1; props_().setProperty('diarySeq', String(id)); sh.appendRow([id, "'" + ds, name, enc_(text), "'" + nowStr_()]); }
      } finally { lock.releaseLock(); }
    }
  } else if (body.op === 'diaryReaders') {
    props_().setProperty('diaryR:' + name, JSON.stringify((Array.isArray(body.list) ? body.list : []).map(String).slice(0, 30)));
  }
  const owner = String(body.owner || name), can = owner === name || isTeacherName_(name) || diaryReaders_(owner).indexOf(name) >= 0;
  if (!can) return { ok: true, error: error, owner: owner, locked: true };
  const list = readDiary_(function (x) { return x.name === owner; }).slice(-30).reverse().map(function (x) { return { ds: x.ds, text: dec_(x.text), t: x.t }; });
  return { ok: true, error: error, owner: owner, mine: owner === name, entries: list, readers: owner === name ? diaryReaders_(name) : undefined, min: DIARY_MIN };
}

/* ---------------- ☕ 스터디카페: 1시간 집중 (앱을 나가면 탈락) ---------------- */
function cafeOf_(name) { try { return JSON.parse(props_().getProperty('cafe:' + name) || '{}') || {}; } catch (e) { return {}; } }
function studentCafe_(name, body) {
  const c = cafeOf_(name), now = Date.now(); let error = '', done = false;
  c.days = c.days || {};
  if (body.op === 'cafeStart') { c.s = { start: now, last: now }; }
  else if (body.op === 'cafeBeat' || body.op === 'cafeDone') {
    if (!c.s) error = 'none';
    else if (now - c.s.last > 150000) { error = 'gap'; c.s = null; }                  // 2분 넘게 소식이 없으면 탈락
    else {
      c.s.last = now;
      if (body.op === 'cafeDone') {
        if (now - c.s.start >= 59.5 * 60000) { const d = kstDs_(c.s.start); c.days[d] = Math.max(c.days[d] || 0, 60); done = true; c.s = null; }
        else error = 'early';
      }
    }
  } else if (body.op === 'cafeQuit') { c.s = null; }
  Object.keys(c.days).sort().slice(0, -14).forEach(function (d) { delete c.days[d]; });
  props_().setProperty('cafe:' + name, JSON.stringify(c));
  const wk = weekDates_(missionWeek_());
  return { ok: true, error: error, done: done, session: c.s || null, week: Object.keys(c.days).filter(function (d) { return wk.indexOf(d) >= 0 && c.days[d] >= 60; }).length, now: now };
}

/* ---------------- 🗄 사물함 구역: 월요일 8:45까지 신청 → 신청자끼리 가위바위보 ---------------- */
function lockerKeyNow_() {   // 지금 신청할 수 있는 주 (주말 · 월요일 8:45 전)
  const wd = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'u')), hm = kstHM_();
  if (wd === 1 && hm < '08:45') return weekKey_();
  if (wd === 6 || wd === 7) return kstDs_(Date.now() + (8 - wd) * 86400000);
  return '';
}
function lockerOf_(k) { try { return JSON.parse(props_().getProperty('locker:' + k) || 'null') || { apps: [] }; } catch (e) { return { apps: [] }; } }
function lockerResolve_(k, L) {
  const wd = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'u')), started = k < kstDs_() || (k === kstDs_() && kstHM_() >= '08:45');
  if (!started || L.winner || L.none) return false;
  const now = Date.now();
  if (!L.game) {
    if (!L.apps.length) { L.none = true; return true; }
    if (L.apps.length === 1) { L.winner = L.apps[0]; return true; }
    L.game = { round: 1, alive: L.apps.slice(), hands: {}, start: now, hist: [] }; return true;
  }
  const G = L.game, sub = Object.keys(G.hands).filter(function (n) { return G.alive.indexOf(n) >= 0; });
  const timeout = now - G.start > 180000;
  if (sub.length < G.alive.length && !(timeout && sub.length)) { if (timeout && !sub.length) G.start = now; return timeout; }
  const kinds = {}; sub.forEach(function (n) { kinds[G.hands[n]] = 1; });
  const ks = Object.keys(kinds), beats = { '✊': '✌️', '✌️': '✋', '✋': '✊' };
  let next = sub;
  if (ks.length === 2) { const win = beats[ks[0]] === ks[1] ? ks[0] : ks[1]; next = sub.filter(function (n) { return G.hands[n] === win; }); }
  G.hist.push({ round: G.round, hands: G.hands, out: G.alive.filter(function (n) { return next.indexOf(n) < 0; }) });
  G.hist = G.hist.slice(-6);
  if (next.length === 1) { L.winner = next[0]; return true; }
  G.alive = next; G.hands = {}; G.round++; G.start = now; return true;
}
function lockerView_(name) {
  const applyK = lockerKeyNow_(), curK = weekKey_();
  const A = applyK ? lockerOf_(applyK) : null, L = lockerOf_(curK);
  try { if (lockerResolve_(curK, L)) { props_().setProperty('locker:' + curK, JSON.stringify(L)); lockerReq_(curK, L); } } catch (e) {}
  return { applyK: applyK, applied: A ? A.apps.indexOf(name) >= 0 : false, apps: A ? A.apps.length : 0,
    cur: { k: curK, apps: L.apps, winner: L.winner || '', none: !!L.none, game: L.game ? { round: L.game.round, alive: L.game.alive, mine: L.game.hands[name] || '', left: Math.max(0, 180 - Math.round((Date.now() - L.game.start) / 1000)), hist: L.game.hist } : null } };
}
function lockerReq_(k, L) {   // 🏆 우승하면 선생님께 지급 신청이 저절로
  if (!L.winner || L.reqMade) return;
  const map = readRows_().map, m = (economy_(map).missions || []).filter(function (x) { return x.flow === 'locker'; })[0];
  const sh = sheet_(REQ_SHEET, REQ_HEADER), id = Number(props_().getProperty('reqSeq') || 0) + 1;
  props_().setProperty('reqSeq', String(id));
  sh.appendRow([id, "'" + nowStr_(), L.winner, '미션', (m ? m.name : '🗄 사물함 구역') + ' · 🏆 가위바위보 우승', m ? m.coins : 50, '대기', '', m ? m.id : 'w_locker']);
  L.reqMade = true; props_().setProperty('locker:' + k, JSON.stringify(L)); bump_();
}
function studentLocker_(name, body) {
  let error = '';
  const lock = lightLock_(10000);
  try {
    if (body.op === 'lockerApply') {
      const k = lockerKeyNow_(); if (!k) error = 'closed';
      else { const A = lockerOf_(k); if (A.apps.indexOf(name) < 0) A.apps.push(name); props_().setProperty('locker:' + k, JSON.stringify(A)); }
    } else if (body.op === 'lockerHand') {
      const k = weekKey_(), L = lockerOf_(k), h = String(body.h || '');
      if (!L.game || L.winner || L.game.alive.indexOf(name) < 0 || ['✊', '✌️', '✋'].indexOf(h) < 0) error = 'bad';
      else if (L.game.hands[name]) error = 'done';
      else { L.game.hands[name] = h; lockerResolve_(k, L); props_().setProperty('locker:' + k, JSON.stringify(L)); lockerReq_(k, L); }
    }
  } finally { lock.releaseLock(); }
  return { ok: true, error: error, locker: lockerView_(name) };
}
/* 📊 현황표: 학생마다 코인(지갑 · 은행) · EXP · 레벨 · 오늘 번 코인(어디서) · 오늘 채집 · 마을 코인 · 압수
 *  name 을 주면 그 학생 최근 7일 코인 · EXP 내역 · 가방 · 미션까지 */
function coinCat_(k) { return k === '출석' ? 'att' : (k === '미션' || k === '자동') ? 'mis' : (k === '판매' || k === '채집' || k === '우연') ? 'vil' : k === '게임' ? 'game' : k === '영어' ? 'eng' : k === '선생님' ? 'tch' : 'etc'; }
function overview_(one) {
  const map = readRows_().map, rows = readCoins_(), ds = todayStr_(), kids = kidNames_(map), priv = (map.pub || {}).priv || {};
  // ⚡ 속성은 한 번에 다 읽어요 (학생마다 따로 읽으면 수십 초가 걸려서 현황이 안 떴어요)
  const all = PropertiesService.getScriptProperties().getProperties(), P = { getProperty: function (k) { return k in all ? all[k] : null; } };
  const wk = []; for (let i = 6; i >= 0; i--) wk.push(Utilities.formatDate(new Date(Date.now() - i * 86400000), 'Asia/Seoul', 'yyyy-MM-dd'));
  let q = []; try { q = JSON.parse(all.expq || '[]') || []; } catch (e) {}
  Object.keys(all).forEach(function (k) { if (k.indexOf('xq:') === 0) { try { q = q.concat(JSON.parse(all[k] || '[]') || []); } catch (e) {} } });
  const expDay = function (n, d) {   // 그날 EXP (출석 + 보너스)
    const day = map['day:' + d] || {}, r = (day.records || {})[n]; let e = r ? Number(r.exp) || 0 : 0;
    (day.bonus || []).forEach(function (b) { if (b.who === n) e += Number(b.exp) || 0; }); return e;
  };
  const vcap = lim_('vcoin', kids[0] || '');
  const row = function (n) {
    const o = { name: n, wallet: 0, bank: 0, today: { att: 0, mis: 0, vil: 0, game: 0, eng: 0, tch: 0, etc: 0 }, spent: 0, week: 0 };
    rows.forEach(function (r) {
      if (r.name !== n) return; o.wallet += r.amt; const d = String(r.t).slice(0, 10);
      if (r.kind === '은행') return;
      if (d === ds) { if (r.amt > 0) o.today[coinCat_(r.kind)] += r.amt; else o.spent -= r.amt; }
      if (wk.indexOf(d) >= 0 && r.amt > 0) o.week += r.amt;
    });
    try { o.bank = Number((JSON.parse(P.getProperty('bank:' + n) || '{}') || {}).a) || 0; } catch (e) {}
    const pv = priv[n] || {}; o.lv = pv.lv || 1; o.lvName = pv.lvName || ''; o.exp = pv.exp || 0; o.pct = pv.pct || 0;
    o.expToday = expDay(n, ds) + q.filter(function (x) { return x.n === n; }).reduce(function (a, x) { return a + (Number(x.exp) || 0); }, 0);
    o.expWeek = wk.reduce(function (a, d) { return a + expDay(n, d); }, 0);
    o.gather = Number(P.getProperty('gc:' + n + ':' + ds) || 0); o.vcoin = Number(P.getProperty('vc:' + n + ':' + ds) || 0);
    o.ban = !!P.getProperty('ban:' + n + ':' + ds); o.present = !!(((map['day:' + ds] || {}).records || {})[n]);
    return o;
  };
  if (!one) return { ok: true, ds: ds, vcap: vcap, list: kids.map(row) };
  const o = row(one), b = bagOf_(one);
  o.coins7 = rows.filter(function (r) { return r.name === one && wk.indexOf(String(r.t).slice(0, 10)) >= 0; }).slice(-120).reverse().map(function (r) { return { t: String(r.t).slice(5, 16), amt: r.amt, why: r.why, kind: r.kind }; });
  o.exp7 = [];
  wk.slice().reverse().forEach(function (d) {
    const day = map['day:' + d] || {}, r = (day.records || {})[one];
    if (r && Number(r.exp)) o.exp7.push({ t: d.slice(5) + ' ' + (r.time || ''), exp: Number(r.exp), why: '출석 (' + (r.tier || r.status || '') + ')' });
    (day.bonus || []).forEach(function (x) { if (x.who === one) o.exp7.push({ t: d.slice(5) + ' ' + (x.t || ''), exp: Number(x.exp) || 0, why: x.item || '' }); });
  });
  q.forEach(function (x) { if (x.n === one) o.exp7.unshift({ t: '대기', exp: Number(x.exp) || 0, why: (x.why || '') + ' (출석부에 곧 들어가요)' }); });
  o.daily = wk.map(function (d) { let c = 0; rows.forEach(function (r) { if (r.name === one && r.amt > 0 && r.kind !== '은행' && String(r.t).slice(0, 10) === d) c += r.amt; }); return { d: d.slice(5), coin: c, exp: expDay(one, d) }; });
  o.bag = Object.keys(b.items || {}).filter(function (k) { return b.items[k] > 0; }).map(function (k) { const it = gatherItem_(k); return { name: it ? it.name : k, n: b.items[k] }; });
  o.dex = Object.keys(b.dex || {}).length;
  try { const pk = picksOf_(one), ms = economy_(map).missions || []; const nm = function (id) { const m = ms.filter(function (x) { return x.id === id; })[0]; return m ? m.name : id; }; o.picks = { d: pk.d.ids.map(nm), w: pk.w.ids.map(nm) }; } catch (e) { o.picks = { d: [], w: [] }; }
  return { ok: true, ds: ds, vcap: vcap, one: o };
}
function teacherCoins_() {
  try { const m0 = readRows_().map, e0 = economy_(m0), r0 = readCoins_(); kidNames_(m0).forEach(function (n) { autoSettle_(n, e0, r0, m0); }); } catch (e) {}   // 🎯 자동 미션 정산
  const rows = readCoins_(), bal = {};
  rows.forEach(function (r) { bal[r.name] = (bal[r.name] || 0) + r.amt; });
  const reqs = readReqs_(function () { return true; }).slice(-300).reverse();
  const map = readRows_().map, sold = {};
  (economy_(map).shop || []).forEach(function (it) { sold[it.id] = soldCount_(it.id); });
  const picks = {}; kidNames_(map).forEach(function (n) { const p = picksOf_(n); if (p.d.ids.length || p.w.ids.length) picks[n] = { d: p.d.ids, w: p.w.ids }; });   // 🎯 학생들이 고른 미션
  return { ok: true, picks: picks, results: missionResults_(rows), balances: bal, ledger: rows.slice(-300).reverse(), reqs: reqs, sold: sold, inv: map.inv || {}, missions: economy_(map).missions || [], praise: praiseResults_(), sigs: sheet_(SIG_SHEET, SIG_HEADER).getLastRow() > 1 ? sheet_(SIG_SHEET, SIG_HEADER).getRange(2, 1, sheet_(SIG_SHEET, SIG_HEADER).getLastRow() - 1, 1).getValues().map(function (r) { return Number(r[0]); }) : [] };
}
function studentCoins_(name, body) {
  let lock = lockFor_(body.op !== 'coins', 20000), canSettle = body.op !== 'coins';
  if (!canSettle) { try { const l = LockService.getScriptLock(); if (l.tryLock(3000)) { lock = l; canSettle = true; } } catch (e) {} }   // 🔒 보기만 할 때도 정산·일세는 잠금을 잡았을 때만 (바쁘면 다음에)
  try {
    const db = readRows_(), map = db.map, eco = economy_(map), rows = readCoins_();
    map.inv = map.inv || {};
    const inv = map.inv[name] = map.inv[name] || { house: '', houses: [], decor: [] };
    let error = '', result = null;
    const T = isTeacherName_(name);
    const bal = function () { return T ? 1e9 : balanceOf_(rows, name); };
    const LK = eco.locked || {};                    // 🔒 선생님이 잠가 둔 기능 (코인 모으기는 계속 돼요)
    const lockedOp = !T && ((LK.shop && ['buy', 'buyFurn'].indexOf(body.op) >= 0) || (LK.missions && ['missionPick', 'missionReq', 'missionCancel'].indexOf(body.op) >= 0));
    const ds = todayStr_();
    if (lockedOp) error = 'locked';
    else if (body.op === 'buy') {
      const it = (eco.shop || []).filter(function (x) { return x.id === body.item; })[0];
      if (!it || it.off) error = 'noitem';
      else if (bal() < it.price) error = 'poor';
      else if (!T && it.stock > 0 && soldCount_(it.id) >= it.stock) error = 'soldout';
      else if (it.cat === 'house' && (inv.houses || []).indexOf(it.id) >= 0) error = 'owned';
      else if (it.cat === 'house' && !T && !houseReady_(inv, it.id)) error = 'order';
      else if (it.cat === 'mega' && (!stuCfg_().mega.on || featOff_('mega'))) error = 'off';
      else if (['mega', 'song', 'banner', 'title'].indexOf(it.cat) >= 0 && !cleanText_(body.text, chatCfg_())) error = 'empty';
      else if (it.cat === 'butler' && butlerToday_() && !T) error = 'soldout';
      else if (it.cat === 'decor' && !T && (inv.decor || []).length >= 4) error = 'full';
      else if (it.cat === 'catitem' && (inv.cats || []).indexOf(it.item) >= 0) error = 'owned';
      else {
        if (!T) {
          addCoin_(name, -it.price, '구매: ' + it.name, '구매', '', rows);
          props_().setProperty('sold:' + it.id, String(soldCount_(it.id) + 1));
        }
        if (it.cat === 'coupon') {
          const sh = sheet_(REQ_SHEET, REQ_HEADER), id = Number(props_().getProperty('reqSeq') || 0) + 1;
          props_().setProperty('reqSeq', String(id));
          sh.appendRow([id, "'" + nowStr_(), name, '쿠폰', it.name, it.price, '대기', '', it.id]);
        } else if (it.cat === 'song') {          // 🎵 아침 신청곡 (교실 화면에서 유튜브 뮤직으로 틀어요)
          const list = todayList_('songs'), id = Date.now();
          list.push({ id: id, n: name, q: cleanText_(body.text, chatCfg_()).slice(0, 100), ts: id, ds: todayStr_() });
          props_().setProperty('songs', JSON.stringify(list.slice(-20))); bump_();
        } else if (it.cat === 'banner') {        // 🎊 축하 배너 (오늘 하루 교실 화면에)
          const st = ['birthday', 'congrats', 'cheer', 'praise', 'love'].indexOf(body.style) >= 0 ? body.style : 'congrats';
          const list = todayList_('banners');
          list.push({ n: name, text: cleanText_(body.text, chatCfg_()).slice(0, 40), style: st, ts: Date.now(), ds: todayStr_() });
          props_().setProperty('banners', JSON.stringify(list.slice(-10))); bump_();
        } else if (it.cat === 'title') {         // 🏷️ 칭호 (마을 이름표 옆)
          inv.title = cleanText_(body.text, chatCfg_()).slice(0, 8);
        } else if (it.cat === 'butler') {        // 🐱 하나 하루 집사
          props_().setProperty('butler', JSON.stringify({ ds: todayStr_(), n: name })); bump_();
        } else if (it.cat === 'mega') {
          const list = megaList_(), now = Date.now(), d = new Date(); d.setHours(23, 59, 59, 0);   // ⏱ 확성기 시간: 상품마다 (하루 종일 = 오늘 밤까지)
          const until = it.min === 'day' ? d.getTime() : now + (Number(it.min) || Number(stuCfg_().mega.min) || 60) * 60000;
          list.push({ n: name, text: cleanText_(body.text, chatCfg_()).slice(0, 60), ts: now, until: until });
          props_().setProperty('mega', JSON.stringify(list.slice(-5))); bump_();
        } else if (it.cat === 'house') { inv.houses = (inv.houses || []).concat([it.id]); inv.house = it.id; addNews_(name, 'house'); }
        else if (it.cat === 'decor') { inv.decor = (inv.decor || []).concat([it.id]); }
        else if (it.cat === 'catitem') { inv.cats = (inv.cats || []).concat([String(it.item)]); }   // 🐱 고양이 꾸미기
        if (['house', 'decor', 'title', 'catitem'].indexOf(it.cat) >= 0) { writeRows_(db, ['inv']); cacheDrop_(['v:inv', 'room:' + name]); }
        result = it.name;
      }
    } else if (body.op === 'buyFurn') {
      const f = findFurn_(eco, String(body.item || ''));
      if (!f || !(f.price > 0)) error = 'noitem';
      else if (bal() < f.price) error = 'poor';
      else if (f.kind !== 'furn' && (inv.skins || []).indexOf(f.id) >= 0) error = 'owned';
      else {
        if (!T) addCoin_(name, -f.price, '구매: ' + f.name, '구매', '', rows);
        if (f.kind === 'furn') { inv.furn = inv.furn || {}; inv.furn[f.id] = (inv.furn[f.id] || 0) + 1; }
        else inv.skins = (inv.skins || []).concat([f.id]);
        writeRows_(db, ['inv']); result = f.name;
      }
    } else if (body.op === 'roomSave') {
      const lv = (((map.pub || {}).priv || {})[name] || {}).lv || 1;
      const r = cleanRoom_(body.room || {}, eco, inv, T ? 99 : lv);
      if (r.error) error = r.error; else { inv.room = r.room; writeRows_(db, ['inv']); cacheDrop_(['room:' + name]); result = 'ok'; }
    } else if (body.op === 'relocate') {         // 🏗️ Lv.7부터 집 옮기기 (다음 날 완공)
      const lv = (((map.pub || {}).priv || {})[name] || {}).lv || 1, plot = String(body.plot || '');
      const PLV = { F: 4, B: 5, M: 6, C: 8, P: 10, S: 0 }, okId = !!PLOT_PRICE_[plot];   // 🏙️ 시티 · 🌊 해변 · 🌲 숲 · 🛍️ 상점가 · ☁️ 하늘 정원 · 👑 선생님 특별 부지
      const pp = PLOT_PRICE_[plot] || [0, 0];
      if (plot && !okId) error = 'bad';
      else if (plot === 'S0' && !T) error = 'bad';
      else if (plot && inv.plot && inv.plot.id === plot) error = 'owned';
      else if (plot && lv < PLV[plot.charAt(0)] && !T) error = 'lv';
      else if (plot && !T && bal() < pp[0]) error = 'poor';
      else if (plot && Object.keys(map.inv).some(function (n) { return n !== name && map.inv[n] && map.inv[n].plot && map.inv[n].plot.id === plot; })) error = 'taken';
      else {
        const tmr = Utilities.formatDate(new Date(Date.now() + 86400000), 'Asia/Seoul', 'yyyy-MM-dd');
        if (plot && !T && pp[0]) addCoin_(name, -pp[0], '부지 구입: ' + plot, '구매', '', rows);
        inv.plot = plot ? { id: plot, ready: T ? todayStr_() : tmr } : null;
        writeRows_(db, ['inv']); cacheDrop_(['v:inv']); result = inv.plot;
      }
    } else if (body.op === 'equipHouse') {
      if (body.house === '' || (inv.houses || []).indexOf(body.house) >= 0) { inv.house = body.house || ''; writeRows_(db, ['inv']); cacheDrop_(['v:inv']); }
      else error = 'noitem';
    } else if (body.op === 'missionPick') {      // 🎯 오늘(이번 주) 할 미션 고르기 — 성공(승인) 전이면 missionCancel 로 취소할 수 있어요
      const m = (eco.missions || []).filter(function (x) { return x.id === body.mid; })[0];
      const pk = picksOf_(name), lim = eco.pickLimit || { daily: 3, weekly: 3 };
      const slot = m && m.cat === 'daily' ? 'd' : m && m.cat === 'weekly' ? 'w' : '';
      const pickable = m && slot && !NOPICK_FLOWS_[m.flow] && (m.flow || m.auto || m.req);   // 🎯 반 단위 미션 빼고는 모두 골라요
      if (!pickable) error = 'noitem';
      else if (pk[slot].ids.indexOf(m.id) >= 0) error = 'owned';
      else if (!T && pk[slot].ids.length >= (slot === 'd' ? lim.daily : lim.weekly)) error = 'pickfull';
      else if (m.flow === 'sign' && !String(body.subj || '').trim()) error = 'subj';
      else {
        pk[slot].ids.push(m.id); pk[slot].at = pk[slot].at || {}; pk[slot].at[m.id] = Date.now();
        if (m.flow === 'sign') { pk[slot].meta = pk[slot].meta || {}; pk[slot].meta[m.id] = { subj: String(body.subj).slice(0, 20) }; }
        props_().setProperty('pick:' + name, JSON.stringify(pk)); result = m.name;
      }
    } else if (body.op === 'missionCancel') {    // ↩ 내가 고른·신청한 미션 취소 (선생님 승인 · 성공 전까지만)
      const m = (eco.missions || []).filter(function (x) { return x.id === body.mid; })[0];
      const pk = picksOf_(name), key = m ? 'm:' + m.id + ':' + name + ':' + periodKey_(m.limit) : '';
      const reqs = readReqs_(function (r) { return r.name === name && r.itemId === body.mid && r.status === '대기'; });
      const slot = pk.d.ids.indexOf(body.mid) >= 0 ? 'd' : pk.w.ids.indexOf(body.mid) >= 0 ? 'w' : '';
      if (!m) error = 'noitem';
      else if (m.limit !== 'none' && rows.some(function (r) { return r.key === key; })) error = 'done';
      else if (!slot && !reqs.length) error = 'nopick';
      else {
        reqs.forEach(function (r) { const f = findRow_(REQ_SHEET, REQ_HEADER, r.id); if (f) f.sh.getRange(f.row, 7, 1, 2).setValues([['취소', "'" + nowStr_()]]); });
        if (slot) { pk[slot].ids = pk[slot].ids.filter(function (x) { return x !== m.id; }); if (pk[slot].at) delete pk[slot].at[m.id]; if (pk[slot].meta) delete pk[slot].meta[m.id]; props_().setProperty('pick:' + name, JSON.stringify(pk)); }
        result = m.name;
      }
    } else if (body.op === 'missionReq') {
      const m = (eco.missions || []).filter(function (x) { return x.id === body.mid; })[0];
      const pk0 = picksOf_(name);
      const key = m ? 'm:' + m.id + ':' + name + ':' + periodKey_(m.limit) : '';
      const pending = readReqs_(function (r) { return r.name === name && r.itemId === body.mid && r.status === '대기'; }).length;
      const sig = String(body.sig || ''), subj = m && m.flow === 'sign' ? String((((pk0.d.meta || {})[m.id]) || {}).subj || body.subj || '').slice(0, 20) : '';
      if (!m || (!m.req && m.flow !== 'sign') || AUTO_FLOWS_[m.flow]) error = m && AUTO_FLOWS_[m.flow] ? 'auto' : 'noitem';
      else if (!T && pk0.d.ids.indexOf(m.id) < 0 && pk0.w.ids.indexOf(m.id) < 0) error = 'nopick';
      else if (pending && !T) error = 'pending';
      else if (!T && m.limit !== 'none' && rows.some(function (r) { return r.key === key; })) error = 'done';
      else if (m.flow === 'sign' && (!/^data:image\/png;base64,/.test(sig) || sig.length > 48000 || !body.sure)) error = 'sig';
      else {
        const sh = sheet_(REQ_SHEET, REQ_HEADER), id = Number(props_().getProperty('reqSeq') || 0) + 1;
        props_().setProperty('reqSeq', String(id));
        sh.appendRow([id, "'" + nowStr_(), name, '미션', m.name + (subj ? ' · ' + subj : ''), m.coins, '대기', '', m.id]);
        if (m.flow === 'sign') sheet_(SIG_SHEET, SIG_HEADER).appendRow([id, subj, sig]);   // ✍️ 서명은 따로 보관
        result = m.name;
      }
    } else if (body.op === 'game') {
      const g = eco.game || {}, bet = Math.floor(Number(body.bet) || 0);
      const playsKey = 'plays:' + name + ':' + ds, plays = Number(props_().getProperty(playsKey) || 0);
      if (!T && !gameOpen_(g)) error = 'closed';
      else if (!T && (lim_('game', name, g.daily || 5) < 0 || (lim_('game', name, g.daily || 5) > 0 && plays >= lim_('game', name, g.daily || 5)))) error = 'limit';
      else if (!(bet >= 1 && bet <= (T ? 1000 : (lim_('bet', name, g.maxBet || 30) || 1000)))) error = 'bet';
      else if (bal() < bet) error = 'poor';
      else {
        let net = 0, detail = {};
        if (body.g === 'rps') {
          const hands = ['✊', '✌️', '✋'], me = hands.indexOf(body.pick);
          if (me < 0) error = 'bad';
          else {
            const ai = Math.floor(Math.random() * 3), diff = (me - ai + 3) % 3;   // 0 비김, 1 짐, 2 이김
            net = diff === 0 ? 0 : diff === 2 ? bet : -bet;
            detail = { me: hands[me], hana: hands[ai], res: diff === 0 ? 'draw' : diff === 2 ? 'win' : 'lose' };
          }
        } else if (body.g === 'cups') {
          const pick = Number(body.pick), ans = Math.floor(Math.random() * 3);
          if (!(pick >= 0 && pick <= 2)) error = 'bad';
          else { const win = pick === ans; net = win ? Math.round(bet * 1.5) : -bet; detail = { pick: pick, ans: ans, res: win ? 'win' : 'lose' }; }
        } else if (body.g === 'slot') {          // 🎰 같은 그림 3개 +4배 (🐾 3개 +9배) · 2개 +0.5배 · 아니면 -1배
          const sym = ['🐟', '🧶', '🐭', '🍡', '🐾'], reel = [0, 1, 2].map(function () { return sym[Math.floor(Math.random() * 5)]; });
          const same = reel[0] === reel[1] && reel[1] === reel[2], pair = !same && (reel[0] === reel[1] || reel[1] === reel[2] || reel[0] === reel[2]);
          net = same ? bet * (reel[0] === '🐾' ? 9 : 4) : pair ? Math.ceil(bet / 2) : -bet;
          detail = { reel: reel, res: same ? 'jackpot' : pair ? 'win' : 'lose' };
        } else if (body.g === 'coin') {          // 🪙 앞/뒤 맞히기 (반반) · 맞히면 +1배
          const pick = body.pick === 'tail' ? 'tail' : 'head', ans = Math.random() < 0.5 ? 'head' : 'tail';
          net = pick === ans ? bet : -bet; detail = { pick: pick, ans: ans, res: pick === ans ? 'win' : 'lose' };
        } else if (body.g === 'dice') {          // 🎲 숫자 맞히기 (1/6) · 맞히면 +4배
          const pick = Math.floor(Number(body.pick)), ans = 1 + Math.floor(Math.random() * 6);
          if (!(pick >= 1 && pick <= 6)) error = 'bad';
          else { net = pick === ans ? bet * 4 : -bet; detail = { pick: pick, ans: ans, res: pick === ans ? 'win' : 'lose' }; }
        } else error = 'bad';
        if (!error) {
          props_().setProperty(playsKey, String(plays + 1));
          const GN = { rps: '하나랑 가위바위보', cups: '츄르 컵 찾기', slot: '냥냥 슬롯', coin: '동전 앞뒤', dice: '주사위 맞히기' };
          if (net && !T) addCoin_(name, net, '게임: ' + GN[body.g], '게임', '', rows);
          result = detail; result.net = net;
        }
      }
    }
    const paid = body.op === 'coins' && !T && canSettle ? autoSettle_(name, eco, rows, map) : [];
    const tax = T || !canSettle ? null : plotTax_(name, inv, rows, db);
    const g = eco.game || {};
    const reqs = readReqs_(function (r) { return r.name === name; }).slice(-40).reverse();
    const sold = {}; (eco.shop || []).forEach(function (it) { if (it.stock > 0) sold[it.id] = soldCount_(it.id); });
    return {
      ok: true, error: error, result: result, balance: T ? 0 : bal(), unlimited: T,
      ledger: rows.filter(function (r) { return r.name === name; }).slice(-30).reverse().map(function (r) { return { t: r.t, amt: r.amt, why: r.why }; }),
      inv: inv, reqs: reqs, sold: sold,
      economy: { missions: eco.missions || [], shop: (eco.shop || []).filter(function (x) { return !x.off; }), game: { on: !!g.on || T, open: T || gameOpen_(g), maxBet: T ? 1000 : (lim_('bet', name, g.maxBet || 30) || 1000), daily: lim_('game', name, g.daily || 5), hours: g.hours || {} },
        furn: eco.furn || [], walls: eco.walls || [], floors: eco.floors || [], hana: eco.hana || {}, meeting: eco.meeting || {}, locked: eco.locked || {} },
      playsLeft: T ? 99 : (function () { const lm = lim_('game', name, g.daily || 5); return lm < 0 ? 0 : lm === 0 ? 99 : Math.max(0, lm - Number(props_().getProperty('plays:' + name + ':' + ds) || 0)); })(),
      claimed: rows.filter(function (r) { return r.name === name && r.key; }).map(function (r) { return r.key; }),
      undone: (function () { const u = {}; rows.forEach(function (r) { if (r.name === name && /^undo:/.test(r.key)) u[r.key.slice(5)] = 1; }); return rows.filter(function (r) { return u[r.id]; }).map(function (r) { return r.key; }); })(),
      picks: picksOf_(name), periods: { day: missionDay_(), week: missionWeek_() }, paid: paid, tax: tax, ban: T || !banOf_(name) ? null : (function () { let l = []; try { l = JSON.parse(props_().getProperty('banlog:' + todayStr_()) || '[]'); } catch (e) {} return l.filter(function (x) { return x.n === name; }).slice(-1)[0] || { at: '' }; })(),
      capUsed: capUsed_(eco), fund: fundPub_(rows, name), locker: lockerView_(name), tt: (map.config && map.config.timetable) || null, kids: kidNames_(map)
    };
  } finally { lock.releaseLock(); }
}
