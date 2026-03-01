const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const PORT = process.env.PORT || 8080;
const DATA_DIR = process.env.DATA_DIR || '/data';
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const ADMIN_PASS = process.env.ADMIN_PASS || '';

// Telegram initData validation (HMAC-SHA256)
function validateTelegramData(initData) {
  if (!BOT_TOKEN || !initData) return false;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return false;
    params.delete('hash');
    const keys = [...params.keys()].sort();
    const dataCheckString = keys.map(k => k + '=' + params.get(k)).join('\n');
    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const hmac = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
    return hmac === hash;
  } catch (e) { return false; }
}

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'progress.db'));
db.pragma('journal_mode = WAL');

// ---- Core tables ----
db.exec(`CREATE TABLE IF NOT EXISTS progress (
  uid TEXT PRIMARY KEY,
  bestScore INTEGER DEFAULT 0,
  totalGames INTEGER DEFAULT 0,
  totalScore INTEGER DEFAULT 0,
  maxPlanet INTEGER DEFAULT 0,
  coins INTEGER DEFAULT 0,
  fingerprint TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_fp ON progress(fingerprint)`);
try { db.exec(`ALTER TABLE progress ADD COLUMN name TEXT`); } catch (_) {}

// ---- Feature 1: Analytics tables ----
db.exec(`CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT,
  event TEXT,
  data TEXT,
  ts TEXT DEFAULT (datetime('now'))
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_events_event ON events(event)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts)`);

db.exec(`CREATE TABLE IF NOT EXISTS sessions (
  uid TEXT,
  day TEXT,
  PRIMARY KEY(uid, day)
)`);

// ---- Feature 2: Referrals table ----
db.exec(`CREATE TABLE IF NOT EXISTS referrals (
  referrer TEXT,
  referred TEXT,
  coins_given INTEGER DEFAULT 50,
  ts TEXT DEFAULT (datetime('now')),
  PRIMARY KEY(referrer, referred)
)`);

// ---- Feature 3: Tournament tables ----
db.exec(`CREATE TABLE IF NOT EXISTS tournament_scores (
  uid TEXT,
  week TEXT,
  score INTEGER,
  planet INTEGER,
  games INTEGER DEFAULT 0,
  updated_at TEXT,
  PRIMARY KEY(uid, week)
)`);
db.exec(`CREATE TABLE IF NOT EXISTS tournament_history (
  week TEXT PRIMARY KEY,
  winner_uid TEXT,
  winner_name TEXT,
  winner_score INTEGER
)`);

// ---- Feature 4: Replays table ----
db.exec(`CREATE TABLE IF NOT EXISTS replays (
  id TEXT PRIMARY KEY,
  uid TEXT,
  name TEXT,
  score INTEGER,
  planet INTEGER,
  seed INTEGER,
  inputs TEXT,
  ts TEXT DEFAULT (datetime('now'))
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_replays_score ON replays(score DESC)`);

// ---- Feature 5: Battle Pass tables ----
db.exec(`CREATE TABLE IF NOT EXISTS battle_pass_seasons (
  id INTEGER PRIMARY KEY,
  name TEXT,
  start_date TEXT,
  end_date TEXT,
  active INTEGER DEFAULT 1
)`);
db.exec(`CREATE TABLE IF NOT EXISTS battle_pass (
  uid TEXT,
  season INTEGER,
  xp INTEGER DEFAULT 0,
  tier INTEGER DEFAULT 0,
  premium INTEGER DEFAULT 0,
  claimed TEXT DEFAULT '[]',
  PRIMARY KEY(uid, season)
)`);

// Insert default season if none exists
const seasonCount = db.prepare('SELECT COUNT(*) as cnt FROM battle_pass_seasons').get().cnt;
if (seasonCount === 0) {
  db.exec(`INSERT INTO battle_pass_seasons (id, name, start_date, end_date, active)
    VALUES (1, 'Season 1', date('now'), date('now', '+90 days'), 1)`);
}

