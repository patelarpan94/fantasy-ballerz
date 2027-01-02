/* ============================================================================
   FANTASY BALLERZ BACKEND (Google Apps Script)
   One copy per site: UAT and Live each have their own Google Sheet with this
   file pasted into Extensions › Apps Script. Deploy › New deployment › Web app
   (Execute as: Me, Who has access: Anyone), then run setupTimers once.

   Storage: tab "docs", one row per document:
     col | id | rev | deleted | season | parts | json part 1 | json part 2 | …
   Text cells start with "~" so Sheets never reads them as numbers, dates or
   formulas. Every write bumps a global revision number (Script property REV);
   the app polls "what changed since revision N" and gets only those rows.

   ESPN: a 1-minute timer pulls box scores while games are on (from 1 hour
   before the first tip to 1 hour after the last final) and does a full pull
   (injuries, news, ESPN ownership, settings) once an hour. It tracks its own
   daily runtime and slows to every 2 minutes near Google's free limit.

   League jobs: the same timer runs waiver claims at their run time and
   settles trades whose vote or review hours are done, so nothing waits for
   someone to open the app (the app still does both as a backup).
   ============================================================================ */

var SEASON = '2026-27', SEASON_END = 160;
var DAY0 = Date.UTC(2026, 9, 19);            // day 0 of the 2026-27 calendar (Mon Oct 19)
var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba';
var TAB = 'docs', PART = 45000, HEAD = 6;
var ADMIN_COLS = {league: 1, badges: 1, secret: 1};   // commissioner-only writes
var FEED_COLS = {stats: 1, nba: 1, espn: 1, hist: 1, shots: 1, refresh: 1};   // ESPN data: any open app may write it, logged in or not
var TZ = 'America/New_York';
var DAILY_CAP = 85 * 60e3, SLOW_AT = 70 * 60e3;       // Google allows ~90 trigger-minutes a day
var JOB_COLS = {claims: 1, tx: 1, votes: 1, league: 1, waivers: 1};   // writes that can change when waivers or trades are due

/* ---------------------------------------------------------------- storage */
function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TAB);
  if (!sh) {
    sh = ss.insertSheet(TAB);
    sh.getRange(1, 1, 1, 7).setValues([['col', 'id', 'rev', 'deleted', 'season', 'parts', 'json (split across columns)']]);
    sh.setFrozenRows(1);
  }
  return sh;
}
function s_(v) { v = v == null ? '' : String(v); return v.charAt(0) === '~' ? v.slice(1) : v; }
function err_(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
function props_() { return PropertiesService.getScriptProperties(); }
function rev_() { return +props_().getProperty('REV') || 0; }

function index_(sh) {
  sh = sh || sheet_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, HEAD).getValues().map(function (r, k) {
    return {row: k + 2, c: s_(r[0]), i: s_(r[1]), rev: +r[2] || 0, del: !!+r[3], season: s_(r[4]), n: +r[5] || 0};
  });
}
function find_(idx, c, id) { for (var k = 0; k < idx.length; k++) if (idx[k].c === c && idx[k].i === id) return idx[k]; return null; }

// JSON text of each row, read in one block when there are many rows
function readJson_(sh, rows) {
  var out = {};
  if (!rows.length) return out;
  if (rows.length > 20) {
    var w = sh.getLastColumn(), all = sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues();
    rows.forEach(function (x) { out[x.row] = all[x.row - 2].slice(HEAD, HEAD + x.n).map(s_).join(''); });
  } else rows.forEach(function (x) {
    out[x.row] = x.n ? sh.getRange(x.row, HEAD + 1, 1, x.n).getValues()[0].map(s_).join('') : '';
  });
  return out;
}
function parse_(t) { try { return t ? JSON.parse(t) : null; } catch (e) { return null; } }

function getDoc_(c, id) {
  var sh = sheet_(), x = find_(index_(sh), c, id);
  if (!x || x.del) return null;
  return parse_(readJson_(sh, [x])[x.row]);
}
function getCol_(c) {
  var sh = sheet_(), rows = index_(sh).filter(function (x) { return x.c === c && !x.del; }), js = readJson_(sh, rows), out = {};
  rows.forEach(function (x) { var v = parse_(js[x.row]); if (v) out[x.i] = v; });
  return out;
}

// caller holds the lock. data null = delete. opt.ifRev: only write if the doc's
// current revision is exactly that (0 = it must not exist), for claims.
function write_(sh, idx, c, id, data, opt) {
  var cur = find_(idx, c, id);
  if (opt && opt.ifRev != null) { var have = cur && !cur.del ? cur.rev : 0; if (have !== +opt.ifRev) throw err_('taken'); }
  var rev = (opt && opt.rev) || rev_() + 1;
  var json = data == null ? '' : JSON.stringify(data), parts = [];
  for (var k = 0; k < json.length; k += PART) parts.push('~' + json.slice(k, k + PART));
  var row = cur ? cur.row : sh.getLastRow() + 1;
  var vals = ['~' + c, '~' + id, rev, data == null ? 1 : 0, '~' + ((data && data.season) || ''), parts.length].concat(parts);
  var width = Math.max(vals.length, HEAD + (cur ? cur.n : 0));
  while (vals.length < width) vals.push('');
  if (width > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(row, 1, 1, width).setValues([vals]);
  var ent = {row: row, c: c, i: id, rev: rev, del: data == null, season: (data && data.season) || '', n: parts.length};
  if (cur) idx[idx.indexOf(cur)] = ent; else idx.push(ent);
  return rev;
}
// the REV property moves only after the rows are saved, so a reader that sees
// revision N always finds every row up to N
function commit_(rev) { SpreadsheetApp.flush(); props_().setProperty('REV', String(rev)); }

function locked_(fn) {
  var l = LockService.getScriptLock();
  l.waitLock(25000);
  try { return fn(); } finally { l.releaseLock(); }
}
function merge_(a, b) {
  var o = {}, k;
  for (k in a) o[k] = a[k];
  for (k in b) {
    var v = b[k];
    o[k] = v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? merge_(o[k], v) : v;
  }
  return o;
}
function same_(a, b) {   // equal apart from the "at" timestamp
  var x = {}, y = {}, k;
  for (k in a) if (k !== 'at') x[k] = a[k];
  for (k in b) if (k !== 'at') y[k] = b[k];
  return JSON.stringify(x) === JSON.stringify(y);
}
// server-side save used by the ESPN pull: skips the write when nothing changed
function putDoc_(c, id, data) {
  return locked_(function () {
    var sh = sheet_(), idx = index_(sh), cur = find_(idx, c, id);
    if (cur && !cur.del) { var old = parse_(readJson_(sh, [cur])[cur.row]); if (old && same_(old, data)) return false; }
    commit_(write_(sh, idx, c, id, data));
    return true;
  });
}

/* ------------------------------------------------------------ access codes */
function hex_(bytes) { return bytes.map(function (b) { return ((b + 256) % 256).toString(16); }).map(function (h) { return h.length < 2 ? '0' + h : h; }).join(''); }
// the app only ever sees sha256(code hash), so the badge list can't be used to log in
function bid_(h) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(h), Utilities.Charset.UTF_8)); }
function badges_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('badges');
  if (hit) return JSON.parse(hit);
  var b = getCol_('badges');
  try { cache.put('badges', JSON.stringify(b), 300); } catch (e) {}
  return b;
}
/* ---------------------------------------------------------------- logins
   Each team (and the commissioner) owns a password once it has claimed one
   with the commissioner's 6-digit code. Accounts live in Script properties
   (never in the Sheet, so no one can sync them): ACCT_<tN|commish> =
   {pw, salt, fails, locked, sess}. A login hands the phone a session token;
   only its sha256 is kept (SESS_<hash>). Once a team has a password, its
   6-digit code stops working. No emails: 10 wrong passwords lock a team
   until the commissioner gives it a new code in Settings (the commissioner
   never locks). */
var SESSION_DAYS = 60, LOCK_FAILS = 10;
function acct_(k) { return parse_(props_().getProperty('ACCT_' + k)) || {}; }
function saveAcct_(k, a) { props_().setProperty('ACCT_' + k, JSON.stringify(a)); }
function pwHash_(salt, pw) {
  var h = salt + '|' + pw;
  for (var i = 0; i < 200; i++) h = bid_(h + '|' + salt);
  return h;
}
function token_() { return bid_(Utilities.getUuid() + Utilities.getUuid() + Date.now()); }
function newSession_(k) {
  var t = token_(), P = props_();
  P.setProperty('SESS_' + bid_(t), JSON.stringify({k: k, at: Date.now()}));
  var a = acct_(k); a.sess = (a.sess || []).concat([bid_(t)]).slice(-12); saveAcct_(k, a);
  return t;
}
function dropSessions_(k) {
  var a = acct_(k), P = props_();
  (a.sess || []).forEach(function (x) { P.deleteProperty('SESS_' + x); });
  a.sess = []; saveAcct_(k, a);
}
function session_(t) {
  if (!t) return null;
  var x = parse_(props_().getProperty('SESS_' + bid_(t)));
  if (!x || Date.now() - x.at > SESSION_DAYS * 864e5) return null;
  return x.k;
}
function keyRole_(k) { return k === 'commish' ? {role: 'commish', team: null} : {role: 'team', team: k}; }
function who_(h, s) {
  var B = badges_(), any = false;
  for (var k in B) if (B[k].role === 'commish') any = true;
  if (s) {
    var sk = session_(s);
    if (!sk) return {h: null, b: null, commish: false, setup: !any, expired: true};
    var r = keyRole_(sk);
    return {h: null, b: r, team: r.team, commish: r.role === 'commish', setup: false};
  }
  var b = h ? B[h] || null : null;
  // a team with a password no longer logs in with its code
  if (b && acct_(b.role === 'commish' ? 'commish' : b.team).pw) return {h: h, b: null, commish: false, setup: !any, retired: true};
  return {h: h, b: b, team: b ? b.team : null, commish: !!b && b.role === 'commish', setup: !any};
}
function canWrite_(who, c, op) {
  if (who.setup) return true;                  // brand-new Sheet: anyone can set it up or import
  if (FEED_COLS[c] && op !== 'del') return true;
  if (!who.b) return false;
  return !ADMIN_COLS[c] || who.commish;
}
function badgeFor_(k) {
  var B = badges_();
  for (var h in B) if (k === 'commish' ? B[h].role === 'commish' : B[h].team === k) return h;
  return null;
}
function validPw_(pw) { if (!pw || String(pw).length < 6) throw err_('weak', 'Use at least 6 characters.'); return String(pw); }
function league_() { return getDoc_('league', SEASON) || {}; }
function keyOk_(k) { return k === 'commish' || (league_().teams || []).some(function (t) { return t.id === k; }); }

// what the login screen needs: which teams have a password, and which are locked out
function accts_(who) {
  var out = {}, keys = ['commish'].concat((league_().teams || []).map(function (t) { return t.id; }));
  keys.forEach(function (k) { var a = acct_(k); out[k] = {pw: !!a.pw, locked: !!a.locked}; });
  return {accts: out};
}
function auth_(b, who) {
  var k = String(b.k || ''), a;
  if (b.op !== 'acctme' && b.op !== 'logout' && !keyOk_(k)) throw err_('bad_request', 'Unknown team.');
  switch (b.op) {
    case 'login':
      a = acct_(k);
      if (!a.pw) throw err_('no_pw', 'This team hasn\'t set a password yet. Use the 6-digit code from the commissioner.');
      var cm = k === 'commish', LOCKED = 'Locked out after ' + LOCK_FAILS + ' wrong passwords. Ask the commissioner for a new 6-digit code.';
      if (!cm && a.locked) throw err_('locked', LOCKED);
      if (pwHash_(a.salt, String(b.pw || '')) !== a.pw) {
        if (cm) { logAccess_(k, 'wrong password', b); throw err_('bad_pw', 'Wrong password.'); }
        a.fails = (a.fails || 0) + 1; if (a.fails >= LOCK_FAILS) a.locked = true;
        saveAcct_(k, a);
        logAccess_(k, a.locked ? 'locked out' : 'wrong password', b);
        if (a.locked) throw err_('locked', LOCKED);
        var left = LOCK_FAILS - a.fails;
        throw err_('bad_pw', 'Wrong password.' + (left <= 5 ? ' ' + left + (left === 1 ? ' try' : ' tries') + ' left before it locks.' : ''));
      }
      a.fails = 0; delete a.lockUntil; saveAcct_(k, a);
      logAccess_(k, 'login', b);
      return {s: newSession_(k), k: k};
    case 'checkcode':                            // the login screen checks a 6-digit code with the server, never a cached copy
      a = acct_(k);
      if (a.pw && !(k !== 'commish' && a.locked)) throw err_('has_pw', 'This team already has a password. Log in with it.');
      if (a.locked && k !== 'commish') throw err_('locked', 'Locked out after ' + LOCK_FAILS + ' wrong passwords. Ask the commissioner for a new 6-digit code.');
      if (!b.h || badgeFor_(k) !== b.h) throw err_('bad_code', 'That code doesn\'t match ' + (k === 'commish' ? 'the commissioner' : 'this team') + '.');
      return {ok: true};
    case 'claim':                                // first password, proven with the team's 6-digit code
      a = acct_(k);
      if (a.pw) throw err_('has_pw', 'This team already has a password. Log in with it, or ask the commissioner for a new code.');
      var h = badgeFor_(k);
      if (!h || h !== b.h) throw err_('bad_code', 'That code doesn\'t match this team.');
      a.salt = token_().slice(0, 16); a.pw = pwHash_(a.salt, validPw_(b.pw)); a.fails = 0; delete a.locked;
      saveAcct_(k, a); CacheService.getScriptCache().remove('badges');
      logAccess_(k, 'first login', b);
      return {s: newSession_(k), k: k};
    case 'acctme':                               // a logged-in phone changes its own password
      var mk = who.commish ? 'commish' : who.team;
      if (!mk || !who.b || who.h) throw err_('denied', 'Log in with your password first.');
      a = acct_(mk);
      a.salt = token_().slice(0, 16); a.pw = pwHash_(a.salt, validPw_(b.pw));
      saveAcct_(mk, a);
      return {ok: true};
    case 'acctadmin':                            // the commissioner clears a team's password and lock (after giving it a new code)
      if (!who.commish) throw err_('denied', 'Only the commissioner can do that.');
      if (b.reset) { a = acct_(k); ['pw', 'salt', 'reset', 'locked', 'fails', 'lockUntil', 'email', 'sent'].forEach(function (x) { delete a[x]; }); saveAcct_(k, a); dropSessions_(k); }
      CacheService.getScriptCache().remove('badges');
      return {ok: true};
    case 'logout':
      if (who.b) logAccess_(who.commish ? 'commish' : who.team, 'logout', b);
      if (b.s) props_().deleteProperty('SESS_' + bid_(b.s));
      return {ok: true};
  }
}

// who may change what: teams only touch their own lineup, claims, offers, votes and picks
function own_(who, c, id, v, old, op) {
  if (who.setup || who.commish) return true;
  if (FEED_COLS[c]) return op !== 'del';
  var T = who.team;
  if (!T) return false;
  var mine = function (x) { return !!x && x === T; };
  switch (c) {
    case 'queue': return id.slice(-(T.length + 1)) === '_' + T;
    case 'lineups':
      if (id.slice(-(T.length + 1)) === '_' + T) return true;
      // "set my lineup every day": the first open app fills in today's lineup for a team that turned it on
      var d0 = String(todaySp_()), ks = Object.keys(v || {}), ss = Object.keys((v && v.snaps) || {});
      return op === 'update' && !!old && !!old.auto && ks.length === 1 && ks[0] === 'snaps' && ss.length === 1 && ss[0] === d0 && !(old.snaps || {})[d0];
    case 'prefs': return id === T;
    case 'votes': case 'pickem': return op === 'del' ? !!old && mine(old.team) : mine(v && v.team) && (!old || mine(old.team));
    case 'claims':
      if (op === 'set') return mine(v && v.team) && (!old || mine(old.team));
      if (old && mine(old.team)) return true;
      // the waiver run (any open app) only marks claims won, lost or failed
      return !!old && old.status === 'pending' && Object.keys(v || {}).every(function (f) { return f === 'status' || f === 'why' || f === 'ranAt'; });
    case 'picks':
      if (op === 'del') return false;
      return mine(v && v.team) || !!(v && v.auto);
    case 'chat':
      return !!v && (v.from === T || v.from === 'sys');
    case 'tx':
      if (op === 'del') return false;
      if (!old) {
        if (!v) return false;
        if (v.type === 'trade') { var dl = tradeCfg_(league_()).deadline; return mine(v.from) && v.status === 'proposed' && !v.reverses && !(dl && Date.now() >= dl); }
        if (v.role === 'waiver') { var cl = v.claim ? getDoc_('claims', v.claim) : null; return !!cl && cl.team === v.team && cl.add === v.add; }
        if (v.add && pendingClaim_(v.add)) return false;            // still on waivers: his claims run first
        return mine(v.team) && v.role !== 'commish' && !v.forced;
      }
      if (old.type !== 'trade') return false;
      var st = v && v.status;
      if (v && v.resolved === 'commish') return false;
      if (old.status === 'proposed' && (st === 'review' || st === 'accepted')) { var d2 = tradeCfg_(league_()).deadline; if (d2 && Date.now() >= d2) return false; }   // past the trade deadline
      if (st === 'accepted' && v.resolved === 'none') return old.status === 'proposed' && mine(old.to) && tradeCfg_(league_()).review === 'none';
      if (st === 'review' || st === 'rejected' || st === 'countered') return old.status === 'proposed' && mine(old.to);
      if (st === 'cancelled') return old.status === 'proposed' && mine(old.from);
      // the vote or the review clock settles a trade under review, from any open app
      return old.status === 'review';
  }
  return true;   // automation: stats, nba, espn, hist, shots, refresh, waivers, trivia
}

/* -------------------------------------------------------------- usage log
   2.24: the commissioner's League › Usage log. Every app open (and every
   return after 30+ minutes away), login, failed login and logout is one row
   in its own tab "access", outside the synced "docs" tab so it never reaches
   other phones. Who is worked out here from the session, never taken from
   the phone. Device and rough place (city from a free IP lookup, or off, per
   the commissioner's setting) come from the phone. No IP addresses are kept.
     Time (ET) | ms | who | team | what | device | where | device id      */