// ---- Battle Pass Tier Rewards (30 tiers) ----
const BP_TIERS = [
  { tier: 1,  free: { type: 'coins', amount: 20 },  premium: { type: 'coins', amount: 50 } },
  { tier: 2,  free: { type: 'coins', amount: 30 },  premium: { type: 'skin', id: 'bp_trail_flame', name: 'BP Flame Trail' } },
  { tier: 3,  free: { type: 'coins', amount: 25 },  premium: { type: 'coins', amount: 75 } },
  { tier: 4,  free: { type: 'coins', amount: 40 },  premium: { type: 'coins', amount: 80 } },
  { tier: 5,  free: { type: 'skin', id: 'bp_ball_steel', name: 'BP Steel Ball' }, premium: { type: 'coins', amount: 100 } },
  { tier: 6,  free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 60 } },
  { tier: 7,  free: { type: 'coins', amount: 35 },  premium: { type: 'skin', id: 'bp_death_electric', name: 'BP Electric Death' } },
  { tier: 8,  free: { type: 'coins', amount: 40 },  premium: { type: 'coins', amount: 90 } },
  { tier: 9,  free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 70 } },
  { tier: 10, free: { type: 'coins', amount: 50 },  premium: { type: 'skin', id: 'bp_ball_plasma', name: 'BP Plasma Ball' } },
  { tier: 11, free: { type: 'coins', amount: 25 },  premium: { type: 'coins', amount: 60 } },
  { tier: 12, free: { type: 'coins', amount: 35 },  premium: { type: 'coins', amount: 80 } },
  { tier: 13, free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 70 } },
  { tier: 14, free: { type: 'coins', amount: 40 },  premium: { type: 'coins', amount: 90 } },
  { tier: 15, free: { type: 'skin', id: 'bp_trail_ice', name: 'BP Ice Trail' }, premium: { type: 'coins', amount: 150 } },
  { tier: 16, free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 60 } },
  { tier: 17, free: { type: 'coins', amount: 35 },  premium: { type: 'coins', amount: 75 } },
  { tier: 18, free: { type: 'coins', amount: 40 },  premium: { type: 'coins', amount: 85 } },
  { tier: 19, free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 70 } },
  { tier: 20, free: { type: 'coins', amount: 60 },  premium: { type: 'skin', id: 'bp_ball_void', name: 'BP Void Ball' } },
  { tier: 21, free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 65 } },
  { tier: 22, free: { type: 'coins', amount: 35 },  premium: { type: 'coins', amount: 80 } },
  { tier: 23, free: { type: 'coins', amount: 40 },  premium: { type: 'coins', amount: 90 } },
  { tier: 24, free: { type: 'coins', amount: 30 },  premium: { type: 'coins', amount: 70 } },
  { tier: 25, free: { type: 'skin', id: 'bp_death_galaxy', name: 'BP Galaxy Death' }, premium: { type: 'coins', amount: 200 } },
  { tier: 26, free: { type: 'coins', amount: 35 },  premium: { type: 'coins', amount: 75 } },
  { tier: 27, free: { type: 'coins', amount: 40 },  premium: { type: 'coins', amount: 85 } },
  { tier: 28, free: { type: 'coins', amount: 45 },  premium: { type: 'coins', amount: 100 } },
  { tier: 29, free: { type: 'coins', amount: 50 },  premium: { type: 'coins', amount: 120 } },
  { tier: 30, free: { type: 'coins', amount: 100 }, premium: { type: 'skin', id: 'bp_ball_cosmic', name: 'BP Cosmic Ball' } },
];
const XP_PER_TIER = 100;

// ---- Prepared Statements ----
const stmtGet = db.prepare('SELECT * FROM progress WHERE uid = ?');
const stmtGetFP = db.prepare('SELECT * FROM progress WHERE fingerprint = ? ORDER BY bestScore DESC LIMIT 1');
const stmtUpsert = db.prepare(`INSERT INTO progress (uid, bestScore, totalGames, totalScore, maxPlanet, coins, fingerprint, name, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  ON CONFLICT(uid) DO UPDATE SET
    bestScore = MAX(bestScore, excluded.bestScore),
    totalGames = MAX(totalGames, excluded.totalGames),
    totalScore = MAX(totalScore, excluded.totalScore),
    maxPlanet = MAX(maxPlanet, excluded.maxPlanet),
    coins = MAX(coins, excluded.coins),
    fingerprint = COALESCE(excluded.fingerprint, fingerprint),
    name = CASE WHEN excluded.name IS NOT NULL AND excluded.name != '' THEN excluded.name ELSE name END,
    updated_at = datetime('now')`);

const stmtLeaderboard = db.prepare(`
  SELECT COALESCE(NULLIF(name, ''), 'Anonymous') AS name,
         bestScore, maxPlanet, totalGames, uid
  FROM progress
  ORDER BY bestScore DESC
  LIMIT 100`);

const stmtPlayerRank = db.prepare(`
  SELECT rank, name, bestScore, maxPlanet, totalGames FROM (
    SELECT uid,
           COALESCE(NULLIF(name, ''), 'Anonymous') AS name,
           bestScore, maxPlanet, totalGames,
           ROW_NUMBER() OVER (ORDER BY bestScore DESC) AS rank
    FROM progress
  ) WHERE uid = ?`);

const stmtTotalPlayers = db.prepare('SELECT COUNT(*) as cnt FROM progress');
const stmtBetterThan = db.prepare('SELECT COUNT(*) as cnt FROM progress WHERE bestScore < ?');

// Analytics statements
const stmtInsertEvent = db.prepare('INSERT INTO events (uid, event, data, ts) VALUES (?, ?, ?, datetime(?))');
const stmtUpsertSession = db.prepare('INSERT OR IGNORE INTO sessions (uid, day) VALUES (?, ?)');

// Referral statements
const stmtInsertReferral = db.prepare('INSERT OR IGNORE INTO referrals (referrer, referred) VALUES (?, ?)');
const stmtAddCoins = db.prepare('UPDATE progress SET coins = coins + ? WHERE uid = ?');
const stmtCountReferrals = db.prepare('SELECT COUNT(*) as cnt FROM referrals WHERE referrer = ?');
const stmtListReferrals = db.prepare('SELECT referred, coins_given, ts FROM referrals WHERE referrer = ? ORDER BY ts DESC LIMIT 50');

// Tournament statements
const stmtUpsertTournament = db.prepare(`INSERT INTO tournament_scores (uid, week, score, planet, games, updated_at)
  VALUES (?, ?, ?, ?, 1, datetime('now'))
  ON CONFLICT(uid, week) DO UPDATE SET
    score = MAX(score, excluded.score),
    planet = MAX(planet, excluded.planet),
    games = games + 1,
    updated_at = datetime('now')`);