var ACCESS_TAB = 'access', ACCESS_KEEP = 20000, ACCESS_HEAD = ['Time (ET)', 'ms', 'Who', 'Team', 'What', 'Device', 'Where', 'Device id'];
function accessSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(ACCESS_TAB);
  if (!sh) { sh = ss.insertSheet(ACCESS_TAB); sh.getRange(1, 1, 1, ACCESS_HEAD.length).setValues([ACCESS_HEAD]); sh.setFrozenRows(1); }
  return sh;
}
// text from a phone: short, one line, and never a formula
function clean_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/^[=+\-@\s]+/, '').slice(0, n || 60); }
function logAccess_(k, what, b) {
  try {
    b = b || {};
    var L = league_(), now = Date.now(), dev = clean_(b.dev, 24), name = k === 'commish' ? 'Commissioner' : k ? teamName_(L, k) : 'Logged out';
    var row = [Utilities.formatDate(new Date(now), TZ, 'yyyy-MM-dd H:mm'), now, k || '', name, what, clean_(b.ua), clean_(b.where), dev];
    locked_(function () {
      var sh = accessSheet_(), r = sh.getLastRow() + 1;
      if (r > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
      sh.getRange(r, 1, 1, row.length).setValues([row]);
      // keep the newest rows only (about a season of normal use)
      if (r > ACCESS_KEEP + 2000) {
        var n = r - 1, all = sh.getRange(2, 1, n, row.length).getValues().slice(n - ACCESS_KEEP);
        sh.getRange(2, 1, n, row.length).clearContent();
        sh.getRange(2, 1, all.length, row.length).setValues(all);
      }
    });
  } catch (x) {}
}
// the phone says hello when the app opens or comes back; repeats within 10 minutes count once
function hello_(b, who) {
  var k = who.b ? (who.commish ? 'commish' : who.team) : '', ev = b.ev === 'back' ? 'back' : 'open';
  var C = CacheService.getScriptCache(), key = 'HI_' + bid_(k + '|' + clean_(b.dev, 24)).slice(0, 24);
  if (C.get(key)) return {ok: true, dup: true};
  C.put(key, '1', 600);
  logAccess_(k, ev === 'back' ? 'came back' : 'opened app', b);
  return {ok: true};
}
function accessLog_(days) {
  days = Math.max(1, Math.min(400, +days || 30));
  var sh = accessSheet_(), n = sh.getLastRow() - 1, since = Date.now() - days * 864e5;
  if (n < 1) return {rows: [], since: since};
  var all = sh.getRange(2, 1, n, ACCESS_HEAD.length).getValues(), rows = [];
  for (var i = all.length - 1; i >= 0; i--) {
    var r = all[i], at = +r[1] || 0;
    if (at < since) break;
    rows.push([at, String(r[2] || ''), String(r[4] || ''), String(r[5] || ''), String(r[6] || ''), String(r[7] || '')]);
  }
  return {rows: rows, since: since};
}

/* --------------------------------------------------------------------- API */
function doGet(e) {
  var q = (e && e.parameter) || {};
  if (q.ai) return ContentService.createTextOutput(aiText_(q)).setMimeType(ContentService.MimeType.TEXT);   // 2.88 live data link for Claude
  return out_({ok: true, app: 'Fantasy Ballerz', rev: rev_(), season: SEASON});
}
// BUG-378 (Arp: no new accounts): a plain read-only page of one team's data plus standings and free agents,
// that Claude reads from a link in the Ask Claude message. Same "ai" doc the connector serves.
function aiText_(q) {
  var ai = getDoc_('ai', SEASON);
  if (!ai || !ai.teams) return 'Fantasy Ballerz: no data yet. Someone in the league needs to open the app while logged in.';
  var age = Math.round((Date.now() - (ai.at || 0)) / 60000), ids = Object.keys(ai.teams), k = String(q.ai), out = [];
  out.push('FANTASY BALLERZ LEAGUE DATA (ESPN head-to-head categories), updated ' + Utilities.formatDate(new Date(ai.at || 0), 'America/New_York', 'EEE MMM d, h:mm a') + ' ET (' + (age < 1 ? 'just now' : age < 120 ? age + ' min ago' : Math.round(age / 60) + ' hours ago') + ').');
  out.push('Teams: ' + ids.map(function (i) { return i + '. ' + ai.teams[i].name + (ai.teams[i].rec ? ' (' + ai.teams[i].rec + ')' : ''); }).join('; '));
  if (ai.teams[k]) out.push('\n=== TEAM ' + k + ': ' + ai.teams[k].name + ' ===\n' + ai.teams[k].text);
  if (q.all) ids.forEach(function (i) { if (i !== k) out.push('\n=== TEAM ' + i + ': ' + ai.teams[i].name + ' ===\n' + ai.teams[i].text); });
  out.push('\n=== LEAGUE ===\n' + (ai.league || ''));
  return out.join('\n');
}
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({error: 'bad_request'}); }
  if (b && b.jsonrpc) return mcpOut_(b);       // Claude connector (MCP), see mcp_ below
  try { return out_(api_(b)); }
  catch (x) { return out_({error: x.code || 'server', message: String(x.message || x)}); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function api_(b) {
  var who = who_(b.h, b.s);
  switch (b.op) {
    case 'accts': return accts_(who);
    case 'login': case 'checkcode': case 'claim': case 'acctme': case 'acctadmin': case 'logout': return auth_(b, who);
    case 'sync': return sync_(b.cols || {}, who);
    case 'get': return get_(b.c, b.i, who);
    case 'set': case 'update': case 'del': return mutate_(b, who);
    case 'import': return import_(b.docs || [], who);
    case 'pull':
      if (!who.commish) throw err_('denied', 'Only the commissioner can start a pull.');
      return {msg: pullNow_()};
    case 'hello': return hello_(b, who);
    case 'accesslog':
      if (!who.commish) throw err_('denied', 'Only the commissioner can see the usage log.');
      return accessLog_(b.days);
    case 'info': return {rev: rev_(), setup: who.setup, me: who.b ? who.b.role : null, team: who.team || null, expired: !!who.expired, retired: !!who.retired, timers: ScriptApp.getProjectTriggers().length};
  }
  throw err_('bad_request', 'Unknown op ' + b.op);
}

// everything in the asked collections newer than the revision the app already has
function sync_(cols, who) {
  var R = rev_(), need = false, c;
  for (c in cols) if ((+cols[c] || 0) < R) need = true;
  if (!need) return {rev: R, docs: []};
  var sh = sheet_(), rows = index_(sh).filter(function (x) {
    return cols.hasOwnProperty(x.c) && x.rev > (+cols[x.c] || 0) && (x.c !== 'secret' || who.commish);
  });
  var js = readJson_(sh, rows.filter(function (x) { return !x.del; })), docs = [];
  rows.forEach(function (x) {
    var v = x.del ? null : parse_(js[x.row]);
    if (!x.del && !v) return;
    docs.push({c: x.c, i: x.c === 'badges' ? bid_(x.i) : x.i, r: x.rev, d: x.del ? 1 : 0, v: v});
  });
  return {rev: R, docs: docs};
}
function get_(c, id, who) {
  if (c === 'secret' && !who.commish) return {v: null, r: 0};
  var sh = sheet_(), x = find_(index_(sh), c, id);
  if (!x || x.del) return {v: null, r: 0};
  return {v: parse_(readJson_(sh, [x])[x.row]), r: x.rev};
}
function mutate_(b, who) {
  var c = String(b.c || ''), id = String(b.i || '');
  if (!c || !id) throw err_('bad_request');
  if (who.expired) throw err_('session', 'You were logged out. Log in again.');
  if (who.retired) throw err_('retired', 'Your team uses a password now. Log in again.');
  if (!canWrite_(who, c, b.op)) throw err_('denied', ADMIN_COLS[c] ? 'Only the commissioner can change that.' : 'Log in with your team code first.');
  var res = locked_(function () {
    var sh = sheet_(), idx = index_(sh);
    if (!who.commish && !who.setup) {
      var at = find_(idx, c, id), was = at && !at.del ? parse_(readJson_(sh, [at])[at.row]) : null;
      if (!own_(who, c, id, b.v, was, b.op)) throw err_('denied', 'That belongs to another team.');
    }
    if (c === 'badges' && b.op === 'del') {      // the app deletes badges by their public id
      idx.forEach(function (x) { if (x.c === 'badges' && bid_(x.i) === id) id = x.i; });
    }
    var v = b.v;
    if (b.op === 'update') {
      var cur = find_(idx, c, id), old = cur && !cur.del ? parse_(readJson_(sh, [cur])[cur.row]) : null;
      if (!old) throw err_('not-found', 'No document ' + c + '/' + id);
      v = merge_(old, v || {});
    }
    var r = write_(sh, idx, c, id, b.op === 'del' ? null : v, {ifRev: b.ifRev});
    commit_(r);
    if (JOB_COLS[c]) props_().setProperty('JOBS_DIRTY', '1');
    return {r: r, v: b.op === 'update' ? v : undefined, i: c === 'badges' ? bid_(id) : id};
  });
  if (c === 'badges') CacheService.getScriptCache().remove('badges');
  return res;
}
// bulk load from a backup file (setup page). Only on a Sheet with no
// commissioner yet, or by the commissioner.
function import_(docs, who) {
  if (!who.setup && !who.commish) throw err_('denied', 'Only the commissioner can import.');
  var n = locked_(function () {
    var sh = sheet_(), idx = index_(sh), rev = rev_(), fresh = [], width = HEAD;
    docs.forEach(function (d) {
      var c = String(d.c), id = String(d.i);
      if (find_(idx, c, id)) { write_(sh, idx, c, id, d.v, {rev: ++rev}); return; }
      var json = JSON.stringify(d.v), parts = [];
      for (var k = 0; k < json.length; k += PART) parts.push('~' + json.slice(k, k + PART));
      var row = ['~' + c, '~' + id, ++rev, 0, '~' + ((d.v && d.v.season) || ''), parts.length].concat(parts);
      width = Math.max(width, row.length); fresh.push(row);
      idx.push({row: -1, c: c, i: id});
    });
    if (fresh.length) {
      fresh.forEach(function (r) { while (r.length < width) r.push(''); });
      var start = sh.getLastRow() + 1, need = start + fresh.length - 1;
      if (width > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
      if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 100);
      sh.getRange(start, 1, fresh.length, width).setValues(fresh);
    }
    commit_(rev);
    props_().setProperty('JOBS_DIRTY', '1');
    return docs.length;
  });
  CacheService.getScriptCache().remove('badges');
  return {n: n, rev: rev_()};
}

/* ------------------------------------------------------------------ setup */
// Run once from the editor (pick "setup", press Run): loads the league from
// "<this Sheet's name> backup.json.gz" in your Drive if the Sheet is empty,
// starts the 1-minute timer and does a first full ESPN pull.
function setup() {
  var sh = sheet_(), idx = index_(sh), hasPicks = idx.some(function (x) { return x.c === 'picks'; });
  // an empty Sheet, or one with only the blank league the app makes when opened before setup
  if (!hasPicks && idx.length < 20) {
    var name = SpreadsheetApp.getActiveSpreadsheet().getName() + ' backup.json.gz', it = DriveApp.getFilesByName(name);
    if (!it.hasNext()) throw new Error('Put "' + name + '" in your Google Drive first.');
    if (idx.length) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
    var blob = it.next().getBlob().setContentType('application/x-gzip');
    var data = JSON.parse(Utilities.ungzip(blob).getDataAsString());
    Logger.log('Imported ' + import_(data.docs, {setup: true}).n + ' league documents.');
  }
  setupTimers();
}
/* ------------------------------------------------------------------ timers */
// forgot the commissioner password? Run this from the Apps Script editor, then log in with the commissioner's 6-digit code
function resetCommishPassword() {
  var a = acct_('commish'); ['pw', 'salt', 'reset', 'locked', 'fails', 'lockUntil', 'email', 'sent'].forEach(function (x) { delete a[x]; });
  saveAcct_('commish', a); dropSessions_('commish'); CacheService.getScriptCache().remove('badges');
  Logger.log('Commissioner password cleared. Log in with the commissioner 6-digit code and pick a new one.');
}
function setupTimers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create();
  props_().deleteProperty('LAST_FULL');
  Logger.log(runSync_(true, 40) || 'A pull is already running.');
  Logger.log('Timer on. Now Deploy › New deployment › Web app.');
}
function stopTimers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
}
function tick() {
  var P = props_(), now = Date.now(), dk = 'RT_' + etDate_(now);
  if (jobsDue_(now)) {                                               // waivers and trades first: they never wait for a game window
    var j0 = Date.now();
    try { leagueJobs_(now); } catch (e) { Logger.log('league jobs failed: ' + e); }
    finally { P.setProperty(dk, String((+P.getProperty(dk) || 0) + Date.now() - j0)); }
  }
  var used = +P.getProperty(dk) || 0;
  if (used > DAILY_CAP) return;                                     // out of free runtime: wait for tomorrow
  if (used > SLOW_AT && Math.floor(now / 60e3) % 2) return;          // close to it: every 2 minutes
  var full = now - (+P.getProperty('LAST_FULL') || 0) >= 59.5 * 60e3;
  // First to the wire (2.50): injury news every 5 minutes from 9 AM to 1 AM ET, so a new absence shows within minutes
  var hr = +Utilities.formatDate(new Date(now), TZ, 'H');
  if (!full && (hr >= 9 || hr < 1) && now - (+P.getProperty('LAST_INJ') || 0) >= 4.5 * 60e3 && now - (+P.getProperty('BUSY') || 0) >= 4 * 60e3) {
    var i0 = Date.now();
    try { injWatch_(now); } catch (e) { Logger.log('injury watch failed: ' + e); }
    finally { P.setProperty('LAST_INJ', String(now)); P.setProperty(dk, String((+P.getProperty(dk) || 0) + Date.now() - i0)); }
  }
  if (!full && !inWindow_(now)) return;                             // no game on: no ESPN call
  var t0 = Date.now();
  try { runSync_(full); }
  finally { P.setProperty(dk, String((+P.getProperty(dk) || 0) + Date.now() - t0)); }
}
function pullNow_() { return runSync_(true, 8) || 'A pull is already running. New data shows in a minute.'; }
function runSync_(full, maxDays) {
  var P = props_(), busy = +P.getProperty('BUSY') || 0;
  if (Date.now() - busy < 4 * 60e3) return null;                    // one pull at a time
  P.setProperty('BUSY', String(Date.now()));
  try {
    var msg = syncEspn_(full, maxDays);
    if (full) { P.setProperty('LAST_FULL', String(Date.now())); cleanup_(); }
    return msg;
  } finally { P.deleteProperty('BUSY'); }
}
function cleanup_() {
  var P = props_(), keep = 'RT_' + etDate_(Date.now()), all = P.getProperties();
  for (var k in all) if (k.indexOf('RT_') === 0 && k !== keep) P.deleteProperty(k);
}
// game window: 1 hour before the first tip until 1 hour after the last final
function inWindow_(now) {
  var M = meta_(), T = todaySp_();
  for (var sp = T - 1; sp <= T; sp++) {
    var t = M.tips[sp], d = M.days[sp] || {};
    if (!t) continue;
    if (now < t[0] - 60 * 60e3) continue;
    if (!d.final || now <= (d.finalAt || 0) + 60 * 60e3) return true;
  }
  return false;
}
// per-day bookkeeping so the timer doesn't reread every stats doc:
// days[sp] = {final, finalAt, hist}, tips[sp] = [first tip ms, last tip ms]
function meta_() {
  var P = props_(), m = parse_(P.getProperty('META'));
  if (m) return m;
  m = {days: {}, tips: {}};
  var st = getCol_('stats');
  for (var id in st) { var d = st[id]; if (d.sp != null) m.days[d.sp] = {final: !!d.final, finalAt: d.at || 0, hist: !!d.hist}; }
  saveMeta_(m);
  return m;
}
function saveMeta_(m) {
  var T = todaySp_();
  for (var k in m.tips) if (+k < T - 3) delete m.tips[k];
  props_().setProperty('META', JSON.stringify(m));
}

/* ------------------------------------------------------ waivers and trades */
// The 1-minute timer runs waiver claims at their run time and settles trades
// whose vote or review hours are done, so nobody has to open the app for them.
// Same rules as the app (src/k_waivers.js runWaivers, src/c_views.js
// settleTrades), which still does both as a backup if the timer is off.
// Off while the league mirrors ESPN.
var CAL = [[1,1,6],[2,7,13],[3,14,20],[4,21,27],[5,28,34],[6,35,41],[7,42,48],[8,49,55],[9,56,62],[10,63,69],[11,70,76],[12,77,83],[13,84,90],[14,91,97],[15,98,104],[16,105,111],[17,112,118],[18,119,132],[19,133,139],[20,140,146],[21,147,153],[22,154,160]];
var WAIVER_STALE = 5 * 60e3;
var WAIVER_DEFAULT = {type: 'rolling', hours: 24, days: [0], hour: 8, budget: 100, minBid: 1};
var DOW_ = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON_ = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function tnum_(id) { return +String(id).replace(/\D/g, ''); }
function weekOf_(sp) { for (var k = 0; k < CAL.length; k++) if (sp >= CAL[k][1] && sp <= CAL[k][2]) return CAL[k][0]; return sp < 1 ? 1 : CAL[CAL.length - 1][0]; }
// the pickup limit counts per matchup (default), per day or per season
function addPeriod_(L, d) { return L.addMode === 'day' ? 'd' + d : L.addMode === 'season' ? 's' : 'w' + weekOf_(d); }
// BUG-328: 'mday' = ESPN "N per matchup (for 7-day matchups)": the limit is N x days in the matchup, used on any day
function addLimitFor_(L, d) {
  var lim = +L.addLimit || 0; if (!lim || L.addMode !== 'mday') return lim;
  var w = weekOf_(d); for (var k = 0; k < CAL.length; k++) if (CAL[k][0] === w) return lim * (CAL[k][2] - CAL[k][1] + 1);
  return lim * 7;
}
function fmtET_(ms) {     // "Sun, Nov 1, 8:00 AM ET", like the app
  var d = etDate_(ms).split('-'), hm = Utilities.formatDate(new Date(ms), TZ, 'H:m').split(':');
  var w = new Date(Date.UTC(+d[0], +d[1] - 1, +d[2])).getUTCDay();
  return DOW_[w] + ', ' + MON_[+d[1] - 1] + ' ' + (+d[2]) + ', ' + fmtTime_(+hm[0] * 60 + +hm[1]) + ' ET';
}
function teamName_(L, id) { var t = (L.teams || []).filter(function (x) { return x.id === id || tnum_(x.id) === tnum_(id); })[0]; return t ? t.name : String(id); }

function jobsDue_(now) { var P = props_(); return !!P.getProperty('JOBS_DIRTY') || now >= (+P.getProperty('JOBS_DUE') || 0); }
function pendingClaim_(n) {
  var C = getCol_('claims');
  for (var id in C) if (C[id].season === SEASON && C[id].status === 'pending' && C[id].add === n) return true;
  return false;
}

// everything the jobs read, from one look at the Sheet
function jobDocs_(sh, idx) {
  var want = {league: 1, picks: 1, tx: 1, lineups: 1, claims: 1, waivers: 1, votes: 1, nba: 1, chat: 1};
  var rows = idx.filter(function (x) { return want[x.c] && !x.del && (x.c !== 'chat' || x.i.indexOf('sys_') === 0); });
  var js = readJson_(sh, rows), D = {picks: [], tx: [], claims: [], votes: [], lineups: {}, waivers: {}, chat: {}, league: null, nba: null};
  rows.forEach(function (x) {
    var v = parse_(js[x.row]);
    if (!v) return;
    if (x.c === 'league') { if (x.i === SEASON) D.league = v; return; }
    if (x.c === 'chat') { D.chat[x.i] = v; return; }
    if (v.season !== SEASON) return;
    v.id = x.i;
    if (x.c === 'nba') D.nba = v;
    else if (x.c === 'lineups') D.lineups[tnum_(x.i.split('_').pop())] = v;
    else if (x.c === 'waivers') D.waivers[x.i] = v;
    else D[x.c].push(v);
  });
  return D;
}

// who owns whom: draft picks, then adds, drops and accepted trades in order (the app's buildOwnership)
function leagueOwn_(L, D, TODAY) {
  var OWN = {}, TXLOG = [], MAX = SLOT_KEYS.reduce(function (s, k) { return s + (+(L.slots || {})[k] || 0); }, 0);
  var ownerNow = function (n) { var iv = (OWN[n] || []).filter(function (i) { return i.to === Infinity; })[0]; return iv ? iv.team : 0; };
  var rosterNow = function (T) { return Object.keys(OWN).filter(function (n) { return ownerNow(n) === T; }); };
  var add = function (n, T, from) { (OWN[n] = OWN[n] || []).push({team: T, from: from, to: Infinity}); };
  var end = function (n, T, day) { var iv = (OWN[n] || []).filter(function (i) { return i.team === T && i.to === Infinity; })[0]; if (iv) iv.to = day; };
  D.picks.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (p) { if (!ownerNow(p.player)) add(p.player, tnum_(p.team), 0); });
  var used = {}, wk = function (T, d) { return T + '_' + addPeriod_(L, d); };
  D.tx.filter(function (t) { return t.type !== 'trade' || t.status === 'accepted'; })
    .sort(function (a, b) { return (a.eff || a.at) - (b.eff || b.at); }).forEach(function (t) {
      var day = t.day || TODAY, ok = true;
      if (t.type === 'add' || t.type === 'drop') {
        var T = tnum_(t.team);
        if (t.add && ownerNow(t.add)) ok = false;
        else if (t.drop && ownerNow(t.drop) !== T) ok = false;
        else if (t.add && rosterNow(T).length - (t.drop ? 1 : 0) + 1 > MAX) ok = false;
        else if (t.add && addLimitFor_(L, day) && t.role !== 'commish' && (used[wk(T, day)] || 0) >= addLimitFor_(L, day)) ok = false;
        if (ok && t.add && t.role !== 'commish') used[wk(T, day)] = (used[wk(T, day)] || 0) + 1;
        if (ok) { if (t.drop) end(t.drop, T, t.dropDay != null ? t.dropDay : day); if (t.add) add(t.add, T, t.addDay != null ? t.addDay : day); }
      } else if (t.type === 'trade') {
        var A = tnum_(t.from), B = tnum_(t.to);
        if (t.give.some(function (n) { return ownerNow(n) !== A; }) || t.get.some(function (n) { return ownerNow(n) !== B; })) ok = false;
        else if (rosterNow(A).length - t.give.length + t.get.length > MAX || rosterNow(B).length - t.get.length + t.give.length > MAX) ok = false;
        if (ok) { t.give.forEach(function (n) { end(n, A, day); add(n, B, day); }); t.get.forEach(function (n) { end(n, B, day); add(n, A, day); }); }
      }
      TXLOG.push({t: t, ok: ok});
    });
  return {OWN: OWN, TXLOG: TXLOG, MAX: MAX, ownerNow: ownerNow, rosterNow: rosterNow,
    rosterOn: function (T, sp) { return Object.keys(OWN).filter(function (n) { return OWN[n].some(function (i) { return i.team === T && i.from <= sp && sp < i.to; }); }); }};
}
// players on IR once today's moves land: the latest saved lineup on or before tomorrow, up to the IR slots (the app's legalSlots)
function irSet_(L, D, S, T, TODAY) {
  var E = Math.max(0, Math.min(TODAY + 1, SEASON_END)), snaps = (D.lineups[T] || {}).snaps || {}, base = null, bd = -1, cap = +(L.slots || {}).IR || 0, out = {}, n = 0;
  for (var k in snaps) if (+k <= E && +k > bd) { bd = +k; base = snaps[k]; }
  if (base) S.rosterOn(T, E).forEach(function (p) { if (base[p] === 13 && n < cap) { out[p] = 1; n++; } });
  return out;
}

function leagueJobs_(now) {
  var P = props_();
  P.deleteProperty('JOBS_DIRTY');
  var next = locked_(function () {
    var sh = sheet_(), idx = index_(sh), D = jobDocs_(sh, idx), L = D.league;
    if (!L || L.source === 'espn' || !L.teams) return now + 60 * 60e3;
    var rev = rev_(), wrote = false, TODAY = Math.max(1, Math.min(SEASON_END + 1, todaySp_()));
    var put = function (c, id, v) { if (c !== 'chat') v.season = v.season || SEASON; write_(sh, idx, c, id, v, {rev: ++rev}); wrote = true; };
    var due = [];
    try {
      runWaivers_(L, D, now, TODAY, put);
      settleTrades_(L, D, now, TODAY, put);
    } finally { if (wrote) commit_(rev); }
    // the next time anything comes due: a claim's run time, or a trade's 48 hours
    D.claims.forEach(function (c) { if (c.status === 'pending' && c.clearAt) due.push(c.clearAt > now ? c.clearAt : now + 60e3); });
    D.tx.forEach(function (t) { if (t.type === 'trade' && t.status === 'review') due.push(Math.max(now + 60e3, t.reviewEnds || 0)); });
    return Math.min.apply(null, due.concat([now + 60 * 60e3]));
  });
  P.setProperty('JOBS_DUE', String(next));
}

// one waiver run per run time; an app that started the same run less than 5 minutes ago is left to finish it
function runWaivers_(L, D, now, TODAY, put) {
  var c = {}, k;
  for (k in WAIVER_DEFAULT) c[k] = WAIVER_DEFAULT[k];
  for (k in (L.waivers || {})) c[k] = L.waivers[k];
  var times = [];
  D.claims.forEach(function (x) { if (x.status === 'pending' && x.clearAt && x.clearAt <= now && times.indexOf(x.clearAt) < 0) times.push(x.clearAt); });
  times.sort(function (a, b) { return a - b; });
  var ids = L.teams.map(function (t) { return tnum_(t.id); }), log = [];
  times.forEach(function (T0) {
    var lid = SEASON + '_r' + T0, lk = D.waivers[lid];
    if (lk && lk.by !== 'server' && now - (lk.ranAt || 0) < WAIVER_STALE) return;
    put('waivers', lid, {season: SEASON, kind: 'run', at: T0, by: 'server', ranAt: now});
    var S = leagueOwn_(L, D, TODAY), own = {}, room = {}, aroom = {}, bad = {}, used = {}, spent = {}, ir = {};
    Object.keys(S.OWN).forEach(function (n) { var o = S.ownerNow(n); if (o) own[n] = o; });
    var INJ = (D.nba && D.nba.inj) || {}, amax = S.MAX - (+(L.slots || {}).IR || 0);
    ids.forEach(function (T) {
      var ros = S.rosterNow(T), irs = irSet_(L, D, S, T, TODAY), nir = ros.filter(function (n) { return irs[n]; });
      ir[T] = irs; room[T] = S.MAX - ros.length; aroom[T] = amax - (ros.length - nir.length);
      bad[T] = TODAY <= SEASON_END && (ros.length > S.MAX || ros.length - nir.length > amax || nir.some(function (n) { return INJ[n] !== 'OUT'; }));
      used[T] = S.TXLOG.filter(function (e) { var t = e.t; return e.ok && t.type === 'add' && t.add && t.role !== 'commish' && tnum_(t.team) === T && addPeriod_(L, t.day || TODAY) === addPeriod_(L, TODAY); }).length;
    });
    var faabLeft = function (T) { return Math.max(0, (+c.budget || 0) + (+(c.adj || {})['t' + T] || 0) - D.claims.filter(function (x) { return x.status === 'won' && tnum_(x.team) === T; }).reduce(function (s, x) { return s + (+x.bid || 0); }, 0)); };
    var wd = D.waivers[SEASON] || {}, order;
    var saved = ((c.type === 'standings' && wd.sorder) || wd.order || []).map(tnum_).filter(function (t) { return ids.indexOf(t) >= 0; });
    var base = saved.length ? saved : (L.draft && L.draft.order || []).map(tnum_).reverse();
    order = base.filter(function (t) { return ids.indexOf(t) >= 0; }).concat(ids.filter(function (t) { return base.indexOf(t) < 0; }));
    var pend = D.claims.filter(function (x) { return x.status === 'pending' && x.clearAt === T0; }), left = {}, res = [], won = {}, lim = addLimitFor_(L, TODAY);
    pend.forEach(function (x) { left[x.id] = 1; });
    var valid = function (x) {
      var T = tnum_(x.team);
      if (own[x.add]) return won[x.add] ? (c.type === 'faab' ? 'Outbid' : 'A team higher in priority got him') : x.add + ' was already taken';
      if (x.drop && own[x.drop] !== T) return x.drop + ' was no longer on the roster';
      if (bad[T]) return "The roster wasn't legal";
      if (room[T] + (x.drop ? 1 : 0) < 1) return 'The roster was full';
      if (aroom[T] + (x.drop && !ir[T][x.drop] ? 1 : 0) < 1) return 'No room off IR';
      if (lim && used[T] >= lim) return 'No pickups left ' + ({day: 'today', season: 'this season'}[L.addMode] || 'this matchup');
      if (c.type === 'faab' && (+x.bid || 0) > faabLeft(T) - (spent[T] || 0)) return 'Not enough budget left';
      return '';
    };
    var rk = function (x) { return x.rank != null ? x.rank : x.at; };
    while (Object.keys(left).length) {
      var open = pend.filter(function (x) { return left[x.id]; }), pick;
      if (c.type === 'faab') pick = open.slice().sort(function (a, b) { return (+b.bid || 0) - (+a.bid || 0) || (c.tie === 'earliest' ? (a.at || 0) - (b.at || 0) : 0) || order.indexOf(tnum_(a.team)) - order.indexOf(tnum_(b.team)) || rk(a) - rk(b); })[0];
      else {
        var TT = order.filter(function (t) { return open.some(function (x) { return tnum_(x.team) === t; }); })[0];
        pick = open.filter(function (x) { return tnum_(x.team) === TT; }).sort(function (a, b) { return rk(a) - rk(b); })[0];
        if (!pick) pick = open[0];          // a claim from a team no longer in the league
      }
      delete left[pick.id];
      var why = valid(pick);
      if (why) { res.push([pick, 'lost', why]); continue; }
      var T = tnum_(pick.team);
      own[pick.add] = T; won[pick.add] = 1; if (pick.drop) delete own[pick.drop];
      room[T] += pick.drop ? 0 : -1; aroom[T] += pick.drop && !ir[T][pick.drop] ? 0 : -1; used[T]++; spent[T] = (spent[T] || 0) + (+pick.bid || 0);
      res.push([pick, 'won', '']);
      if (c.type === 'rolling') { order.splice(order.indexOf(T), 1); order.push(T); }
    }
    var sp = Math.max(TODAY, spOf_(etDate_(T0)));
    res.forEach(function (r, i) {
      var x = r[0];
      if (r[1] === 'won') {
        var tx = {season: SEASON, type: 'add', team: x.team, add: x.add, drop: x.drop || null, addDay: sp, dropDay: x.drop ? sp : null, day: sp, at: T0 + i, by: 'Waivers', role: 'waiver', claim: x.id, bid: +x.bid || 0};
        put('tx', SEASON + '_w' + T0 + '_' + i, tx); tx.id = SEASON + '_w' + T0 + '_' + i; D.tx.push(tx);
      }
      x.status = r[1]; x.why = r[2]; x.ranAt = T0;
      var cv = {}; for (var f in x) if (f !== 'id') cv[f] = x[f];
      put('claims', x.id, cv);
    });
    if (c.type === 'rolling') { var nw = {}; for (k in wd) if (k !== 'id') nw[k] = wd[k]; nw.season = SEASON; nw.order = order.map(function (t) { return 't' + t; }); nw.at = now; put('waivers', SEASON, nw); nw.id = SEASON; D.waivers[SEASON] = nw; }
    var wins = res.filter(function (r) { return r[1] === 'won'; }), cid = 'sys_waivers_' + SEASON + '_' + T0;
    if (wins.length && !(D.chat[cid] && D.chat[cid].text)) {
      put('chat', cid, {ch: 'league', members: ['all'], from: 'sys', kind: 'waivers', at: now,
        text: 'Waivers ran ' + fmtET_(T0) + '\n' + wins.map(function (r) { var x = r[0]; return '✅ ' + teamName_(L, x.team) + ' claimed ' + x.add + (c.type === 'faab' ? ' (bid ' + (+x.bid || 0) + ')' : '') + (x.drop ? ', dropped ' + x.drop : ''); }).join('\n')});
    }
    log.push(fmtET_(T0) + ': ' + wins.length + ' of ' + res.length + ' claims won');
  });
  return log.join('; ');
}