const stmtTournamentTop = db.prepare(`
  SELECT ts.uid, COALESCE(NULLIF(p.name, ''), 'Anonymous') AS name, ts.score, ts.planet, ts.games
  FROM tournament_scores ts
  LEFT JOIN progress p ON ts.uid = p.uid
  WHERE ts.week = ?
  ORDER BY ts.score DESC
  LIMIT 50`);
const stmtTournamentRank = db.prepare(`
  SELECT rank, name, score, planet, games FROM (
    SELECT ts.uid,
           COALESCE(NULLIF(p.name, ''), 'Anonymous') AS name,
           ts.score, ts.planet, ts.games,
           ROW_NUMBER() OVER (ORDER BY ts.score DESC) AS rank
    FROM tournament_scores ts
    LEFT JOIN progress p ON ts.uid = p.uid
    WHERE ts.week = ?
  ) WHERE uid = ?`);
const stmtTournamentHistory = db.prepare('SELECT * FROM tournament_history ORDER BY week DESC LIMIT 10');

// Replay statements
const stmtInsertReplay = db.prepare('INSERT OR REPLACE INTO replays (id, uid, name, score, planet, seed, inputs, ts) VALUES (?, ?, ?, ?, ?, ?, ?, datetime(\'now\'))');
const stmtBestReplay = db.prepare('SELECT * FROM replays ORDER BY score DESC LIMIT 1');
const stmtGetReplay = db.prepare('SELECT * FROM replays WHERE id = ?');
const stmtCleanReplays = db.prepare('DELETE FROM replays WHERE id NOT IN (SELECT id FROM replays ORDER BY score DESC LIMIT 100)');

// Battle Pass statements
const stmtGetActiveSeason = db.prepare('SELECT * FROM battle_pass_seasons WHERE active = 1 ORDER BY id DESC LIMIT 1');
const stmtGetBP = db.prepare('SELECT * FROM battle_pass WHERE uid = ? AND season = ?');
const stmtUpsertBP = db.prepare(`INSERT INTO battle_pass (uid, season, xp, tier, premium, claimed)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(uid, season) DO UPDATE SET
    xp = excluded.xp,
    tier = excluded.tier,
    premium = excluded.premium,
    claimed = excluded.claimed`);

// ---- Helpers ----
function getCurrentWeek() {
  const now = new Date();
  const jan1 = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now - jan1) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function getWeekEnd() {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = (day === 0 ? 0 : 7 - day);
  const end = new Date(now);
  end.setUTCDate(end.getUTCDate() + diff);
  end.setUTCHours(24, 0, 0, 0);
  return end.toISOString();
}

function readBody(req, maxLen) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; if (body.length > maxLen) { req.destroy(); reject(new Error('too large')); } });
    req.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
  });
}