// trade rules from League › Settings › Trades; until they're saved, the ESPN league's (24h review, 3 vetoes, Feb 19 deadline)
function tradeCfg_(L) {
  var t = {review: 'veto', hours: 24, vetoes: 3, deadline: L.trades ? null : (SEASON === '2026-27' ? 1803056400000 : null)}, k;
  for (k in (L.trades || {})) t[k] = L.trades[k];
  return t;
}
// trades under review: enough vetoes end them, a majority pass (league-vote mode) or the review hours put them through (the app's settleTrades).
// After the deadline, offers nobody accepted expire.
function settleTrades_(L, D, now, TODAY, put) {
  var tc = tradeCfg_(L), votes = tc.review === 'veto' || tc.review === 'majority';
  var need = tc.review === 'veto' ? Math.max(1, Math.min(+tc.vetoes || 1, L.teams.length - 2)) : Math.floor(L.teams.length / 2) + 1, line = function (t) { return teamName_(L, t.from) + ' sends ' + (t.give.join(', ') || 'nothing') + '\n' + teamName_(L, t.to) + ' sends ' + (t.get.join(', ') || 'nothing'); };
  var HEADS = {passed: 'Trade passed by league vote. Players move tomorrow', time: 'The review ended with no veto, so the trade went through. Players move tomorrow',
    vetoed: 'Trade vetoed by league vote', failed: "Trade didn't go through: a player had already moved", expired: 'Offer expired at the trade deadline'};
  if (tc.deadline && now >= tc.deadline) D.tx.filter(function (t) { return t.type === 'trade' && t.status === 'proposed'; }).forEach(function (t) {
    var v = {}, k; for (k in t) if (k !== 'id') v[k] = t[k];
    v.status = 'expired'; v.closedAt = now; put('tx', t.id, v); t.status = 'expired';
    put('chat', 'sys_' + t.id + '_expired', {ch: 'dm:' + [t.from, t.to].sort().join(':'), members: [t.from, t.to], from: 'sys', kind: 'trade', tx: t.id, text: HEADS.expired + '\n' + line(t), at: now});
  });
  D.tx.filter(function (t) { return t.type === 'trade' && t.status === 'review'; }).forEach(function (t) {
    var parties = [tnum_(t.from), tnum_(t.to)], vs = {};
    D.votes.forEach(function (v) { if (v.tx === t.id && parties.indexOf(tnum_(v.team)) < 0 && L.teams.some(function (x) { return x.id === v.team; })) vs[tnum_(v.team)] = v.v; });
    var veto = 0, pass = 2, k;
    for (k in vs) { if (vs[k] === 'veto') veto++; else if (vs[k] === 'pass') pass++; }
    var patch = null, ev;
    if (votes && veto >= need) { patch = {status: 'vetoed', resolved: 'vote', closedAt: now}; ev = 'vetoed'; }
    else if ((tc.review === 'majority' && pass >= need) || now >= (t.reviewEnds || Infinity)) {
      var S = leagueOwn_(L, D, TODAY), byVote = tc.review === 'majority' && pass >= need;
      var ok = t.give.every(function (n) { return S.ownerNow(n) === tnum_(t.from); }) && t.get.every(function (n) { return S.ownerNow(n) === tnum_(t.to); });
      // the day after the vote ended; the server can't see game locks, so never today
      patch = ok ? {status: 'accepted', eff: now, day: byVote ? TODAY + 1 : Math.max(TODAY + 1, spOf_(etDate_(t.reviewEnds)) + 1), resolved: byVote ? 'vote' : 'time'}
        : {status: 'failed', why: 'A player had already moved', closedAt: now};
      ev = !ok ? 'failed' : byVote ? 'passed' : 'time';
    }
    if (!patch) return;
    for (k in patch) t[k] = patch[k];
    var v = {}; for (k in t) if (k !== 'id') v[k] = t[k];
    v.settledBy = 'server';
    put('tx', t.id, v);
    put('chat', 'sys_' + t.id + '_' + ev, {ch: 'league', members: ['all'], from: 'sys', kind: 'trade', tx: t.id, text: HEADS[ev] + '\n' + line(t), at: now});
  });
}

/* -------------------------------------------------------------- ESPN pull */
var PRO = {0: 'FA', 1: 'ATL', 2: 'BOS', 3: 'NO', 4: 'CHI', 5: 'CLE', 6: 'DAL', 7: 'DEN', 8: 'DET', 9: 'GS', 10: 'HOU', 11: 'IND', 12: 'LAC', 13: 'LAL', 14: 'MIA', 15: 'MIL', 16: 'MIN', 17: 'BKN', 18: 'NY', 19: 'ORL', 20: 'PHI', 21: 'PHX', 22: 'POR', 23: 'SAC', 24: 'SA', 25: 'OKC', 26: 'UTAH', 27: 'WSH', 28: 'TOR', 29: 'MEM', 30: 'CHA'};
var ESPN_SLOT = {0: 'PG', 1: 'SG', 2: 'SF', 3: 'PF', 4: 'C', 5: 'G', 6: 'F', 11: 'UTIL', 12: 'BE', 13: 'IR'};
var SLOT_KEYS = ['PG', 'SG', 'SF', 'PF', 'C', 'G', 'F', 'UTIL', 'BE', 'IR'];
var ESPN_CAT = {0: 'PTS', 1: 'BLK', 2: 'STL', 3: 'AST', 6: 'REB', 13: 'FGM', 15: 'FTM', 17: 'TPM', 19: 'FGP', 20: 'FTP'};
var CATDEF = ['FGP', 'FTP', 'TPM', 'REB', 'AST', 'STL', 'BLK', 'PTS', 'FGM', 'FTM'];
var DEFAULT_CATS = ['FGP', 'FTP', 'TPM', 'REB', 'AST', 'STL', 'BLK', 'PTS'];

function etDate_(ms) { return Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd'); }
function spOf_(ymd) { var p = ymd.split('-'); return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - DAY0) / 864e5); }
function todaySp_() { return spOf_(etDate_(Date.now())); }
function dayStr_(sp, f) { return Utilities.formatDate(new Date(DAY0 + sp * 864e5), 'UTC', f); }
function etMin_(iso) { var p = Utilities.formatDate(new Date(iso), TZ, 'H:m').split(':'); return +p[0] * 60 + +p[1]; }
function fmtTime_(m) { var h = Math.floor(m / 60), mi = m % 60; return ((h + 11) % 12 + 1) + ':' + (mi < 10 ? '0' : '') + mi + ' ' + (h >= 12 ? 'PM' : 'AM'); }
function g_(o) { for (var k = 1; k < arguments.length; k++) { if (o == null) return undefined; o = o[arguments[k]]; } return o; }

function getJson_(url, headers) {
  var last;
  for (var k = 0; k < 3; k++) {
    var r = UrlFetchApp.fetch(url, {muteHttpExceptions: true, headers: headers || {}});
    if (r.getResponseCode() === 200) return JSON.parse(r.getContentText());
    last = r.getResponseCode();
    Utilities.sleep(800 * (k + 1));
  }
  throw new Error('ESPN ' + last + ' for ' + url);
}
function getAllJson_(urls) {
  if (!urls.length) return [];
  return UrlFetchApp.fetchAll(urls.map(function (u) { return {url: u, muteHttpExceptions: true}; })).map(function (r) {
    if (r.getResponseCode() !== 200) return null;
    try { return JSON.parse(r.getContentText()); } catch (e) { return null; }
  });
}

function syncEspn_(full, maxDays) {
  var L = getDoc_('league', SEASON);
  if (!L) return 'No league yet: import a backup first.';
  var now = Date.now(), TODAY = Math.max(1, Math.min(SEASON_END + 1, todaySp_())), last = Math.min(TODAY, SEASON_END);
  var E = L.espn || {}, LG = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/' + (E.season || 2027) + '/segments/0/leagues/' + (E.league || 234626984);
  var log = [];
  if (full) {
    try { log.push(syncSettings_(L, LG)); } catch (e) { log.push('settings failed: ' + e); }
  }
  // mirroring ESPN: rosters every full pull, and at most every 10 minutes in between
  if (L.source === 'espn') {
    var MR = meta_();
    if (full || now - (MR.rosterAt || 0) >= 10 * 60e3) {
      try { log.push(syncRosters_(LG, last, now, MR.rosterDay)); MR.rosterAt = now; MR.rosterDay = last; saveMeta_(MR); } catch (e) { log.push('rosters failed: ' + e); }
    }
  }
  if (maxDays === -1) return 'Rosters. ' + log.join('; ');    // a quick rosters-only pass
  var M = meta_(), NBA = getDoc_('nba', SEASON) || {}, live = null;
  var frm = 1;
  while (frm < last && M.days[frm] && M.days[frm].final) frm++;
  var days = [];
  for (var sp = frm; sp <= last; sp++) days.push(sp);
  for (sp = 1; sp <= last; sp++) if (M.days[sp] && M.days[sp].final && !M.days[sp].hist && days.indexOf(sp) < 0) days.push(sp);
  // keep each run short: the oldest unfinished days first, and always today
  days.sort(function (a, b) { return a - b; });
  var cap = maxDays || 4;
  if (days.length > cap) days = days.slice(0, cap - 1).concat(days.indexOf(last) >= 0 ? [last] : days.slice(cap - 1, cap));
  // BUG-453: ESPN fantasy applies the NBA's stat corrections (a block or a rebound added a day later), so every
  // finished day is read once more 30 hours after it was saved. Four a run, oldest first; the stats doc keeps fix: 1.
  var fixes = [];
  for (sp = 1; sp < last && fixes.length < 4; sp++) { var dd = M.days[sp]; if (dd && dd.final && !dd.fix && days.indexOf(sp) < 0 && now - (dd.finalAt || 0) > 30 * 3600e3) fixes.push(sp); }
  days = days.concat(fixes);
  days.forEach(function (sp) {
    try {
      var r = syncDay_(sp, TODAY, now, M, fixes.indexOf(sp) >= 0);
      if (r.live) live = r.live;
      log.push('day ' + sp + ': ' + r.msg);
    } catch (e) { log.push('day ' + sp + ' failed: ' + e); }
  });
  saveMeta_(M);

  var doc = {season: SEASON, sch: NBA.sch || {}, inj: NBA.inj || {}, injd: NBA.injd || {}, news: NBA.news || [], live: live || NBA.live || null, own: NBA.own || null, ownAt: NBA.ownAt || null, wv: NBA.wv || {}, outAt: NBA.outAt || {}, injAt: NBA.injAt || 0, at: now};
  if (full) {
    try { var ij = injuries_(); doc.outAt = outAt_(doc.inj, ij[0], doc.outAt, now); doc.inj = ij[0]; doc.injd = ij[1]; doc.injAt = now; } catch (e) { log.push('injuries failed: ' + e); }
    try { doc.news = news_(doc.news, now); } catch (e) { log.push('news failed: ' + e); }
    try { var rn = rss_(doc.news, doc, now); doc.news = rn[0]; if (rn[1]) log.push(rn[1]); } catch (e) { log.push('rss failed: ' + e); }
    try { var o = ownership_(LG); if (o) { doc.own = o; doc.ownAt = now; } } catch (e) { log.push('ownership skipped: ' + e); }
    try { var w = waiverList_(LG); if (w) doc.wv = w; } catch (e) { log.push('waivers skipped: ' + e); }
    try { doc.sch = schedule_(TODAY, NBA.sch); } catch (e) { log.push('schedule skipped: ' + e); }
  }
  putDoc_('nba', SEASON, doc);
  return (full ? 'Full pull. ' : 'Live pull. ') + log.join('; ');
}

/* NBA games for yesterday through two weeks out, straight from ESPN's scoreboard
   ({day: "HOME.AWAY.minuteET;..."}). The app's built-in schedule was made before the NBA
   filled its Cup dates; these days replace it (BUG-395). A day ESPN doesn't answer keeps
   what was saved before. Cup games with teams still TBD, the Cup final (it doesn't count
   for fantasy) and postponed games are left out. */
function schedule_(TODAY, old) {
  var out = {}, sps = [], sp;
  for (sp in old || {}) if (+sp >= TODAY - 1) out[sp] = old[sp];
  for (sp = Math.max(1, TODAY - 1); sp <= Math.min(SEASON_END, TODAY + 13); sp++) sps.push(sp);
  var sbs = getAllJson_(sps.map(function (d) { return ESPN + '/scoreboard?dates=' + dayStr_(d, 'yyyyMMdd') + '&limit=50'; }));
  sps.forEach(function (d, k) {
    var sb = sbs[k];
    if (!sb || !sb.events) return;
    var gs = [];
    sb.events.forEach(function (ev) {
      var c = g_(ev, 'competitions', 0) || {}, h = null, a = null;
      if (g_(c, 'type', 'abbreviation') === 'CC') return;
      if (((c.status || ev.status || {}).type || {}).name === 'STATUS_POSTPONED') return;
      (c.competitors || []).forEach(function (x) { var ab = g_(x, 'team', 'abbreviation'); if (x.homeAway === 'home') h = ab; else a = ab; });
      if (!h || !a || h === 'TBD' || a === 'TBD') return;
      gs.push(h + '.' + a + '.' + etMin_(ev.date));
    });
    out[d] = gs.join(';');
  });
  return out;
}

function syncSettings_(L, LG) {
  var from = L.settingsFrom || (L.source === 'espn' ? 'espn' : 'app');
  if (from !== 'espn') return 'settings are set in the app';
  var j = getJson_(LG + '?view=mSettings&view=mTeam&view=mMatchup'), st = j.settings || {};
  var nxt = JSON.parse(JSON.stringify(L)), base = JSON.stringify(L);
  var nm0 = String(st.name || '').trim().replace(/\s+\d{4}\s*[-\/]\s*\d{2,4}$/, '');
  if (nm0) nxt.name = nm0;
  var pt = +(g_(st, 'scheduleSettings', 'playoffTeamCount') || 0);
  if (pt >= 2) nxt.playoffTeams = pt;
  var lc = g_(st, 'rosterSettings', 'lineupSlotCounts');
  if (lc) {
    var sl = {}, any = false, tot = 0;
    SLOT_KEYS.forEach(function (k) { sl[k] = 0; });
    for (var i in lc) if (ESPN_SLOT[+i]) { sl[ESPN_SLOT[+i]] = +lc[i] || 0; if (+lc[i]) any = true; tot += +lc[i] || 0; }
    if (any) { nxt.slots = sl; nxt.maxRoster = tot; }
  }
  // pickup limit (BUG-328): matchupAcquisitionLimit + matchupLimitPerScoringPeriod = N per day of the matchup
  var acq = st.acquisitionSettings;
  if (acq) {
    var ml = +acq.matchupAcquisitionLimit, sl2 = +acq.acquisitionLimit;
    nxt.addLimit = ml > 0 ? ml : sl2 > 0 ? sl2 : 0;
    nxt.addMode = ml > 0 ? (acq.matchupLimitPerScoringPeriod ? 'mday' : 'matchup') : sl2 > 0 ? 'season' : 'matchup';
  }
  // position limits (ESPN positionLimits: 1 PG, 2 SG, 3 SF, 4 PF, 5 C; -1 or 0 = no limit)
  var plim = g_(st, 'rosterSettings', 'positionLimits');
  if (plim) {
    var PM = { 1: 'PG', 2: 'SG', 3: 'SF', 4: 'PF', 5: 'C' }, pm = {};
    for (var j in plim) if (PM[+j] && +plim[j] > 0) pm[PM[+j]] = +plim[j];
    nxt.posMax = pm;
  }
  var ks = (g_(st, 'scoringSettings', 'scoringItems') || []).map(function (x) { return ESPN_CAT[x.statId]; });
  var cats = CATDEF.filter(function (k) { return ks.indexOf(k) >= 0; });
  if (cats.length) nxt.cats = DEFAULT_CATS.filter(function (k) { return cats.indexOf(k) >= 0; }).concat(cats.filter(function (k) { return DEFAULT_CATS.indexOf(k) < 0; }));
  (j.teams || []).forEach(function (t) {
    var nm = String(t.name || [t.location, t.nickname].filter(Boolean).join(' ')).trim(), tm = null;
    nxt.teams.forEach(function (x) { if (x.id === 't' + t.id) tm = x; });
    if (tm && nm) tm.name = nm;
    else if (!tm && nm && nxt.teams.length < 12) nxt.teams.push({id: 't' + t.id, name: nm});
  });
  var reg = +(g_(st, 'scheduleSettings', 'matchupPeriodCount') || 0), sc = {}, has = false;
  (j.schedule || []).forEach(function (m) {
    var n = m.matchupPeriodId;
    if (!n || (reg && n > reg) || !m.home || !m.away) return;
    (sc[n] = sc[n] || []).push([m.home.teamId, m.away.teamId]); has = true;
  });
  if (has) nxt.schedule = sc;
  if (JSON.stringify(nxt) === base) return 'settings unchanged';
  putDoc_('league', SEASON, nxt);
  return 'settings updated from ESPN';
}

// from the last day already saved (that day again, in case it changed) to today,
// plus any earlier day that never got saved (newest gaps first, 10 a run)
function syncRosters_(LG, last, now, done) {
  var saved = {}, ids = Object.keys(getCol_('espn')).map(function (k) { var d = +k.split('_d')[1] || 0; saved[d] = 1; return d; });
  var have = Math.max(done || 0, ids.length ? Math.max.apply(null, ids) : 0);
  var first = Math.max(1, Math.min(have, last)), n = 0, want = [], gaps = [];
  // BUG-346: also tomorrow, so an ESPN move made after tonight's lock (it counts from tomorrow) shows up right away
  var end = Math.min(last + 1, SEASON_END);
  for (var sp = 1; sp <= end; sp++) { if (sp >= first) want.push(sp); else if (!saved[sp]) gaps.push(sp); }
  want = gaps.reverse().slice(0, 10).concat(want);
  for (var w = 0; w < want.length; w++) { sp = want[w];
    var jr = getJson_(LG + '?view=mRoster&view=mTeam&scoringPeriodId=' + sp), r = {}, any = false, nm = {}, rec = {};
    (jr.teams || []).forEach(function (t) {
      // BUG-454: ESPN team names ride along, so a team renamed on ESPN shows its new name in the app
      var tn = String(t.name || [t.location, t.nickname].filter(Boolean).join(' ')).trim();
      if (tn) nm['t' + t.id] = tn.slice(0, 60);
      // BUG-455: ESPN's own category record, so Standings can show whether the app's results match ESPN
      var ro = g_(t, 'record', 'overall');
      if (ro) rec['t' + t.id] = [+ro.wins || 0, +ro.losses || 0, +ro.ties || 0];
      var es = g_(t, 'roster', 'entries');
      if (!es || !es.length) return;
      r['t' + t.id] = es.map(function (e) {
        var p = g_(e, 'playerPoolEntry', 'player') || {};
        return p.fullName ? [p.fullName, e.lineupSlotId, PRO[p.proTeamId] || 'FA', (p.eligibleSlots || []).filter(function (s) { return s <= 6 || s === 11; })] : null;
      }).filter(Boolean);
      any = true;
    });
    if (any) { putDoc_('espn', SEASON + '_d' + sp, {season: SEASON, sp: sp, at: now, r: r, n: nm, rec: rec}); n++; }
  }
  return 'rosters ' + n + ' days';
}

/* box scores for one day. Finished games are cached for 6 hours so each
   minute only re-reads the games still going. */
function syncDay_(sp, TODAY, now, M, recheck) {
  var sb = getJson_(ESPN + '/scoreboard?dates=' + dayStr_(sp, 'yyyyMMdd')), evs = sb.events || [];
  if (recheck && (!sb.events || !evs.length && M.tips[sp])) return {live: null, msg: 'recheck skipped, no answer'};
  var cache = CacheService.getScriptCache(), lines = {}, info = {}, shots = {}, pieces = [], allPost = evs.length > 0, need = [];
  var tips = evs.map(function (ev) { return new Date(ev.date).getTime(); }).filter(function (x) { return x > 0; });
  if (tips.length) M.tips[sp] = [Math.min.apply(null, tips), Math.max.apply(null, tips)];
  evs.forEach(function (ev) {
    var state = stateOf_(ev);
    if (state !== 'post') allPost = false;
    if (state === 'pre') return;
    var hit = state === 'post' && !recheck ? cache.get('g' + ev.id) : null;
    if (hit) { var G0 = JSON.parse(hit); if (g_(ev, 'competitions', 0, 'type', 'abbreviation') === 'CC') { if (G0.h) pieces.push(G0.h); return; } useGame_(G0, lines, info, shots, pieces); return; }
    need.push(ev);
  });
  var sums = getAllJson_(need.map(function (ev) { return ESPN + '/summary?event=' + ev.id; }));
  need.forEach(function (ev, k) {
    var s = sums[k];
    if (!s) { allPost = false; return; }
    var G = {lines: {}, info: {}, shots: {}, h: null};
    try {
      parseBox_(s, G.lines, G.info); parseShots_(s, G.shots);
      if (stateOf_(ev) === 'post' && g_(ev, 'competitions', 0, 'type', 'abbreviation') !== 'ALLSTAR') G.h = histGame_(s, ev, dayStr_(sp, 'yyyy-MM-dd'));
    } catch (e) { allPost = false; return; }
    if (stateOf_(ev) === 'post') { try { cache.put('g' + ev.id, JSON.stringify(G), 21600); } catch (e) {} }
    // BUG-452: the NBA Cup final doesn't count for fantasy on ESPN (it's left out of the schedule too); keep it for History only
    if (g_(ev, 'competitions', 0, 'type', 'abbreviation') === 'CC') { if (G.h) pieces.push(G.h); return; }
    useGame_(G, lines, info, shots, pieces);
  });
  var live = null;
  if (sp === TODAY) {
    var g = {};
    evs.forEach(function (ev) {
      var c = g_(ev, 'competitions', 0);
      if (!c) return;
      var s = (c.status || ev.status || {}).type || {}, tms = c.competitors || [], st = s.state || 'pre';
      tms.forEach(function (me) {
        var ot = tms.filter(function (x) { return x !== me; })[0] || {}, ab = g_(me, 'team', 'abbreviation');
        if (ab) g[ab] = {s: st, d: st === 'pre' ? fmtTime_(etMin_(ev.date)) : (s.shortDetail || ''), sc: (me.score || 0) + '-' + (ot.score || 0)};
      });
    });
    live = {day: TODAY, at: now, g: g};
  }
  // a second read that missed a game never replaces the good copy: it's tried again next time
  if (recheck && evs.length && !allPost) return {live: null, msg: 'recheck skipped, a game did not answer'};
  var d = M.days[sp] || (M.days[sp] = {}), final = allPost || (!evs.length && sp < TODAY);
  if (final && !d.final) d.finalAt = now;
  d.final = final;
  if (final && (!d.hist || recheck)) {
    var H = mergeHist_(pieces);
    if (H.g.length) putDoc_('hist', SEASON + '_d' + sp, {season: SEASON, sp: sp, at: now, g: H.g, p: H.p, l: H.l, s: H.s});
    d.hist = true;
  }
  var st = {season: SEASON, sp: sp, final: final, at: now, lines: lines, info: info};
  if (d.hist) st.hist = 1;
  if (final && (recheck || d.fix)) { st.fix = 1; d.fix = true; }
  putDoc_('stats', SEASON + '_d' + sp, st);
  if (Object.keys(shots).length) putDoc_('shots', SEASON + '_d' + sp, {season: SEASON, sp: sp, at: now, p: shots});
  return {live: live, msg: evs.length + ' games, ' + Object.keys(lines).length + ' lines' + (final ? ', final' : '') + (need.length ? ', ' + need.length + ' read' : '')};
}
function stateOf_(ev) { var c = g_(ev, 'competitions', 0) || {}; return ((c.status || ev.status || {}).type || {}).state || 'pre'; }
function useGame_(G, lines, info, shots, pieces) {
  var k;
  for (k in G.lines) lines[k] = G.lines[k];
  for (k in G.info) info[k] = G.info[k];
  for (k in G.shots) shots[k] = (shots[k] || []).concat(G.shots[k]);
  if (G.h) pieces.push(G.h);
}