function jsonRes(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// ---- Admin Dashboard HTML ----
function getAdminHTML() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Bounce Orbit Admin</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,sans-serif;background:#0a0a1a;color:#e0e0e0;padding:20px}
h1{color:#4488ff;margin-bottom:20px}h2{color:#44ff88;margin:20px 0 10px;font-size:18px}
.card{background:#12122a;border:1px solid #ffffff15;border-radius:8px;padding:16px;margin-bottom:12px}
.stat{display:inline-block;text-align:center;padding:12px 20px;margin:4px}.stat .val{font-size:28px;font-weight:bold;color:#4488ff}
.stat .lbl{font-size:12px;color:#888;margin-top:4px}
table{width:100%;border-collapse:collapse;margin-top:8px}th,td{padding:8px 12px;text-align:left;border-bottom:1px solid #ffffff10}
th{color:#888;font-size:12px;text-transform:uppercase}tr:hover{background:#ffffff08}
.btn{background:#4488ff22;border:1px solid #4488ff;color:#4488ff;padding:8px 16px;border-radius:6px;cursor:pointer;font-size:13px}
.btn:hover{background:#4488ff44}input,select{background:#1a1a2e;border:1px solid #ffffff20;color:#e0e0e0;padding:6px 10px;border-radius:4px;margin-right:8px}
</style></head><body>
<h1>Bounce Orbit Admin Dashboard</h1>
<div id="stats" class="card"><div class="stat"><div class="val" id="dau">-</div><div class="lbl">DAU</div></div>
<div class="stat"><div class="val" id="wau">-</div><div class="lbl">WAU</div></div>
<div class="stat"><div class="val" id="mau">-</div><div class="lbl">MAU</div></div>
<div class="stat"><div class="val" id="total">-</div><div class="lbl">Total Players</div></div>
<div class="stat"><div class="val" id="totalGames">-</div><div class="lbl">Total Games</div></div></div>
<h2>Retention</h2><div class="card" id="retentionCard">Loading...</div>
<h2>Event Counts (last 24h)</h2><div class="card" id="eventCounts">Loading...</div>
<h2>Score Distribution</h2><div class="card" id="scoreDist">Loading...</div>
<h2>Event Log</h2><div class="card">
<select id="eventFilter"><option value="">All Events</option>
<option value="game_start">game_start</option><option value="game_end">game_end</option>
<option value="death">death</option><option value="shop_purchase">shop_purchase</option>
<option value="achievement_unlock">achievement_unlock</option><option value="daily_claim">daily_claim</option>
<option value="portal_enter">portal_enter</option><option value="tutorial_complete">tutorial_complete</option>
<option value="continue_used">continue_used</option><option value="referral">referral</option></select>
<input type="number" id="eventLimit" value="50" min="1" max="500" style="width:70px">
<button class="btn" onclick="loadEvents()">Load</button>
<table><thead><tr><th>Time</th><th>UID</th><th>Event</th><th>Data</th></tr></thead><tbody id="eventTable"></tbody></table></div>
<script>
const P=new URLSearchParams(location.search).get('pass')||'';
async function api(u){const r=await fetch(u+(u.includes('?')?'&':'?')+'pass='+P);return r.json();}
async function load(){
  const s=await api('/admin/api/stats');
  document.getElementById('dau').textContent=s.dau||0;
  document.getElementById('wau').textContent=s.wau||0;
  document.getElementById('mau').textContent=s.mau||0;
  document.getElementById('total').textContent=s.totalPlayers||0;
  document.getElementById('totalGames').textContent=s.totalGames||0;
  // Retention
  let rh='<table><tr><th>Day</th><th>Retained</th><th>Rate</th></tr>';
  if(s.retention)s.retention.forEach(r=>{rh+='<tr><td>D'+r.day+'</td><td>'+r.count+'</td><td>'+r.rate+'%</td></tr>';});
  rh+='</table>';document.getElementById('retentionCard').innerHTML=rh;
  // Event counts
  let eh='<table><tr><th>Event</th><th>Count</th></tr>';
  if(s.eventCounts)s.eventCounts.forEach(e=>{eh+='<tr><td>'+e.event+'</td><td>'+e.count+'</td></tr>';});
  eh+='</table>';document.getElementById('eventCounts').innerHTML=eh;
  // Score dist
  let sd='<table><tr><th>Range</th><th>Players</th></tr>';
  if(s.scoreDist)s.scoreDist.forEach(d=>{sd+='<tr><td>'+d.range+'</td><td>'+d.count+'</td></tr>';});
  sd+='</table>';document.getElementById('scoreDist').innerHTML=sd;
  loadEvents();
}
async function loadEvents(){
  const ev=document.getElementById('eventFilter').value;
  const lim=document.getElementById('eventLimit').value;
  let u='/admin/api/events?limit='+lim;if(ev)u+='&event='+ev;
  const data=await api(u);
  let h='';data.forEach(e=>{h+='<tr><td>'+e.ts+'</td><td style="font-size:11px">'+e.uid+'</td><td>'+e.event+'</td><td style="font-size:11px;max-width:300px;overflow:hidden;text-overflow:ellipsis">'+e.data+'</td></tr>';});
  document.getElementById('eventTable').innerHTML=h;
}
load();
</script></body></html>`;
}

// Telegram Bot webhook handler
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const GAME_URL = 'https://bounceorbit.softcenter.pro';

function tgSend(method, body) {
  const data = JSON.stringify(body);
  const u = new URL(`${TG_API}/${method}`);
  const opts = { method: 'POST', hostname: u.hostname, path: u.pathname,
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } };
  const r = require('https').request(opts);
  r.write(data); r.end();
}

function handleTelegramUpdate(upd) {
  if (!upd.message || !upd.message.text) return;
  const chat = upd.message.chat.id;
  const text = upd.message.text.trim();

  if (text === '/start' || text.startsWith('/start ')) {
    const param = text.split(' ')[1] || '';
    let msg = '\u{1F680} *Bounce Orbit*\n\n\u0413\u0438\u043F\u0435\u0440\u043A\u0430\u0437\u0443\u0430\u043B\u044C\u043D\u0430\u044F \u043E\u0440\u0431\u0438\u0442\u0430\u043B\u044C\u043D\u0430\u044F \u0430\u0440\u043A\u0430\u0434\u0430 \u0432 \u043A\u043E\u0441\u043C\u043E\u0441\u0435\\!\n\n'
      + '\u{1F3AE} \u0422\u0430\u043F\u0430\u0439, \u0447\u0442\u043E\u0431\u044B \u043C\u0435\u043D\u044F\u0442\u044C \u043E\u0440\u0431\u0438\u0442\u044B\n'
      + '\u{1F48E} \u0421\u043E\u0431\u0438\u0440\u0430\u0439 \u043C\u043E\u043D\u0435\u0442\u044B \u0438 \u0431\u043E\u043D\u0443\u0441\u044B\n'
      + '\u{1F300} \u0412\u0445\u043E\u0434\u0438 \u0432 \u043F\u043E\u0440\u0442\u0430\u043B\u044B \u043D\u0430 \u043D\u043E\u0432\u044B\u0435 \u043F\u043B\u0430\u043D\u0435\u0442\u044B\n'
      + '\u{1F3C6} \u0421\u043E\u0440\u0435\u0432\u043D\u0443\u0439\u0441\u044F \u0441 \u0434\u0440\u0443\u0437\u044C\u044F\u043C\u0438 \u0432 \u0442\u0430\u0431\u043B\u0438\u0446\u0435 \u043B\u0438\u0434\u0435\u0440\u043E\u0432\n\n'
      + '\u041D\u0430\u0436\u043C\u0438 *Play* \u0447\u0442\u043E\u0431\u044B \u043D\u0430\u0447\u0430\u0442\u044C\\!';

    let webAppUrl = GAME_URL;
    if (param && param.startsWith('c')) {
      const sc = parseInt(param.substring(1));
      if (sc > 0) msg = `\u{1F3AF} \u0422\u0435\u0431\u0435 \u0431\u0440\u043E\u0441\u0438\u043B\u0438 \u0432\u044B\u0437\u043E\u0432\\! \u041F\u043E\u0431\u0435\u0439 *${sc}* \u043E\u0447\u043A\u043E\u0432\\!\n\n` + msg;
      webAppUrl = `${GAME_URL}?c=${param.substring(1)}`;
    } else if (param && param.startsWith('ref_')) {
      // Feature 2: Pass referral param to web app
      webAppUrl = `${GAME_URL}?ref=${param.substring(4)}`;
    }

    tgSend('sendMessage', {
      chat_id: chat,
      text: msg,
      parse_mode: 'MarkdownV2',
      reply_markup: {
        inline_keyboard: [[
          { text: '\u{1F3AE} Play', web_app: { url: webAppUrl } }
        ],[
          { text: '\u{1F3C6} Leaderboard', web_app: { url: GAME_URL } },
          { text: '\u{1F4E2} Share', switch_inline_query: 'Play Bounce Orbit with me!' }
        ]]
      }
    });
  } else if (text === '/help') {
    tgSend('sendMessage', {
      chat_id: chat,
      text: '\u{1F3AE} *\u041A\u0430\u043A \u0438\u0433\u0440\u0430\u0442\u044C \u0432 Bounce Orbit:*\n\n'
        + '1\\. \u0422\u0430\u043F\u0430\u0439 \u043F\u043E \u044D\u043A\u0440\u0430\u043D\u0443, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0430\u0442\u044C\u0441\u044F \u043C\u0435\u0436\u0434\u0443 \u043E\u0440\u0431\u0438\u0442\u0430\u043C\u0438\n'
        + '2\\. \u0423\u043A\u043B\u043E\u043D\u044F\u0439\u0441\u044F \u043E\u0442 \u0430\u0441\u0442\u0435\u0440\u043E\u0438\u0434\u043E\u0432\n'
        + '3\\. \u0421\u043E\u0431\u0438\u0440\u0430\u0439 \u043C\u043E\u043D\u0435\u0442\u044B \u{1F4B0}\n'
        + '4\\. \u0412\u0445\u043E\u0434\u0438 \u0432 \u043F\u043E\u0440\u0442\u0430\u043B\u044B \u{1F300} \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0439\u0442\u0438 \u043D\u0430 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0443\u044E \u043F\u043B\u0430\u043D\u0435\u0442\u0443\n'
        + '5\\. \u0421\u043E\u0431\u0438\u0440\u0430\u0439 \u043F\u0430\u0432\u0435\u0440\u0430\u043F\u044B: \u0449\u0438\u0442, \u043C\u0430\u0433\u043D\u0438\u0442, \u0437\u0430\u043C\u0435\u0434\u043B\u0435\u043D\u0438\u0435, x2 \u043E\u0447\u043A\u043E\u0432\n\n'
        + '\u{1F3EA} \u0412 \u043C\u0430\u0433\u0430\u0437\u0438\u043D\u0435 \u043C\u043E\u0436\u043D\u043E \u043A\u0443\u043F\u0438\u0442\u044C \u0441\u043A\u0438\u043D\u044B \u0437\u0430 \u043C\u043E\u043D\u0435\u0442\u044B\n'
        + '\u{1F4C5} \u0417\u0430\u0445\u043E\u0434\u0438 \u043A\u0430\u0436\u0434\u044B\u0439 \u0434\u0435\u043D\u044C \u0437\u0430 \u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u044B\u043C\u0438 \u043D\u0430\u0433\u0440\u0430\u0434\u0430\u043C\u0438\\!',
      parse_mode: 'MarkdownV2',
      reply_markup: {
        inline_keyboard: [[
          { text: '\u{1F3AE} Play', web_app: { url: GAME_URL } }
        ]]
      }
    });
  }
}

const indexHTML = fs.readFileSync(path.join(__dirname, 'index.html'));
const STATIC_FILES = {
  '/manifest.json': { data: fs.existsSync(path.join(__dirname,'manifest.json')) ? fs.readFileSync(path.join(__dirname,'manifest.json')) : null, ct: 'application/json' },
  '/sw.js':         { data: fs.existsSync(path.join(__dirname,'sw.js')) ? fs.readFileSync(path.join(__dirname,'sw.js')) : null, ct: 'application/javascript' },
};

const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://${req.headers.host}`);

  try {

  // ========== ADMIN ROUTES (Feature 1) ==========
  if (url.pathname.startsWith('/admin')) {
    if (!ADMIN_PASS || url.searchParams.get('pass') !== ADMIN_PASS) {
      jsonRes(res, 403, { error: 'forbidden' }); return;
    }

    // GET /admin — dashboard HTML
    if (url.pathname === '/admin' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(getAdminHTML()); return;
    }

    // GET /admin/api/stats
    if (url.pathname === '/admin/api/stats' && req.method === 'GET') {
      const today = new Date().toISOString().slice(0, 10);
      const d7 = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const d30 = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

      const dau = db.prepare('SELECT COUNT(DISTINCT uid) as cnt FROM sessions WHERE day = ?').get(today).cnt;
      const wau = db.prepare('SELECT COUNT(DISTINCT uid) as cnt FROM sessions WHERE day >= ?').get(d7).cnt;
      const mau = db.prepare('SELECT COUNT(DISTINCT uid) as cnt FROM sessions WHERE day >= ?').get(d30).cnt;
      const totalPlayers = stmtTotalPlayers.get().cnt;
      const totalGames = db.prepare('SELECT COALESCE(SUM(totalGames), 0) as cnt FROM progress').get().cnt;

      // Retention: D1, D3, D7
      const retention = [];
      for (const d of [1, 3, 7]) {
        const targetDay = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
        const baseDay = new Date(Date.now() - (d + 1) * 86400000).toISOString().slice(0, 10);
        const baseUsers = db.prepare('SELECT COUNT(DISTINCT uid) as cnt FROM sessions WHERE day = ?').get(baseDay).cnt;
        const retained = db.prepare('SELECT COUNT(DISTINCT s2.uid) as cnt FROM sessions s1 JOIN sessions s2 ON s1.uid = s2.uid WHERE s1.day = ? AND s2.day = ?').get(baseDay, targetDay).cnt;
        retention.push({ day: d, count: retained, rate: baseUsers > 0 ? Math.round(retained / baseUsers * 100) : 0 });
      }

      // Event counts (last 24h)
      const eventCounts = db.prepare("SELECT event, COUNT(*) as count FROM events WHERE ts >= datetime('now', '-1 day') GROUP BY event ORDER BY count DESC").all();

      // Score distribution
      const scoreDist = db.prepare(`SELECT
        CASE
          WHEN bestScore < 50 THEN '0-49'
          WHEN bestScore < 100 THEN '50-99'
          WHEN bestScore < 200 THEN '100-199'
          WHEN bestScore < 500 THEN '200-499'
          WHEN bestScore < 1000 THEN '500-999'
          ELSE '1000+'
        END as range,
        COUNT(*) as count
        FROM progress GROUP BY range ORDER BY MIN(bestScore)`).all();

      jsonRes(res, 200, { dau, wau, mau, totalPlayers, totalGames, retention, eventCounts, scoreDist });
      return;
    }

    // GET /admin/api/events
    if (url.pathname === '/admin/api/events' && req.method === 'GET') {
      const event = url.searchParams.get('event') || '';
      const limit = Math.min(parseInt(url.searchParams.get('limit')) || 50, 500);
      let rows;
      if (event) {
        rows = db.prepare('SELECT * FROM events WHERE event = ? ORDER BY ts DESC LIMIT ?').all(event, limit);
      } else {
        rows = db.prepare('SELECT * FROM events ORDER BY ts DESC LIMIT ?').all(limit);
      }
      jsonRes(res, 200, rows); return;
    }
  }

  // ========== API: POST /api/event (Feature 1: Analytics) ==========
  if (url.pathname === '/api/event' && req.method === 'POST') {
    const d = await readBody(req, 5000);
    if (d.uid && d.event) {
      const now = new Date().toISOString();
      stmtInsertEvent.run(d.uid, d.event, JSON.stringify(d.data || {}), now);
      stmtUpsertSession.run(d.uid, now.slice(0, 10));
    }
    jsonRes(res, 200, { ok: true }); return;
  }

  // ========== API: POST /api/referral (Feature 2) ==========
  if (url.pathname === '/api/referral' && req.method === 'POST') {
    const d = await readBody(req, 1000);
    if (!d.referrer || !d.referred || d.referrer === d.referred) {
      jsonRes(res, 400, { error: 'invalid' }); return;
    }
    // Check both users exist
    const refRow = stmtGet.get(d.referrer);
    const refedRow = stmtGet.get(d.referred);
    if (!refRow || !refedRow) {
      jsonRes(res, 404, { error: 'user not found' }); return;
    }
    // Check duplicate
    const existing = db.prepare('SELECT 1 FROM referrals WHERE referrer = ? AND referred = ?').get(d.referrer, d.referred);
    if (existing) {
      jsonRes(res, 409, { error: 'already referred' }); return;
    }
    stmtInsertReferral.run(d.referrer, d.referred);
    stmtAddCoins.run(50, d.referrer);
    stmtAddCoins.run(50, d.referred);
    jsonRes(res, 200, { ok: true, coins: 50 }); return;
  }

  // ========== API: GET /api/referrals/:uid (Feature 2) ==========
  const matchRef = url.pathname.match(/^\/api\/referrals\/([a-zA-Z0-9_-]{4,50})$/);
  if (matchRef && req.method === 'GET') {
    const cnt = stmtCountReferrals.get(matchRef[1]).cnt;
    const list = stmtListReferrals.all(matchRef[1]);
    jsonRes(res, 200, { count: cnt, referrals: list }); return;
  }

  // ========== API: POST /api/tournament/score (Feature 3) ==========
  if (url.pathname === '/api/tournament/score' && req.method === 'POST') {
    const d = await readBody(req, 1000);
    if (!d.uid || d.score == null) { jsonRes(res, 400, { error: 'invalid' }); return; }
    const week = getCurrentWeek();
    stmtUpsertTournament.run(d.uid, week, d.score || 0, d.planet || 0);
    jsonRes(res, 200, { ok: true, week }); return;
  }

  // ========== API: GET /api/tournament/leaderboard (Feature 3) ==========
  if (url.pathname === '/api/tournament/leaderboard' && req.method === 'GET') {
    const week = getCurrentWeek();
    const rows = stmtTournamentTop.all(week);
    const weekEnd = getWeekEnd();
    jsonRes(res, 200, { week, weekEnd, leaderboard: rows }); return;
  }

  // ========== API: GET /api/tournament/leaderboard/:uid (Feature 3) ==========
  const matchTourney = url.pathname.match(/^\/api\/tournament\/leaderboard\/([a-zA-Z0-9_-]{4,50})$/);
  if (matchTourney && req.method === 'GET') {
    const week = getCurrentWeek();
    const row = stmtTournamentRank.get(week, matchTourney[1]);
    jsonRes(res, row ? 200 : 404, row || {}); return;
  }

  // ========== API: GET /api/tournament/history (Feature 3) ==========
  if (url.pathname === '/api/tournament/history' && req.method === 'GET') {
    const rows = stmtTournamentHistory.all();
    jsonRes(res, 200, rows); return;
  }

  // ========== API: POST /api/replay (Feature 4) ==========
  if (url.pathname === '/api/replay' && req.method === 'POST') {
    const d = await readBody(req, 100000);
    if (!d.uid || d.score == null || d.seed == null || !d.inputs) {
      jsonRes(res, 400, { error: 'invalid' }); return;
    }
    const id = crypto.randomUUID();
    const name = d.name || 'Anonymous';
    stmtInsertReplay.run(id, d.uid, name, d.score || 0, d.planet || 0, d.seed, JSON.stringify(d.inputs));
    stmtCleanReplays.run();
    jsonRes(res, 200, { ok: true, id }); return;
  }

  // ========== API: GET /api/replay/best (Feature 4) ==========
  if (url.pathname === '/api/replay/best' && req.method === 'GET') {
    const row = stmtBestReplay.get();
    if (!row) { jsonRes(res, 404, {}); return; }
    jsonRes(res, 200, { ...row, inputs: JSON.parse(row.inputs || '[]') }); return;
  }

  // ========== API: GET /api/replay/:id (Feature 4) ==========
  const matchReplay = url.pathname.match(/^\/api\/replay\/([a-zA-Z0-9-]{10,50})$/);
  if (matchReplay && req.method === 'GET') {
    const row = stmtGetReplay.get(matchReplay[1]);
    if (!row) { jsonRes(res, 404, {}); return; }
    jsonRes(res, 200, { ...row, inputs: JSON.parse(row.inputs || '[]') }); return;
  }

  // ========== API: GET /api/battlepass/:uid (Feature 5) ==========
  const matchBP = url.pathname.match(/^\/api\/battlepass\/([a-zA-Z0-9_-]{4,50})$/);
  if (matchBP && req.method === 'GET') {
    const season = stmtGetActiveSeason.get();
    if (!season) { jsonRes(res, 404, { error: 'no active season' }); return; }
    let bp = stmtGetBP.get(matchBP[1], season.id);
    if (!bp) {
      stmtUpsertBP.run(matchBP[1], season.id, 0, 0, 0, '[]');
      bp = { uid: matchBP[1], season: season.id, xp: 0, tier: 0, premium: 0, claimed: '[]' };
    }
    jsonRes(res, 200, {
      ...bp,
      claimed: JSON.parse(bp.claimed || '[]'),
      seasonName: season.name,
      seasonEnd: season.end_date,
      tiers: BP_TIERS,
      xpPerTier: XP_PER_TIER
    }); return;
  }

  // ========== API: POST /api/battlepass/xp (Feature 5) ==========
  if (url.pathname === '/api/battlepass/xp' && req.method === 'POST') {
    const d = await readBody(req, 1000);
    if (!d.uid || !d.xp) { jsonRes(res, 400, { error: 'invalid' }); return; }
    const season = stmtGetActiveSeason.get();
    if (!season) { jsonRes(res, 404, { error: 'no active season' }); return; }
    let bp = stmtGetBP.get(d.uid, season.id);
    if (!bp) {
      stmtUpsertBP.run(d.uid, season.id, 0, 0, 0, '[]');
      bp = { uid: d.uid, season: season.id, xp: 0, tier: 0, premium: 0, claimed: '[]' };
    }
    bp.xp += Math.abs(d.xp);
    bp.tier = Math.min(Math.floor(bp.xp / XP_PER_TIER), 30);
    stmtUpsertBP.run(bp.uid, bp.season, bp.xp, bp.tier, bp.premium, bp.claimed);
    jsonRes(res, 200, { ok: true, xp: bp.xp, tier: bp.tier }); return;
  }

  // ========== API: POST /api/battlepass/claim (Feature 5) ==========
  if (url.pathname === '/api/battlepass/claim' && req.method === 'POST') {
    const d = await readBody(req, 1000);
    if (!d.uid || d.tier == null) { jsonRes(res, 400, { error: 'invalid' }); return; }
    const season = stmtGetActiveSeason.get();
    if (!season) { jsonRes(res, 404, { error: 'no active season' }); return; }
    let bp = stmtGetBP.get(d.uid, season.id);
    if (!bp) { jsonRes(res, 404, { error: 'no progress' }); return; }
    if (bp.tier < d.tier) { jsonRes(res, 400, { error: 'tier not reached' }); return; }
    const claimed = JSON.parse(bp.claimed || '[]');
    const claimKey = d.track === 'premium' ? `p${d.tier}` : `f${d.tier}`;
    if (claimed.includes(claimKey)) { jsonRes(res, 409, { error: 'already claimed' }); return; }
    if (d.track === 'premium' && !bp.premium) { jsonRes(res, 403, { error: 'premium not unlocked' }); return; }
    // Get reward
    const tierDef = BP_TIERS.find(t => t.tier === d.tier);
    if (!tierDef) { jsonRes(res, 400, { error: 'invalid tier' }); return; }
    const reward = d.track === 'premium' ? tierDef.premium : tierDef.free;
    claimed.push(claimKey);
    stmtUpsertBP.run(bp.uid, bp.season, bp.xp, bp.tier, bp.premium, JSON.stringify(claimed));
    // Award reward
    if (reward.type === 'coins') {
      stmtAddCoins.run(reward.amount, d.uid);
    }
    jsonRes(res, 200, { ok: true, reward }); return;
  }

  // ========== API: POST /api/battlepass/premium (Feature 5) ==========
  if (url.pathname === '/api/battlepass/premium' && req.method === 'POST') {
    const d = await readBody(req, 1000);
    if (!d.uid) { jsonRes(res, 400, { error: 'invalid' }); return; }
    const season = stmtGetActiveSeason.get();
    if (!season) { jsonRes(res, 404, { error: 'no active season' }); return; }
    const user = stmtGet.get(d.uid);
    if (!user || user.coins < 500) { jsonRes(res, 400, { error: 'not enough coins' }); return; }
    stmtAddCoins.run(-500, d.uid);
    let bp = stmtGetBP.get(d.uid, season.id);
    if (!bp) {
      stmtUpsertBP.run(d.uid, season.id, 0, 0, 1, '[]');
    } else {
      stmtUpsertBP.run(bp.uid, bp.season, bp.xp, bp.tier, 1, bp.claimed);
    }
    jsonRes(res, 200, { ok: true }); return;
  }

  // ========== EXISTING API ROUTES ==========

  // API: GET /api/progress/:uid
  const matchUid = url.pathname.match(/^\/api\/progress\/([a-zA-Z0-9_-]{4,50})$/);
  if (matchUid && req.method === 'GET') {
    const row = stmtGet.get(matchUid[1]);
    res.writeHead(row ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(row ? JSON.stringify(row) : '{}');
    return;
  }

  // API: POST /api/progress/:uid
  if (matchUid && req.method === 'POST') {
    const d = await readBody(req, 10000);
    stmtUpsert.run(matchUid[1],
      d.bestScore || 0, d.totalGames || 0, d.totalScore || 0,
      d.maxPlanet || 0, d.coins || 0, d.fingerprint || null,
      (typeof d.name === 'string' && d.name.trim()) ? d.name.trim() : null);
    jsonRes(res, 200, { ok: true });
    return;
  }

  // API: GET /api/progress/fingerprint/:fp
  const matchFP = url.pathname.match(/^\/api\/progress\/fingerprint\/([a-z0-9]+)$/);
  if (matchFP && req.method === 'GET') {
    const row = stmtGetFP.get(matchFP[1]);
    res.writeHead(row ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(row ? JSON.stringify(row) : '{}');
    return;
  }

  // API: GET /api/leaderboard
  if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
    const rows = stmtLeaderboard.all();
    jsonRes(res, 200, rows);
    return;
  }

  // API: GET /api/leaderboard/:uid
  const matchLbUid = url.pathname.match(/^\/api\/leaderboard\/([a-zA-Z0-9_-]{4,50})$/);
  if (matchLbUid && req.method === 'GET') {
    const row = stmtPlayerRank.get(matchLbUid[1]);
    if (!row) { jsonRes(res, 404, {}); return; }
    jsonRes(res, 200, row);
    return;
  }

  // API: GET /api/percentile?score=N
  if (url.pathname === '/api/percentile' && req.method === 'GET') {
    const score = parseInt(url.searchParams.get('score')) || 0;
    const total = stmtTotalPlayers.get().cnt;
    const better = total > 0 ? stmtBetterThan.get(score).cnt : 0;
    const pct = total > 0 ? Math.round((better / total) * 100) : 0;
    jsonRes(res, 200, { percentile: pct, totalPlayers: total });
    return;
  }

  // API: POST /api/auth/telegram
  if (url.pathname === '/api/auth/telegram' && req.method === 'POST') {
    const d = await readBody(req, 10000);
    const valid = validateTelegramData(d.initData || '');
    jsonRes(res, 200, { valid });
    return;
  }

  // Telegram Bot Webhook
  if (url.pathname === '/webhook' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try {
        const upd = JSON.parse(body);
        handleTelegramUpdate(upd);
      } catch (e) {}
      res.writeHead(200); res.end('ok');
    });
    return;
  }

  // Serve static files (PWA)
  const sf = STATIC_FILES[url.pathname];
  if (sf && sf.data) {
    res.writeHead(200, { 'Content-Type': sf.ct });
    res.end(sf.data);
    return;
  }

  // Serve index.html for everything else
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(indexHTML);

  } catch (e) {
    if (!res.headersSent) {
      jsonRes(res, 500, { error: 'internal error' });
    }
  }
});

server.listen(PORT, () => console.log(`Bounce Orbit server on :${PORT}`));