function parseBox_(s, lines, info) {
  (g_(s, 'boxscore', 'players') || []).forEach(function (tp) {
    var ab = g_(tp, 'team', 'abbreviation');
    (tp.statistics || []).forEach(function (stt) {
      var lab = (stt.labels || stt.names || []).map(function (x) { return String(x).toUpperCase(); });
      (stt.athletes || []).forEach(function (a) {
        var ath = a.athlete || {}, n = ath.displayName;
        if (!n) return;
        info[n] = [ab, g_(ath, 'position', 'abbreviation') || ''];
        var s2 = a.stats || [];
        if (a.didNotPlay || !s2.length) return;
        var num = function (k) { var i = lab.indexOf(k); if (i < 0) return 0; var v = parseFloat(s2[i]); return isNaN(v) ? 0 : v; };
        var ma = function (k) { var i = lab.indexOf(k); if (i < 0) return [0, 0]; var p = String(s2[i]).split('-'); return p.length === 2 && !isNaN(+p[0]) && !isNaN(+p[1]) ? [+p[0], +p[1]] : [0, 0]; };
        var fg = ma('FG'), t3 = ma('3PT'), ft = ma('FT');
        lines[n] = [num('PTS'), num('BLK'), num('STL'), num('AST'), num('REB'), t3[0], fg[0], fg[1], ft[0], ft[1], Math.round(num('MIN'))];
      });
    });
  });
}
function parseShots_(s, out) {
  var ids = {};
  (g_(s, 'boxscore', 'players') || []).forEach(function (tp) { (tp.statistics || []).forEach(function (stt) { (stt.athletes || []).forEach(function (a) {
    var ath = a.athlete || {}; if (ath.id && ath.displayName) ids[String(ath.id)] = ath.displayName; }); }); });
  (s.plays || []).forEach(function (pl) {
    if (!pl.shootingPlay || (pl.pointsAttempted !== 2 && pl.pointsAttempted !== 3)) return;
    var c = pl.coordinate || {}, x = c.x, y = c.y;
    if (typeof x !== 'number' || typeof y !== 'number' || x < -5 || x > 55 || y < -10 || y > 94) return;
    var n = ids[String(g_(pl, 'participants', 0, 'athlete', 'id'))];
    if (n) (out[n] = out[n] || []).push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, pl.scoringPlay ? 1 : 0, pl.pointsAttempted, g_(pl, 'period', 'number') || 0]);
  });
}
// History rows for one game, with its own player list; mergeHist_ joins a day's games.
// lines: [game, player, team, starter, MIN, PTS, FGM, FGA, 3PM, 3PA, FTM, FTA, OREB, DREB, REB, AST, STL, BLK, TO, PF, +/-]
// shots: [game, player, team, quarter, x, y, code (0 miss 2, 1 make 2, 2 miss 3, 3 make 3), type, feet, assister or -1]
function histGame_(summ, ev, date) {
  var comp = g_(summ, 'header', 'competitions', 0) || {}, cs = {}, tm = {};
  (comp.competitors || []).forEach(function (c) { cs[c.homeAway] = c; if (c.team) tm[String(c.team.id)] = c.team.abbreviation; });
  if (!cs.home || !cs.away) return null;
  var H = {g: [[String(ev.id), date, cs.home.team.abbreviation, cs.away.team.abbreviation, +(cs.home.score || 0), +(cs.away.score || 0), g_(ev, 'season', 'type') || 2]], p: [], l: [], s: []}, pi = {};
  var pidx = function (i, n) { if (!(i in pi)) { pi[i] = H.p.length; H.p.push([i, n]); } return pi[i]; };
  var n2 = function (v) { v = String(v == null ? '' : v); return /^[+-]?\d+$/.test(v) ? parseInt(v.replace('+', ''), 10) : 0; };
  var pr = function (v) { var a = (String(v) + '-0').split('-'); return [n2(a[0]), n2(a[1])]; };
  var names = {};
  (g_(summ, 'boxscore', 'players') || []).forEach(function (tp) {
    var ab = g_(tp, 'team', 'abbreviation');
    (tp.statistics || []).forEach(function (stt) {
      var keys = stt.keys || [];
      (stt.athletes || []).forEach(function (a) {
        var ath = a.athlete || {}, i = String(ath.id || '');
        if (!i) return;
        names[i] = ath.displayName || '';
        if (a.didNotPlay || !a.stats || !a.stats.length) return;
        var v = {}; keys.forEach(function (k, j) { v[k] = a.stats[j]; });
        var fg = pr(v['fieldGoalsMade-fieldGoalsAttempted']), tp3 = pr(v['threePointFieldGoalsMade-threePointFieldGoalsAttempted']), ft = pr(v['freeThrowsMade-freeThrowsAttempted']);
        var mn = n2(v.minutes);
        if (!(mn || fg[1] || ft[1] || n2(v.points) || n2(v.rebounds))) return;
        H.l.push([0, pidx(i, names[i]), ab, a.starter ? 1 : 0, mn, n2(v.points), fg[0], fg[1], tp3[0], tp3[1], ft[0], ft[1],
          n2(v.offensiveRebounds), n2(v.defensiveRebounds), n2(v.rebounds), n2(v.assists), n2(v.steals), n2(v.blocks), n2(v.turnovers), n2(v.fouls), n2(v.plusMinus)]);
      });
    });
  });
  (summ.plays || []).forEach(function (pl) {
    if (!pl.shootingPlay) return;
    var tt = g_(pl, 'type', 'text') || '', tx = String(pl.text || '').toLowerCase();
    if (tt.toLowerCase().indexOf('free throw') >= 0 || tx.indexOf('free throw') >= 0) return;
    var c = pl.coordinate || {}, x = c.x, y = c.y;
    if (typeof x !== 'number' || typeof y !== 'number' || Math.abs(x) > 100 || Math.abs(y) > 100) return;
    var ps = (pl.participants || []).map(function (q) { return g_(q, 'athlete', 'id'); }).filter(Boolean).map(String);
    if (!ps.length || !(ps[0] in names)) return;
    var made = pl.scoringPlay ? 1 : 0;
    var val = pl.pointsAttempted === 2 || pl.pointsAttempted === 3 ? pl.pointsAttempted : (tx.indexOf('three point') >= 0 || pl.scoreValue === 3 ? 3 : 2);
    var m = /(\d+)-foot/.exec(tx), ft = m ? +m[1] : (tx.indexOf('dunk') >= 0 || tx.indexOf('layup') >= 0 ? 0 : null);
    if (val === 2 && !made) {
      var yy = y + 4.25;
      if ((yy <= 14.2 && (x <= 3.1 || x >= 46.9)) || Math.sqrt(Math.pow(x - 25, 2) + Math.pow(yy - 5.25, 2)) >= 23.75 || (ft != null && ft >= 24)) val = 3;
    }
    if (ft == null) ft = Math.round(Math.sqrt(Math.pow(x - 25, 2) + y * y));
    var ast = made && ps.length > 1 && ps[1] in names ? pidx(ps[1], names[ps[1]]) : -1;
    H.s.push([0, pidx(ps[0], names[ps[0]]), tm[String(g_(pl, 'team', 'id'))] || '', g_(pl, 'period', 'number') || 0,
      Math.round(x * 10) / 10, Math.round(y * 10) / 10, made + (val === 3 ? 2 : 0), tt, ft, ast]);
  });
  return H;
}
function mergeHist_(pieces) {
  var D = {g: [], p: [], l: [], s: []}, pi = {};
  pieces.forEach(function (h) {
    var gi = D.g.length, map = h.p.map(function (p) { if (!(p[0] in pi)) { pi[p[0]] = D.p.length; D.p.push(p); } return pi[p[0]]; });
    D.g.push(h.g[0]);
    h.l.forEach(function (r) { var o = r.slice(); o[0] = gi; o[1] = map[r[1]]; D.l.push(o); });
    h.s.forEach(function (r) { var o = r.slice(); o[0] = gi; o[1] = map[r[1]]; if (o[9] >= 0) o[9] = map[r[9]]; D.s.push(o); });
  });
  return D;
}

function injuries_() {
  var ij = getJson_(ESPN + '/injuries'), m = {}, dd = {};
  (ij.injuries || []).forEach(function (t) {
    (t.injuries || []).forEach(function (x) {
      var n = g_(x, 'athlete', 'displayName');
      if (!n) return;
      var raw = String(x.status || g_(x, 'type', 'description') || ''), s = raw.toLowerCase();
      var d = x.details || {}, at = new Date(x.date).getTime() || Date.now();
      // ESPN's fantasy tag (OUT / GTD / OFS) wins: a player listed "Out" can be GTD tonight (BUG-226)
      var f = String(g_(d, 'fantasyStatus', 'abbreviation') || '').toUpperCase();
      m[n] = f === 'OUT' || f === 'OFS' ? 'OUT' : f === 'GTD' ? 'DAY_TO_DAY' : s.indexOf('out') >= 0 ? 'OUT' : /day|question|doubt/.test(s) ? 'DAY_TO_DAY' : 'ACTIVE';
      dd[n] = {s: raw, f: f, y: String(d.type || '').slice(0, 30), t: [d.side && d.side !== 'Not Specified' ? d.side : '', d.type || '', d.detail || ''].filter(Boolean).join(' ').slice(0, 60),
        r: String(d.returnDate || '').slice(0, 10), c: String(x.shortComment || x.longComment || '').slice(0, 400), at: at};
    });
  });
  return [m, dd];
}
// when each player was first seen OUT (kept a week), so the app can tell new absences from old ones
function outAt_(prev, cur, was, now) {
  var o = {};
  for (var n in cur) if (cur[n] === 'OUT') o[n] = prev[n] === 'OUT' ? (was[n] || 0) : now;
  for (var k in o) if (o[k] && now - o[k] > 7 * 864e5) o[k] = 0;
  return o;
}
function injWatch_(now) {
  var NBA = getDoc_('nba', SEASON);
  if (!NBA) return;
  var ij = injuries_();
  if (JSON.stringify(ij[0]) === JSON.stringify(NBA.inj || {}) && JSON.stringify(ij[1]) === JSON.stringify(NBA.injd || {})) return;   // nothing new: no write, no app refresh
  NBA.outAt = outAt_(NBA.inj || {}, ij[0], NBA.outAt || {}, now);
  NBA.inj = ij[0]; NBA.injd = ij[1]; NBA.injAt = now;
  putDoc_('nba', SEASON, NBA);
}
function news_(old, now) {
  var nw = getJson_(ESPN + '/news?limit=50'), seen = {}, out = [];
  (nw.articles || []).forEach(function (a) {
    var i = String(a.id || a.dataSourceIdentifier || a.headline || '');
    if (!a.headline || seen[i]) return;
    seen[i] = 1;
    out.push({id: i, h: String(a.headline).slice(0, 200), d: String(a.description || '').slice(0, 300), u: g_(a, 'links', 'web', 'href') || '',
      at: new Date(a.published || a.lastModified).getTime() || now,
      p: (a.categories || []).filter(function (c) { return c.type === 'athlete'; }).map(function (c) { return c.description || g_(c, 'athlete', 'description') || ''; }).slice(0, 6)});
  });
  (old || []).forEach(function (a) { if (!seen[a.id] && now - a.at < 7 * 864e5) { seen[a.id] = 1; out.push(a); } });
  // the 120 cap is for ESPN stories; RotoWire/CBS stories (a.s) are capped in rss_
  var ne = 0;
  return out.sort(function (a, b) { return b.at - a.at; }).filter(function (a) { return a.s || ++ne <= 120; });
}
// RotoWire and CBS Sports headlines from their free RSS feeds (2.26, BUG-221). The
// browser feed worker can't read them (no CORS), so only the Apps Script timer gets
// them; a failed feed keeps last week's stories. Player names are matched against
// ESPN's names (ownership + injury lists) so the stories land on player cards.
var RSS = [{s: 'RotoWire', u: 'https://www.rotowire.com/rss/news.php?sport=NBA'}, {s: 'CBS', u: 'https://www.cbssports.com/rss/headlines/nba/'}];
function rssText_(x) {
  x = String(x || '').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').replace(/<[^>]+>/g, ' ');
  x = x.replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&#x([0-9a-f]+);/gi, function (m, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  return x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
function rssTag_(it, t) { var m = it.match(new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>', 'i')); return m ? m[1] : ''; }
function rssParse_(xml, src, names, now) {
  var out = [], items = String(xml || '').match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  var key = function (n) { return String(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); };
  items.forEach(function (it) {
    var h = rssText_(rssTag_(it, 'title')), u = rssText_(rssTag_(it, 'link')), d = rssText_(rssTag_(it, 'description'));
    if (!h) return;
    var g = rssText_(rssTag_(it, 'guid')) || u || h, at = new Date(rssText_(rssTag_(it, 'pubDate'))).getTime() || now;
    var hay = ' ' + key(h + ' ' + d) + ' ', p = [];
    var lead = h.indexOf(':') > 0 ? key(h.slice(0, h.indexOf(':'))) : '';   // RotoWire titles start "Player Name: ..."
    for (var i = 0; i < names.length && p.length < 6; i++) {
      var k = names[i][0];
      if (k === lead || hay.indexOf(' ' + k + ' ') >= 0) { if (k === lead) p.unshift(names[i][1]); else p.push(names[i][1]); }
    }
    if (d === h) d = '';
    out.push({id: src.toLowerCase() + ':' + g.slice(0, 160), s: src, h: h.slice(0, 200), d: d.slice(0, 240), u: /^https?:\/\//.test(u) ? u : '', at: at, p: p.filter(function (n, j) { return p.indexOf(n) === j; }).slice(0, 6)});
  });
  return out;
}
function rss_(cur, nbaDoc, now) {
  if (typeof XMLHttpRequest !== 'undefined') return [cur || [], ''];   // in the browser feed worker: these feeds block browsers (CORS), the server timer gets them
  var seen = {}, names = [], msg = [];
  var key = function (n) { return String(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); };
  [nbaDoc.own || {}, nbaDoc.injd || {}].forEach(function (o) { for (var n in o) if (!seen[n] && n.indexOf(' ') > 0) { seen[n] = 1; names.push([key(n), n]); } });
  seen = {};
  var got = UrlFetchApp.fetchAll(RSS.map(function (f) { return {url: f.u, muteHttpExceptions: true, headers: {'User-Agent': 'Mozilla/5.0 (fantasy-ballerz news reader)'}}; }));
  var out = [], fresh = {};
  RSS.forEach(function (f, i) {
    var r = got[i], code = r && r.getResponseCode ? r.getResponseCode() : 0;
    if (code !== 200) { msg.push(f.s + ' ' + code); return; }
    var its = rssParse_(r.getContentText(), f.s, names, now);
    fresh[f.s] = 1;
    its.forEach(function (a) { if (!seen[a.id]) { seen[a.id] = 1; out.push(a); } });
  });
  // keep ESPN stories, and a week of RSS stories (a feed that failed this time keeps its old ones)
  (cur || []).forEach(function (a) { if (!seen[a.id] && (!a.s || now - a.at < 7 * 864e5)) { seen[a.id] = 1; out.push(a); } });
  out.sort(function (a, b) { return b.at - a.at; });
  // room for every source: ESPN's 120 plus up to 60 per RSS feed
  var lim = {ESPN: 120, RotoWire: 60, CBS: 60}, n = {};
  out = out.filter(function (a) { var s = a.s || 'ESPN'; n[s] = (n[s] || 0) + 1; return n[s] <= (lim[s] || 40); });
  return [out, msg.length ? 'rss: ' + msg.join(', ') : ''];
}
// BUG-336: ESPN's waiver list, {name: when the claim clears (ms)}; ESPN runs claims at 3 AM ET after the 1-day waiver period.
// Statuses come with the player list (a status filter alone returns nothing or a 400).
function waiverList_(LG) {
  var j = getJson_(LG + '?view=kona_player_info', {'x-fantasy-filter': JSON.stringify({players: {limit: 800, sortPercOwned: {sortAsc: false, sortPriority: 1}}})});
  var ps = j.players || [], wv = {};
  if (!ps.length) return null;
  ps.forEach(function (x) { var p = x.player || {}; if (x.status === 'WAIVERS' && x.waiverProcessDate && p.fullName) wv[p.fullName] = +x.waiverProcessDate; });
  return wv;
}
function ownership_(LG) {
  var o = {}, any = false;
  [{limit: 400, sortPercOwned: {sortAsc: false, sortPriority: 1}}, {limit: 120, sortPercChanged: {sortAsc: false, sortPriority: 1}}, {limit: 120, sortPercChanged: {sortAsc: true, sortPriority: 1}}].forEach(function (flt) {
    var j = getJson_(LG + '?view=kona_player_info', {'x-fantasy-filter': JSON.stringify({players: flt})});
    (j.players || []).forEach(function (x) {
      var p = x.player || {}, ow = p.ownership || {};
      if (p.fullName && ow.percentOwned != null) {
        o[p.fullName] = [Math.round(ow.percentOwned * 10) / 10, Math.round((ow.percentChange || 0) * 100) / 100, Math.round((ow.percentStarted || 0) * 10) / 10, p.id || 0];  // [3] = ESPN id, for player photos in the NEW ARP look
        any = true;
      }
    });
  });
  return any ? o : null;
}


/* ------------------------------------------------- Claude connector (MCP)
   2.88 (Arp 2026-11-19: "a better way to use Claude on top"). Friends add this
   web app's /exec URL as a custom connector in their own Claude app; Claude then
   asks for the league's data itself. Read-only, no passcodes or logins: it only
   serves the "ai" brief that open apps write (rules, matchups, rosters, stats,
   free agents), the same data the in-app Ask Claude prompt has. */
var MCP_TOOLS = [
  {name: 'list_teams', description: 'List the teams in the Fantasy Ballerz league (number, name, category record) and when the data was last updated. Call this first if you do not know which team is the user\'s, then ask the user which team is theirs.',
   inputSchema: {type: 'object', properties: {}}},
  {name: 'get_team', description: 'Everything about ANY team in the league (the user\'s, their opponent, or any other team, e.g. for trade ideas): league rules (pickup limit, waivers, IR, roster lock), this week\'s head-to-head matchup by category (now, projected final, chance to win), the full roster and the opponent\'s roster with ESPN projections, season, last 14 and last 7 days per game, games left this week and next, injuries, every pickup this matchup with its real box-score impact, and the app planner\'s suggested moves when available.',
   inputSchema: {type: 'object', properties: {team: {type: 'string', description: 'Team name (or part of it) or team number from list_teams'}}, required: ['team']}},
  {name: 'get_free_agents', description: 'The standings and free agents with a game left (up to 80, best ESPN projection first) with projection, season, last 14 and last 7 days per game, games this week and next, % rostered on ESPN, waiver status and injury notes. Optional position filter. For any other free agent, use get_player.',
   inputSchema: {type: 'object', properties: {position: {type: 'string', description: 'Optional: PG, SG, SF, PF, C, G or F'}}}},
  {name: 'get_player', description: 'One player in depth: who has him (team, today\'s slot, IR, free agent or waivers), projection, season, last 14 and last 7 days, games this week and next, injury, up to 30 recent game box scores, recent news and last NBA season\'s averages. Full detail for every rostered player and the best 200 free agents; a one-line summary for every other free agent who has played.',
   inputSchema: {type: 'object', properties: {name: {type: 'string', description: 'Player name or part of it'}}, required: ['name']}},
  {name: 'get_moves', description: 'Every free-agent and waiver pickup of the season by team, week by week: who was added, who was dropped, how many starts, and whether it won or cost the team a category (real box scores). Leave team empty for every team.',
   inputSchema: {type: 'object', properties: {team: {type: 'string', description: 'Optional team name or number'}}}},
  {name: 'get_scoreboard', description: 'This week\'s scoreboard for every matchup in the league: categories won now, projected final, chance to win, and every category\'s score.',
   inputSchema: {type: 'object', properties: {}}},
  {name: 'get_transactions', description: 'The full transaction log of the season: every add, drop and trade by every team, by date and week. Optional team filter.',
   inputSchema: {type: 'object', properties: {team: {type: 'string', description: 'Optional team name or number'}}}},
  {name: 'get_results', description: 'Week-by-week matchup results for the season: for every matchup, both teams\' real totals in every category and who won each, plus every team\'s rank in each category that week (the current week shows totals so far). Use it for trends like which categories a team keeps losing, and category standings by week. Optional team and week filters.',
   inputSchema: {type: 'object', properties: {team: {type: 'string', description: 'Optional team name or number'}, week: {type: 'number', description: 'Optional week number'}}}},
  {name: 'get_schedule', description: 'Who plays whom in every remaining regular-season week, and how many NBA games each NBA team plays in each of the next six fantasy weeks (for streaming and planning).',
   inputSchema: {type: 'object', properties: {}}},
  {name: 'get_draft', description: 'This season\'s draft results: every pick by number and round, the team, the player, and who has him now.',
   inputSchema: {type: 'object', properties: {}}},
  {name: 'get_league_analytics', description: 'League analytics from the app: season category standings for every team (real totals with league rank in each category, and each category\'s head-to-head W-L-T), power rankings, every team\'s rank in each category (for trade fits: who needs what, who has surplus), playoff chances from a simulation of the weeks left, and the NBA schedule in our fantasy playoff weeks.',
   inputSchema: {type: 'object', properties: {}}}
];
var MCP_INSTR = 'You are the analyst for the Fantasy Ballerz league, a 10-team ESPN head-to-head categories fantasy basketball league among friends (8 categories: FG%, FT%, 3PM, REB, AST, STL, BLK, PTS). The data is live from the league app.\n' +
  'How to work: 1) Find out which team is the user\'s (list_teams, then ask; remember it). 2) Pull what the question needs, and pull generously: get_team for the user\'s team, their opponent or any other team; get_free_agents and get_player to compare pickups and check game logs and news; get_scoreboard for the whole week; get_moves for what pickups really did this season; get_transactions for every add, drop and trade; get_results for week-by-week category results (trends, what a team keeps losing); get_schedule for future opponents and NBA games per week; get_draft for draft picks; get_league_analytics for season category standings by team, power rankings, category strength ranks, playoff chances and playoff schedules. 3) Give specific, numbers-backed answers: name players, days and categories, compare options side by side, and say why.\n' +
  'Rules that matter: IR slots are separate from the 13 active spots (dropping an IR player does not open an active spot). Respect the pickup limit, waivers, same-day drop rule and roster lock in get_team. Categories are won per week, so weigh what is still winnable or lost, games left and FG%/FT% volume. The planner\'s moves are a projection model\'s suggestion, not gospel.\n' +
  'Ideas welcome: trades that fit both teams\' category needs, streaming plans, punt strategies, playoff-schedule targets, sell-high and buy-low. Mention the data age if it is over an hour old. Never talk about betting or money.';
function mcpOut_(b) {
  if (b.id === undefined || b.id === null) return ContentService.createTextOutput('');   // a notification: nothing to answer
  var r;
  try { r = {jsonrpc: '2.0', id: b.id, result: mcp_(b.method, b.params || {})}; }
  catch (x) { r = {jsonrpc: '2.0', id: b.id, error: {code: x.rpc || -32603, message: String(x.message || x)}}; }
  return out_(r);
}
function mcpText_(t) { return {content: [{type: 'text', text: t}]}; }
function mcp_(m, p) {
  if (m === 'initialize') return {protocolVersion: p.protocolVersion || '2025-06-18', capabilities: {tools: {}},
    serverInfo: {name: 'fantasy-ballerz', title: 'Fantasy Ballerz', version: '2.93'},
    instructions: MCP_INSTR};
  if (m === 'ping') return {};
  if (m === 'tools/list') return {tools: MCP_TOOLS};
  if (m === 'resources/list') return {resources: []};
  if (m === 'prompts/list') return {prompts: []};
  if (m !== 'tools/call') { var e = new Error('Method not found: ' + m); e.rpc = -32601; throw e; }
  var ai = getDoc_('ai', SEASON);
  if (!ai || !ai.teams) return mcpText_('No data yet. Someone in the league needs to open the Fantasy Ballerz app while logged in; it uploads the data within a few minutes.');
  var age = Math.round((Date.now() - (ai.at || 0)) / 60000), when = 'Data updated ' + (age < 1 ? 'just now' : age < 120 ? age + ' min ago' : Math.round(age / 60) + ' hours ago') + ' (' + Utilities.formatDate(new Date(ai.at || 0), 'America/New_York', 'EEE MMM d, h:mm a') + ' ET).' + (age > 360 ? ' This is old: games may have been played since. Opening the app refreshes it.' : '');
  var a = p.arguments || {}, ids = Object.keys(ai.teams);
  if (p.name === 'list_teams') return mcpText_(when + '\n' + ids.map(function (k) { var t = ai.teams[k]; return k + '. ' + t.name + (t.rec ? ' (' + t.rec + ')' : ''); }).join('\n'));
  var NEW = ' (Not in the uploaded data yet: it appears once someone opens app version 2.92 or later.)';
  var findTeam = function (v) { var q = String(v || '').trim().toLowerCase(), hit = ai.teams[q] ? q : null;
    if (!hit) ids.forEach(function (k) { if (!hit && String(ai.teams[k].name).toLowerCase() === q) hit = k; });
    if (!hit) ids.forEach(function (k) { if (!hit && q && String(ai.teams[k].name).toLowerCase().indexOf(q) >= 0) hit = k; });
    return hit; };
  if (p.name === 'get_free_agents') {
    var lg = String(ai.league || ''), pos = String(a.position || '').trim().toUpperCase();
    if (pos) { var pm = {G: ['PG', 'SG'], F: ['SF', 'PF']}[pos] || [pos];
      lg = lg.split('\n').filter(function (l) { if (l.indexOf('- ') !== 0) return true; var m = l.match(/^- [^(]+\([A-Z]+, ([A-Z\/]+)/); return m && m[1].split('/').some(function (x) { return pm.indexOf(x) >= 0; }); }).join('\n'); }
    return mcpText_(when + '\n' + lg);
  }
  if (p.name === 'get_player') {
    var P = ai.players || {}, names = Object.keys(P); if (!names.length) return mcpText_(when + NEW);
    var nq = String(a.name || '').trim().toLowerCase(), norm = function (x) { return String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var hits = names.filter(function (n) { return norm(n) === norm(nq); });
    if (!hits.length) hits = names.filter(function (n) { return nq && norm(n).indexOf(norm(nq)) >= 0; });
    if (!hits.length) { var MO = ai.more || {}, mh = Object.keys(MO).filter(function (n) { return nq && norm(n).indexOf(norm(nq)) >= 0; });
      if (mh.length) return mcpText_(when + '\n' + mh.slice(0, 5).map(function (n) { return MO[n]; }).join('\n'));
      return mcpText_('No player matches "' + a.name + '". Only players who have played this season are listed.'); }
    return mcpText_(when + '\n' + hits.slice(0, 3).map(function (n) { return P[n]; }).join('\n\n') + (hits.length > 3 ? '\nAlso matched: ' + hits.slice(3, 12).join(', ') : ''));
  }
  if (p.name === 'get_moves') {
    var M = ai.moves; if (!M) return mcpText_(when + NEW);
    var tk = a.team ? findTeam(a.team) : null; if (a.team && !tk) return mcpText_('No team matches "' + a.team + '".');
    return mcpText_(when + '\n' + (tk ? [tk] : ids).map(function (k) { return 'MOVES: ' + ai.teams[k].name + '\n' + (M[k] || 'No pickups this season.'); }).join('\n\n'));
  }
  if (p.name === 'get_transactions') {
    var X = ai.tx; if (!X) return mcpText_(when + NEW);
    var tt = a.team ? findTeam(a.team) : null; if (a.team && !tt) return mcpText_('No team matches "' + a.team + '".');
    var xs = X.filter(function (e) { return !tt || String(e.T) === String(tt) || String(e.T2) === String(tt); });
    return mcpText_(when + '\nTRANSACTIONS' + (tt ? ' (' + ai.teams[tt].name + ')' : '') + ', oldest first (' + xs.length + '):\n' + (xs.map(function (e) { return e.t; }).join('\n') || 'None.'));
  }
  if (p.name === 'get_results') {
    if (!ai.results) return mcpText_(when + NEW);
    var rt = a.team ? findTeam(a.team) : null; if (a.team && !rt) return mcpText_('No team matches "' + a.team + '".');
    var blocks = String(ai.results).split(/\n(?=WEEK )/);
    if (a.week) blocks = blocks.filter(function (b) { return b.indexOf('WEEK ' + Number(a.week) + ' ') === 0; });
    if (rt) blocks = blocks.map(function (b) { var ls = b.split('\n'); return [ls[0]].concat(ls.slice(1).filter(function (l) { return l.indexOf('- ') !== 0 || l.indexOf(ai.teams[rt].name) >= 0; })).join('\n'); });
    return mcpText_(when + '\n' + (blocks.join('\n') || 'No results for that week.'));
  }
  if (p.name === 'get_schedule') return mcpText_(when + '\n' + (ai.sched || NEW));
  if (p.name === 'get_draft') return mcpText_(when + '\n' + (ai.draft || 'No draft results in the app for this season.'));
  if (p.name === 'get_scoreboard') return mcpText_(when + '\n' + (ai.board || NEW));
  if (p.name === 'get_league_analytics') return mcpText_(when + '\n' + (ai.stats || NEW) + '\n\n' + String(ai.league || '').split('\nFREE AGENTS')[0]);
  if (p.name === 'get_team') {
    var hit = findTeam(a.team);
    if (!hit) return mcpText_('No team matches "' + a.team + '". Teams: ' + ids.map(function (k) { return k + '. ' + ai.teams[k].name; }).join('; '));
    return mcpText_(when + '\n' + ai.teams[hit].text);
  }
  var e2 = new Error('Unknown tool: ' + p.name); e2.rpc = -32602; throw e2;
}
