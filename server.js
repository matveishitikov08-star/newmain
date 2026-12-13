const connections = new Map();
const players = new Map();
const playersById = new Map();
let nextPlayerId = 1;
const BANNED_PLAYERS = new Set(['colorfulshadow55', 'kaos_modder', 'dagoat2i2', 'sen', 'sen.']);
let bansLoaded = false; const banQueue = { add: [], del: [] };   // writes waiting for the next tick, when env.DB is in hand
function isBannedPlayer(conn, name = '') {
  return BANNED_PLAYERS.has(String(conn?.username || '').trim().toLowerCase()) || BANNED_PLAYERS.has(String(name || '').trim().toLowerCase());
}

const RELAY_TYPES = new Set([
  'glass', 'door', 'splash', 'piece', 'cut', 'gore', 'grab', 'drop',
  'rip', 'tear', 'hit', 'challenge', 'morph', 'powers', 'mako', 'makoCaught',
  'cave', 'm32', 'stain', 'toolDrop', 'toolTake', 'knifeTake', 'doorBlow', 'mon', 'monKill', 'monOwner', 'spawnMon'
]);
const FILTER = (() => {   // the game's own filter (names.js rules): swears and slurs get starred, normal words with a bad one inside stay
  const BAD = ['NIGGER', 'NIGGA', 'NIGGUH', 'NIGER', 'NIGR', 'NIGA', 'NIKKA', 'NIBBA', 'NIGLET', 'NEGRO', 'NEGER', 'KNEEGROW', 'NIGNOG', 'NIGG', 'NIGGZ', 'NIGGAZ', 'NIGGAH', 'NIGGAS', 'NEGGA', 'NEGA', 'NEGG', 'NIBB', 'NIKK', 'NIGGO', 'NIGGS', 'NIGGERZ', 'NIGGGER', 'NEGGER', 'NEGGAZ', 'NEGGAS', 'NEGGAR', 'NEGGAH', 'NIGLET',
    'FAGGOT', 'FAGOT', 'FUCK', 'FUC', 'FUK', 'FUKK', 'FAKK', 'PHUCK', 'PHUK', 'FCUK', 'FVCK', 'FACK', 'MOTHERFUCKER', 'SHIT', 'CUNT', 'KUNT', 'BITCH', 'BICH', 'WHORE', 'HOE', 'SLUT', 'PUSSY', 'COCK', 'DICK', 'PRICK', 'TWAT', 'WANK', 'WANKER', 'BOLLOCKS',
    'PENIS', 'VAGINA', 'PORN', 'RAPE', 'RAPIST', 'RETARD', 'TARD', 'TRANNY', 'CHINK', 'KIKE', 'WETBACK', 'GOOK', 'BEANER', 'NAZI', 'HITLER',
    'KYS', 'KILLYOURSELF', 'SEX', 'CUM', 'JIZZ', 'DILDO', 'BLONJOB', 'BLOWJOB', 'HANDJOB', 'BOOB', 'TITS', 'TITTY', 'ANAL', 'ANUS', 'ASSHOLE', 'DYKE',
    'PEDO', 'PEDOPHILE', 'MOLEST', 'NONCE', 'HORNY', 'NUDE', 'NAKED', 'SPERM', 'ORGASM', 'BASTARD', 'DOUCHE', 'SEMEN', 'ERECT', 'GOON', 'GOONER', 'GOONING', 'MOMMY', 'DADDY'];
  const EXACT = ['SPIC', 'ASS', 'HOMO', 'GAY', 'NIG', 'NIGS', 'FAG', 'FAGS', 'COON', 'COONS'];
  const LEET = { '0': 'O', '1': 'I', '2': 'Z', '3': 'E', '4': 'A', '5': 'S', '6': 'G', '7': 'T', '8': 'B', '9': 'G', '@': 'A', '$': 'S', '!': 'I', '|': 'I', '+': 'T', '(': 'C', '<': 'C', '{': 'C', '[': 'C', '#': 'H', '&': 'E' };
  const LOOK = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'У': 'Y', 'Х': 'X', 'І': 'I', 'Ј': 'J', 'Ѕ': 'S', 'Ԛ': 'Q', 'Ԝ': 'W' };
  const squash = s => s.replace(/(.)\1+/g, '$1');
  const VARIANTS = [s => s, s => s.replace(/PH/g, 'F'), s => s.replace(/Q/g, 'G'), s => s.replace(/V/g, 'U'), s => s.replace(/CK/g, 'K'), s => s.replace(/C/g, 'K'), s => s.replace(/Y/g, 'I'), s => s.replace(/X/g, 'KS')];
  const prep = (list, v) => [...new Set(list.map(w => squash(v(w))))];
  const BADV = VARIANTS.map(v => prep(BAD, v)), EXV = VARIANTS.map(v => prep(EXACT, v)), OKV = VARIANTS.map(v => prep(['SPONGEBOB', 'GRAPE', 'DRAPE', 'SCRAPE', 'TRAPEZE', 'PEACOCK', 'COCKATOO', 'COCKPIT', 'HANCOCK', 'ANALYST', 'ANALOG', 'CANAL', 'BANAL', 'MUSTARD', 'CUSTARD', 'LEOTARD', 'STARDUST', 'ESSEX', 'SUSSEX', 'CUCUMBER', 'DOCUMENT', 'CIRCUM', 'SCUM', 'JANUS', 'MANUS', 'URANUS', 'SWANK', 'RACCOON', 'TYCOON', 'COCOON', 'SKY', 'SHOE', 'PHOENIX', 'SNIGGER', 'ARSENAL', 'DICKENS', 'COOKIE', 'COCOA', 'COCONUT', 'KOKO', 'SCUNTHORPE', 'COCKROACH', 'COCKTAIL', 'HICKOK', 'KOKOMO', 'SECOND', 'SECONDS', 'CONTROL', 'CONSOLE', 'CONTEST', 'CONCERT', 'CONTACT', 'CONTINUE', 'CONTENT', 'CONDO', 'RECON', 'BEACON', 'CONE', 'BOBBY', 'SASS', 'CLASS', 'GRASS', 'PASS', 'BRASS', 'MASS', 'GLASS', 'BASS', 'CHASSIS', 'BUTTERCUP', 'HAIRCUT', 'SCRAM', 'CRUMBS'], v).sort((a, b) => b.length - a.length));
  const letters = raw => {
    let s = String(raw || '').normalize('NFKD').toUpperCase();
    s = [...s].map(c => LOOK[c] || c).join('');
    return ['I', 'L'].map(one => [...s].map(c => c === '1' ? one : (LEET[c] || c)).join('').replace(/[^A-Z]/g, ''));
  };
  function hitWord(raw) {
    const words = String(raw || '').toUpperCase().split(/[^A-Z0-9@$!|+]+/).filter(Boolean);
    if (words.some(w => hitLetters(w, true)) || hitLetters(raw, true)) return true;
    const joined = words.join('');
    return words.length > 1 && hitLetters(joined, true);
  }
  function hitLetters(raw, whole) {
    for (const base of letters(raw)) for (let i = 0; i < VARIANTS.length; i++) {
      let t = squash(VARIANTS[i](base));
      if (whole && EXV[i].includes(t)) return true;
      for (const ok of OKV[i]) t = t.split(ok).join('-');
      if (BADV[i].some(b => t.includes(b))) return true;
    }
    return false;
  }
  function clean(value) {   // each bad word starred out; when the gaps were hiding it (g e g g a), the whole message goes
    const text = String(value ?? '');
    const words = text.split(/(\s+)/);
    const wordHit = words.some(w => !/\s/.test(w) && hitWord(w));
    const joinedHit = words.filter(w => !/\s/.test(w)).join('').length > 1 && !wordHit && hitWord(words.filter(w => !/\s/.test(w)).join(''));
    return words.map(w => (/\s/.test(w) || (!hitWord(w) && !(joinedHit && /[a-z0-9]/i.test(w)))) ? w : '*'.repeat(Math.min(w.length, 8))).join('');
  }
  return { clean, bad: hitWord, d: { hitLetters, letters, BADV, EXV, OKV, VARIANTS, squash, EXACT } };
})();
const clampText = (value, max, room) => FILTER.clean(String(value ?? '')).trim().slice(0, max);
const colorValue = value => /^#[0-9a-f]{6}$/i.test(String(value ?? '')) ? String(value).toLowerCase() : '#aaf0ff';
function playerName(conn, raw, room) {
  const proposed = (clampText(raw || conn?.username || 'Gilla', 24, room) || 'Gilla').toUpperCase();
  const official = String(conn?.username || '').trim().toUpperCase();
  if (official && !/^(anonymous|guest)$/i.test(official) && /^APE/.test(proposed)) return official.slice(0, 24) || proposed;   // an APE-something default: use the real websim name
  return proposed;
}
function roomCode(value) {
  const clean = String(value ?? '').trim().toUpperCase().replace(/[^A-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
  return clean || 'PUBLIC';
}
const PUBLIC_ROOMS = ['PUBLIC', 'NO-MODS', 'BTF', 'CLASS', 'MIC', 'INFINIUM', 'PUBLICA', 'PUBLICB', 'PUBLICC', 'PUBLICD', 'PUBLICE', 'KARAOKE'];   // open lobbies are always listed, even when empty
const topicFor = code => 'gilla:' + code.toLowerCase();
const PROJECT_ID = 'be4k5s3s3qxkerj7mi72';
const DONATORS = new Map();   // websim name -> credits tipped
let donatorsLoaded = false, donatorsSyncedAt = 0;
function rememberDonator(username, userId, credits) {
  const u = String(username || '').toLowerCase(), c = Number(credits || 0);
  if (!u || c <= 0) return false;
  const before = DONATORS.get(u) || 0;
  DONATORS.set(u, Math.max(before, c));
  return !before;
}
async function syncDonators(env) {
  if (donatorsLoaded && Date.now() - donatorsSyncedAt < 300000) return 'caught-up';   // caught up: every 5 minutes after that
  donatorsSyncedAt = Date.now();
  try {
    let after = '';
    for (let page = 0; page < 3; page++) {
      const res = await fetch('https://api.websim.com/api/v1/projects/' + PROJECT_ID + '/comments?only_tips=true&first=100' + (after ? '&after=' + encodeURIComponent(after) : ''), { headers: { 'User-Agent': 'gilla-multiplayer-server' } });
      if (!res.ok) return 'api ' + res.status;
      const body = await res.json(), rows = body?.comments?.data || [];
      let tips = 0;
      for (const row of rows) {
        const c = row?.comment;
        if (c?.card_data?.type !== 'tip_comment') continue;
        tips++;
        rememberDonator(c?.author?.username, c?.author?.id, c?.card_data?.credits_spent);
      }
      if (!body?.comments?.meta?.has_next_page) break;
      after = body?.comments?.meta?.end_cursor || '';
      if (!after) break;
    }
    donatorsLoaded = true;
    if (env?.DB) {   // the tips we just learned about, kept for the next room
      try {
        const rows = [...DONATORS.entries()].slice(0, 60).map(([u, credits]) => env.DB.prepare('INSERT INTO donators (username, user_id, credits) VALUES (?, ?, ?) ON CONFLICT(username) DO UPDATE SET credits = MAX(credits, excluded.credits)').bind(u, '', credits));
        if (rows.length) await env.DB.batch(rows);
      } catch { }
    }
    return 'synced ' + DONATORS.size;
  } catch (e) { return 'threw ' + (e?.message || e); }
}
const TAG_HIDDEN = new Set();   // staff who turned their tag off (survives rejoining, until the server restarts)
const pollVotes = new Map();   // room code -> (friend/account key -> 1 yes | 0 no)
function isStaff(conn) {   // the powers (the tag hiding never takes these away)
  const username = String(conn?.username || '').toLowerCase();
  return username === 'sasukevr' || username === '_1_';
}
function playerTitle(conn) {
  const username = String(conn?.username || '').toLowerCase();
  if (TAG_HIDDEN.has(username)) return '';
  if (!username || /^(anonymous|guest)$/.test(username)) return 'GUEST';   // not signed in to websim: a yellow GUEST tag
  if (username === '_1_') return 'OWNER';   // the owner's own tag (gold)
  if (username === 'sasukevr') return 'ADMIN';
  if (conn?.isOwner) return 'OWNER';
  if (username === 'danyaadofai' || username === 'peashotter') return 'DONATOR';   // a purple tag, and nothing else
  if (['dankyyt', 'berfaisca2', 'goldbun'].includes(username)) return 'OWNERS FRIEND';
  if (DONATORS.has(username)) return 'DONATOR';   // they tipped the game: the purple tag is theirs (only when nothing outranks it)
  return '';
}
function publicPlayer(p) {
  return { id: p.id, name: p.name, color: p.color, lv: p.lv, cos: p.cos, muted: p.muted, morph: p.morph, inv: p.inv, giant: p.giant, mon: p.mon, title: playerTitle(p.conn), acc: accIdOf(fkey(p.conn)), shy: !!p.shy, pet: p.pet || null };
}
function petColor() {   // a random vibrant one, every pet its own
  const h = Math.random(), s = 0.8 + Math.random() * 0.2, v = 0.65 + Math.random() * 0.2;
  const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const rgb = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
  return '#' + rgb.map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
function petSpecial(name) {   // a special name picks its own colour, server sided
  if (!name) return '';
  const n = String(name).toUpperCase();
  return n.includes('SHY') ? 'rainbow' : n === 'PLACEHOLDER' ? '#ffffff' : n === 'NULL' ? '#000000' : n === '666' ? '#ff0000' : n === 'GUPPY' ? '#00ffff' : '';
}
function petName(value, room) {
  return clampText(value, 12, room).toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
}

// ---- Friends (the leaderboard's ADD / ACCEPT / JOIN / BLOCK): who's who by websim name. In memory while the
//      project's server lives: requests left for someone are waiting when they come back.
const friendState = new Map();
const friendIds = new Map();   // account id -> key
function fkey(conn) {
  const u = String(conn?.username || '').trim().toLowerCase();
  return u && !/^(anonymous|guest)$/.test(u) ? 'u:' + u : 'c:' + conn.id;
}
function accIdOf(key) {
  let h = 7; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return (h % 2136480000) + 1;
}
function fstate(key) {
  const id = accIdOf(key);
  if (!friendIds.has(id)) friendIds.set(id, key);
  let st = friendState.get(key);
  if (!st) { st = { friends: new Set(), in: new Set(), out: new Set(), blocked: new Set(), news: [], name: '', off: false }; friendState.set(key, st); }
  return st;
}
function playerByKey(key) {
  for (const p of players.values()) if (fkey(p.conn) === key) return p;
  return null;
}
function pushFriends(key) {
  const st = fstate(key);
  const entry = k => { const p = playerByKey(k), s = fstate(k), id = accIdOf(k);
    return { id, acc: id, name: String(s.name || (p && p.name) || k.replace(/^[a-z]+:/i, '')).toUpperCase().slice(0, 24), lv: p ? p.lv : 1, color: p ? p.color : '#aaf0ff', online: !!p, room: p ? p.room : '' }; };
  const payload = { t: 'friends', friends: [...st.friends].map(entry), in: [...st.in].map(entry), out: [...st.out].map(entry), blocked: [...st.blocked].map(entry), news: st.news.slice(-20), offline: !!st.off };
  for (const p of players.values()) if (fkey(p.conn) === key) p.conn.send(payload);
}
function friendSaid(conn, text, bad) { conn.send({ t: 'friendSaid', text, bad: !!bad }); }
function friendNews(key, text) { const st = fstate(key); st.news.push({ text, at: Date.now() }); if (st.news.length > 20) st.news.splice(0, st.news.length - 20); pushFriends(key); }
function handleFriend(conn, p, input) {
  const S = fkey(conn), a = String(input.a || '');
  if (a === 'offline') { fstate(S).off = !!input.on; pushFriends(S); return; }
  let T = null;
  if (input.acc !== undefined && friendIds.has(Number(input.acc))) T = friendIds.get(Number(input.acc));
  else if (input.pid !== undefined) { const t = playersById.get(Number(input.pid)); if (t) T = fkey(t.conn); }
  if (!T || T === S) return;
  const me = fstate(S), them = fstate(T), tp = playerByKey(T);
  switch (a) {
    case 'add':
      if (me.blocked.has(T) || them.blocked.has(S)) { friendSaid(conn, 'YOU CANNOT ADD THEM', true); return; }
      if (me.friends.has(T)) { friendSaid(conn, 'ALREADY FRIENDS'); return; }
      if (me.out.has(T)) { friendSaid(conn, 'ALREADY SENT'); return; }
      me.out.add(T); them.in.add(S);
      friendNews(T, p.name + ' WANTS TO BE FRIENDS');
      friendSaid(conn, 'SENT TO ' + (tp ? tp.name : 'THEM'));
      break;
    case 'accept':
      if (!me.in.has(T)) { friendSaid(conn, 'NO REQUEST FROM THEM', true); return; }
      me.in.delete(T); them.out.delete(S);
      me.friends.add(T); them.friends.add(S);
      friendNews(T, p.name + ' ACCEPTED: FRIENDS NOW');
      friendSaid(conn, (tp ? tp.name : 'THEY') + ' IS YOUR FRIEND NOW');
      break;
    case 'decline': me.in.delete(T); them.out.delete(S); friendSaid(conn, 'DECLINED'); break;
    case 'cancel': me.out.delete(T); them.in.delete(S); friendSaid(conn, 'CANCELLED'); break;
    case 'unadd': me.friends.delete(T); them.friends.delete(S); friendSaid(conn, 'REMOVED'); break;
    case 'block':
      me.friends.delete(T); them.friends.delete(S); me.out.delete(T); them.out.delete(S); me.in.delete(T); them.in.delete(S);
      me.blocked.add(T); friendSaid(conn, 'BLOCKED'); break;
    case 'unblock': me.blocked.delete(T); friendSaid(conn, 'UNBLOCKED'); break;
    case 'join': {
      const fp = playerByKey(T);
      if (fp && fp.room) { conn.send({ t: 'friendJoin', room: fp.room }); friendSaid(conn, 'JOINING ' + fp.name); }
      else friendSaid(conn, 'THEY ARE NOT ONLINE', true);
      return;
    }
    default: return;
  }
  pushFriends(S); pushFriends(T);
}
function roomPlayers(code, exceptConnId) {
  return [...players.values()].filter(p => p.room === code && p.connId !== exceptConnId);
}
const modeRooms = new Map();
function getModeRoom(code) {
  if (!modeRooms.has(code)) modeRooms.set(code, {
    monster: { phase: 0, map: -1, round: 0, votesBy: {}, members: {}, enough: false, monster: 0, players: {}, winner: 0, turns: [], voteEndsAt: 0, phaseEndsAt: 0, huntEndsAt: 0, overEndsAt: 0, voteLastBroadcast: 0 },
    splash: { phase: 0, map: -1, round: 0, starts: 0, votesBy: {}, members: {}, states: {}, spots: [], layouts: 0, sink: {}, voteEndsAt: 0, phaseEndsAt: 0, huntEndsAt: 0, overEndsAt: 0, voteLastBroadcast: 0 },
  });
  return modeRooms.get(code);
}
function modeParticipants(code, kind) {
  const state = getModeRoom(code)[kind], here = roomPlayers(code), active = new Set(here.map(p => p.id));
  for (const id of Object.keys(state.members)) if (!active.has(+id)) delete state.members[id];
  for (const id of Object.keys(state.votesBy)) if (!active.has(+id)) delete state.votesBy[id];
  return here.filter(p => state.members[p.id]).map(p => p.id);
}
function modeMessage(code, kind) {
  const roomPlayersHere = roomPlayers(code), participants = modeParticipants(code, kind), active = new Set(roomPlayersHere.map(p => p.id)), state = getModeRoom(code)[kind], now = Date.now();
  for (const id of Object.keys(state.votesBy)) if (!active.has(+id)) delete state.votesBy[id];
  const votes = [0, 0, 0];
  for (const selected of Object.values(state.votesBy)) if (Number.isInteger(selected) && selected >= 0 && selected < votes.length) votes[selected]++;
  return { t: 'mode', m: kind, ...state, mons: state.mons && state.mons.length ? state.mons : undefined, sink: kind === 'splash' ? Object.fromEntries(Object.entries(state.sink || {}).map(([i, at]) => [i, Math.max(0, now - at)])) : undefined, votes, votesBy: { ...state.votesBy }, enough: kind === 'monster' ? participants.length >= 2 : participants.length >= 1, who: roomPlayersHere.map(p => p.id),
    voteLeft: state.phase === 0 && state.voteEndsAt ? Math.max(1, state.voteEndsAt - now) : 0,
    huntLeft: state.huntEndsAt ? Math.max(1, state.huntEndsAt - now) : 0,
    overLeft: state.overEndsAt ? Math.max(1, state.overEndsAt - now) : 0,
    phaseLeft: state.phaseEndsAt ? Math.max(1, state.phaseEndsAt - now) : 0 };
}
function bestMap(state) {
  const votes = [0, 0, 0];
  for (const selected of Object.values(state.votesBy)) if (Number.isInteger(selected) && selected >= 0 && selected < 3) votes[selected]++;
  const high = Math.max(...votes), tied = votes.map((v, i) => v === high ? i : -1).filter(i => i >= 0);
  return tied[Math.floor(Math.random() * tied.length)] ?? 0;
}
function resetMode(state, keepRound = false) {
  Object.assign(state, { phase: 0, map: -1, round: keepRound ? state.round : 0, winner: 0, monster: 0, players: {}, states: {}, members: {}, votesBy: {}, mons: [], forceRole: null, voteEndsAt: 0, phaseEndsAt: 0, huntEndsAt: 0, overEndsAt: 0, voteLastBroadcast: 0 });
}
function startMode(code, kind, now) {
  const state = getModeRoom(code)[kind], roster = modeParticipants(code, kind).sort((a, b) => a - b);
  if (kind === 'monster' && roster.length < 2) { state.voteEndsAt = 0; state.voteLastBroadcast = 0; return false; }
  state.map = bestMap(state); state.votesBy = {}; state.winner = 0;
  if (kind === 'splash') { state.layouts = (state.layouts || 0) + 1; state.spots = []; state.sink = {}; }
  if (kind === 'monster') {
    let monster = roster[Math.floor(Math.random() * roster.length)];
    if (state.forceRole && roster.includes(state.forceRole.id)) {   // the admin forced the next round's pick
      if (state.forceRole.role === 'monster') monster = state.forceRole.id;
      else { const others = roster.filter(id => id !== state.forceRole.id); if (others.length) monster = others[Math.floor(Math.random() * others.length)]; }
      state.forceRole = null;
    }
    state.phase = 1; state.round = (state.round || 0) + 1; state.monster = monster;
    state.mons = [monster];
    state.players = Object.fromEntries(roster.map(id => [id, id === state.monster ? 3 : 1]));
    state.huntEndsAt = state.infTimer ? 0 : now + (code === 'BTF' ? 240000 : 120000); state.overEndsAt = 0; state.phaseEndsAt = 0; state.voteEndsAt = 0;   // (BTF is INFECTION: twice the clock, there are more monsters to become; the admin's Infinite Timer takes the clock away)
  } else {
    state.phase = 1; state.round = 1; state.starts = (state.starts || 0) + 1;
    state.states = Object.fromEntries(roster.map(id => [id, 1]));
    state.phaseEndsAt = now + 5000; state.huntEndsAt = state.overEndsAt = state.voteEndsAt = 0;
  }
  return true;
}
function advanceSplashRound(state, now) {
  const survivors = Object.keys(state.states).filter(id => state.states[id] === 2);
  if (survivors.length && state.round < 7) {
    state.round++; state.starts = (state.starts || 0) + 1; state.sink = {};
    state.states = Object.fromEntries(Object.keys(state.states).map(id => [id, 1]));   // everyone comes back next level, splashed or not
    state.phase = 1; state.phaseEndsAt = now + 5000;
  } else { state.phase = 4; state.phaseEndsAt = now + 10000; }
}
function finishMonster(code, winner, now) {
  const state = getModeRoom(code).monster;
  if (state.phase !== 1) return;
  state.phase = 2; state.winner = winner; state.huntEndsAt = 0; state.overEndsAt = now + 10000;
}
function publishModes(code, realtimeRoom) {
  const count = roomPlayers(code).length;
  if (!count) { modeRooms.delete(code); return; }
  const now = Date.now(), modes = getModeRoom(code);
  for (const kind of ['monster', 'splash']) {
    const state = modes[kind];
    const eligible = modeParticipants(code, kind).length, enough = kind === 'monster' ? eligible >= 2 : eligible >= 1;
    if (state.phase === 0 && enough && !state.voteEndsAt) { state.voteEndsAt = now + 20000; state.voteLastBroadcast = 0; }
    else if (state.phase === 0 && !enough) { state.voteEndsAt = 0; state.voteLastBroadcast = 0; }
    realtimeRoom.publish(topicFor(code), modeMessage(code, kind));
  }
}
function tickModes(code, realtimeRoom, now) {
  const modes = getModeRoom(code), count = roomPlayers(code).length;
  if (!count) { modeRooms.delete(code); return; }
  for (const kind of ['monster', 'splash']) {
    const s = modes[kind]; let changed = false;
    if (s.phase === 0) {
      const eligible = modeParticipants(code, kind).length, enough = kind === 'monster' ? eligible >= 2 : eligible >= 1;
      if (!enough && s.voteEndsAt) { s.voteEndsAt = 0; s.voteLastBroadcast = 0; changed = true; }
      else if (enough && !s.voteEndsAt) { s.voteEndsAt = now + 20000; s.voteLastBroadcast = 0; changed = true; }
      if (enough && s.voteEndsAt && now >= s.voteEndsAt) { startMode(code, kind, now); changed = true; }
    } else if (kind === 'monster' && s.phase === 1 && s.huntEndsAt && now >= s.huntEndsAt) { finishMonster(code, 2, now); changed = true; }
    else if (kind === 'monster' && s.phase === 2 && s.overEndsAt && now >= s.overEndsAt) { resetMode(s, true); changed = true; }
    else if (kind === 'splash' && s.phase === 1 && s.phaseEndsAt && now >= s.phaseEndsAt) {
      s.phase = 2; s.phaseEndsAt = now + Math.max(40, 90 - 10 * Math.max(s.round - 1, 0)) * 1000; changed = true;
    } else if (kind === 'splash' && s.phase === 2 && s.phaseEndsAt && now >= s.phaseEndsAt) {
      for (const id of Object.keys(s.states)) if (s.states[id] === 1) s.states[id] = 3;
      s.phase = 3; s.phaseEndsAt = now + 5000; changed = true;
    } else if (kind === 'splash' && s.phase === 3 && s.phaseEndsAt && now >= s.phaseEndsAt) {
      advanceSplashRound(s, now);
      changed = true;
    } else if (kind === 'splash' && s.phase === 4 && s.phaseEndsAt && now >= s.phaseEndsAt) { resetMode(s); changed = true; }
    if (changed || (s.phase === 0 && s.voteEndsAt && now - s.voteLastBroadcast >= 1000)) {
      s.voteLastBroadcast = now;
      realtimeRoom.publish(topicFor(code), modeMessage(code, kind));
    }
  }
}
function presence(room) {
  const counts = new Map();
  for (const p of players.values()) if (PUBLIC_ROOMS.includes(p.room)) counts.set(p.room, (counts.get(p.room) || 0) + 1);   // (all the public lobbies, the five new open ones included; INFINIUM holds 30)
  for (const r of PUBLIC_ROOMS) if (!counts.has(r)) counts.set(r, 0);   // open lobbies: always visible, even with nobody in
  const rooms = [...counts].map(([name, count]) => [name, count]).sort((a, b) => b[1] - a[1]);
  return { t: 'pong', online: players.size, rooms, max: 10, infiniumMax: 30 };
}
function validState(s) {
  if (!s || typeof s !== 'object') return false;
  for (const key of ['h', 'l', 'r']) {
    const v = s[key];
    if (!Array.isArray(v) || v.length !== 7 || !v.every(n => Number.isFinite(n) && Math.abs(n) <= 10000)) return false;
  }
  return true;
}
function sendWelcome(conn, p) {
  fstate(fkey(conn)).name = p.name; pushFriends(fkey(conn));   // your friends see you online
  const peers = roomPlayers(p.room, conn.id).map(peer => ({ ...publicPlayer(peer), s: peer.lastState || null, dead: !!peer.lastDeath, lastDeath: peer.lastDeath || null }));
  conn.send({ t: 'welcome', id: p.id, room: p.room, name: p.name, isPublic: PUBLIC_ROOMS.includes(p.room), title: playerTitle(conn), staff: isStaff(conn) ? 'ADMIN' : '', tagOff: TAG_HIDDEN.has(String(conn?.username || '').toLowerCase()), peers });
  if (p.pet) conn.send({ t: 'pet', id: p.id, pet: p.pet });   // your pet comes back with you
  conn.send(presence());
}
function joinPlayer(conn, input, room) {
  if (isBannedPlayer(conn, input.name)) {
    conn.send({ t: 'error', msg: 'BANNED' });
    conn.close(4003, 'Banned');
    return;
  }
  // a fresh join from an account that is already in (a dropped socket that never said goodbye): the old one is the
  // frozen clone everyone sees at the last spot it stood. Evict it, and tell the room it left.
  const dupKey = fkey(conn);
  for (const [cid, q] of [...players]) {
    if (cid === conn.id || fkey(q.conn) !== dupKey) continue;
    room.publish(q.topic, { t: 'leave', id: q.id }, { except: [conn.id] });
    try { q.conn.close(4000, 'Rejoined'); } catch { }
    players.delete(cid); playersById.delete(q.id);
    const dm = getModeRoom(q.room);
    for (const kind of ['monster', 'splash']) { delete dm[kind].members[q.id]; delete dm[kind].votesBy[q.id]; delete dm[kind].states[q.id]; }
    publishModes(q.room, room);
  }
  const old = players.get(conn.id);
  const code = roomCode(input.room ?? old?.room);
  if (code === 'MIC' && !input.mic) {   // the MIC-ONLY public lobby: no mic on, no way in
    conn.send({ t: 'error', msg: 'MIC ONLY - TURN YOUR MIC ON TO JOIN' });
    return;
  }
  if ((!old || old.room !== code) && roomPlayers(code, conn.id).length >= (code === 'INFINIUM' ? 30 : 10)) {   // INFINIUM: the big one, thirty players
    conn.send({ t: 'error', msg: 'ROOM FULL' });
    conn.close(4001, 'Room full');
    return;
  }
  const oldTopic = old?.topic, oldRoom = old?.room;
  const topic = topicFor(code);
  if (old && old.room !== code) {
    room.publish(old.topic, { t: 'leave', id: old.id }, { except: [conn.id] });
    conn.unsubscribe(old.topic);
  }
  const isNew = !old;
  const p = old || { id: nextPlayerId++, connId: conn.id, conn, joinedAt: Date.now(), room: code, topic, stateAt: 0, msgAt: 0, msgCount: 0 };
  if (isNew && nextPlayerId > 2147480000) nextPlayerId = 1;
  p.conn = conn;
  p.seen = Date.now();
  if (oldRoom && oldRoom !== code) { p.lastState = null; p.lastDeath = null; }
  p.room = code;
  p.topic = topic;
  p.name = playerName(conn, input.name || conn.username || 'Gilla', room);
  p.color = colorValue(input.color);
  p.lv = Math.max(1, Math.min(9999, Math.floor(Number(input.lv) || 1)));
  p.cos = Array.isArray(input.cos) ? input.cos.slice(0, 9).map(n => Number.isFinite(Number(n)) ? Math.max(0, Math.min(999999, Math.floor(Number(n)))) : 0) : [];
  p.muted = !!p.muted;
  p.morph = '';
  p.inv = false;
  p.giant = false;
  p.mon = 'Grinner';
  players.set(conn.id, p);
  playersById.set(p.id, p);
  if (!old || oldTopic !== topic) conn.subscribe(topic);
  sendWelcome(conn, p);
  if (isNew || oldTopic !== topic) room.publish(topic, { t: 'join', ...publicPlayer(p) }, { except: [conn.id] });
  else room.publish(topic, { t: 'profile', id: p.id, name: p.name, color: p.color, lv: p.lv, cos: p.cos, mon: p.mon, title: playerTitle(p.conn), shy: !!p.shy }, { except: [conn.id] });
  if (oldRoom && oldRoom !== code) publishModes(oldRoom, room);
  publishModes(code, room);
}
function leavePlayer(conn, room) {
  const p = players.get(conn.id);
  if (!p) return;
  const leftKey = fkey(conn);
  { const votes = pollVotes.get(p.room); if (votes) { votes.delete(leftKey); if (!votes.size) pollVotes.delete(p.room); } }
  room.publish(p.topic, { t: 'leave', id: p.id }, { except: [conn.id] });
  players.delete(conn.id);
  playersById.delete(p.id);
  pushFriends(leftKey);   // your friends see you go offline
  const modes = getModeRoom(p.room), now = Date.now();
  for (const kind of ['monster', 'splash']) { delete modes[kind].members[p.id]; delete modes[kind].votesBy[p.id]; }
  const monster = modes.monster, role = monster.players[p.id];
  if (monster.phase === 1 && role !== undefined) {
    delete monster.players[p.id];
    if (role === 3) finishMonster(p.room, 1, now);
    else if (role === 1 && !Object.values(monster.players).some(v => v === 1)) finishMonster(p.room, 1, now);
  }
  const splash = modes.splash; delete splash.states[p.id];
  if (splash.phase === 2) { const outcomes = Object.values(splash.states); if (outcomes.length && outcomes.every(v => v === 2 || v === 3 || v === 4)) advanceSplashRound(splash, now); }
  publishModes(p.room, room);
}

export const schema = `
  CREATE TABLE IF NOT EXISTS donators (
    username TEXT PRIMARY KEY,
    user_id TEXT,
    credits INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS bans (
    username TEXT PRIMARY KEY
  );
`;

export const room = {
  tickMs: 1000,
  async onTick(realtimeRoom, env) {
    if (env?.DB) {
      if (!donatorsLoaded) {   // the tips we already know about, from the last time the room lived
        try {
          const { results } = await env.DB.prepare('SELECT username, credits FROM donators').all();
          for (const row of results || []) rememberDonator(row.username, '', row.credits);
        } catch { }
        donatorsLoaded = true;
      }
      if (!bansLoaded) {   // the bans are datastored: they survive the room going to sleep, and they can be taken back
        try {
          const { results } = await env.DB.prepare('SELECT username FROM bans').all();
          for (const row of results || []) BANNED_PLAYERS.add(String(row.username || '').toLowerCase());
        } catch { }
        bansLoaded = true;
      }
      try {   // flush the queue: the leaderboard's BAN key, and any /unban that took one back
        if (banQueue.add.length) await env.DB.batch(banQueue.add.map(u => env.DB.prepare('INSERT INTO bans (username) VALUES (?) ON CONFLICT(username) DO NOTHING').bind(u)));
        if (banQueue.del.length) await env.DB.batch(banQueue.del.map(u => env.DB.prepare('DELETE FROM bans WHERE username = ?').bind(u)));
        banQueue.add = []; banQueue.del = [];
      } catch { }
    }
    if (env) syncDonators(env).catch(() => { });   // not awaited: the comment fetches must never hold a tick (they once held one 1.7 s)
    const now = Date.now(), counts = new Map();
    for (const p of players.values()) {
      if (isBannedPlayer(p.conn, p.name)) { p.conn.close(4003, 'Banned'); continue; }
      if (now - (p.seen || p.joinedAt) > 45000) {   // 45 s without a word: a dead socket. Closing it runs leavePlayer, and its frozen clone goes with it
        try { p.conn.close(4000, 'Timed out'); } catch { }
        leavePlayer(p.conn, realtimeRoom);
        continue;
      }
      counts.set(p.room, (counts.get(p.room) || 0) + 1);
    }
    for (const [code] of modeRooms) if (counts.get(code)) tickModes(code, realtimeRoom, now);
  },
  async onComment(comment, realtimeRoom, env) {   // a tip lands in the comments: the purple tag, live
    const card = comment?.card_data;
    if (!card || card.type !== 'tip_comment') return;
    const u = String(comment?.author?.username || '').toLowerCase(), id = String(comment?.author?.id || '');
    rememberDonator(u, id, card.credits_spent);
    if (env?.DB) {
      try {
        await env.DB.prepare('INSERT INTO donators (username, user_id, credits) VALUES (?, ?, ?) ON CONFLICT(username) DO UPDATE SET credits = MAX(credits, excluded.credits)')
          .bind(u, id, Number(card.credits_spent || 0)).run();
      } catch { }
    }
    for (const p of players.values()) {   // if they're in a room right now, their tag changes on the spot
      if (String(p.conn?.username || '').toLowerCase() !== u) continue;
      realtimeRoom.publish(p.topic, { t: 'profile', id: p.id, name: p.name, color: p.color, lv: p.lv, cos: p.cos, mon: p.mon, title: playerTitle(p.conn), shy: !!p.shy });
    }
  },
  onWarning() {
    const roomCounts = Object.create(null);
    for (const p of players.values()) roomCounts[p.room] = (roomCounts[p.room] || 0) + 1;
    return { connectedSockets: connections.size, activePlayers: players.size, roomCounts };
  },
  async onConnect(conn) {
    connections.set(conn.id, conn);
  },
  async onMessage(conn, message, realtimeRoom) {
    // Keep oversized client payloads out of the realtime isolate before parsing; normal game/RTC packets are far smaller.
    if (typeof message === 'string' && message.length > 50000) return;
    let input;
    try { input = typeof message === 'string' ? JSON.parse(message) : message; } catch { return; }
    if (!input || typeof input !== 'object' || typeof input.t !== 'string') return;
    if (input.t === 'hello') {
      joinPlayer(conn, input, realtimeRoom);
      return;
    }
    const p = players.get(conn.id);
    if (!p) return;
    p.seen = Date.now();
    if (input.t === 'room') {
      joinPlayer(conn, { ...input, ...publicPlayer(p), room: input.room }, realtimeRoom);
      return;
    }
    if (input.t === 'ping') {
      conn.send(presence());
      return;
    }
    if (input.t === 'touch') {
      const target = playersById.get(Number(input.target)), hand = Number(input.hand), kind = input.kind;
      if (!target || target.room !== p.room || target.id === p.id || !p.lastState || !target.lastState || (hand !== 0 && hand !== 1) || !['push', 'highfive', 'touch'].includes(kind)) return;
      const touchNow = Date.now(); if (touchNow - (p.touchAt || 0) < 420) return;
      const fromHand = p.lastState[hand === 0 ? 'l' : 'r'], toHead = target.lastState.h;
      const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (kind === 'highfive') {
        const nearHands = Math.min(distance(fromHand, target.lastState.l), distance(fromHand, target.lastState.r));
        if (nearHands > 1.05) return;
      } else if (distance(fromHand, toHead) > 1.5) return;
      p.touchAt = touchNow;
      let impulse = null;
      if (kind === 'push') {
        let dx = toHead[0] - fromHand[0], dz = toHead[2] - fromHand[2], len = Math.hypot(dx, dz);
        if (len < 0.001) { dx = toHead[0] - p.lastState.h[0]; dz = toHead[2] - p.lastState.h[2]; len = Math.hypot(dx, dz); }
        if (len < 0.001) { dx = 1; dz = 0; len = 1; }
        impulse = [dx / len * 1.8, 0.9, dz / len * 1.8];
      }
      target.conn.send({ t: 'touch', from: p.id, kind, hand, impulse });
      return;
    }
    if (input.t === 'pet') {   // /pet: a little ape that follows you round, everyone sees it
      const name = input.name ? petName(input.name, realtimeRoom) : '';
      if (input.name && (!name || name.length < 2)) { conn.send({ t: 'error', msg: 'PET NAME NOT ALLOWED' }); return; }
      const color = petSpecial(name) || (/^#[0-9a-f]{6}$/i.test(String(input.color || '')) ? String(input.color).toLowerCase() : petColor());
      p.pet = name ? { name, color } : null;   // the colour rides along, so a saved pet keeps its own
      realtimeRoom.publish(p.topic, { t: 'pet', id: p.id, pet: p.pet });
      return;
    }
    if (input.t === 'touchKill') {   // the admin's toggle: anyone whose head touches theirs is disconnected
      if (!isStaff(conn)) return;
      p.touchKill = !!input.on;
      return;
    }
    if (input.t === 'forceRole') {
      if (!isStaff(conn)) return;
      const state = getModeRoom(p.room).monster, role = String(input.role || '');
      if (role === 'monster' || role === 'survivor') { state.forceRole = { id: p.id, role }; return; }   // the next round's pick
      if (state.phase !== 1) return;
      if (role === 'monsterNow') {   // mid-round: the admin becomes the monster, the old one goes back to running
        state.monster = p.id;
        state.players = Object.fromEntries(Object.entries(state.players).map(([id, v]) => [id, +id === p.id ? 3 : v === 3 ? 1 : v]));
        publishModes(p.room, realtimeRoom);
      } else if (role === 'survivorNow') {
        if (state.players[p.id] === 3) {
          const others = Object.keys(state.players).filter(id => state.players[id] === 1 && +id !== p.id).map(Number);
          const next = others.length ? others[Math.floor(Math.random() * others.length)] : p.id;
          state.monster = next; state.players[p.id] = 1; state.players[next] = 3;
        } else state.players[p.id] = 1;
        publishModes(p.room, realtimeRoom);
      }
      return;
    }
    if (input.t === 'ghost') {   // GHOST MONKE: everyone else sees you frozen at the spot you armed it in
      if (!isStaff(conn)) return;
      if (input.on && validState(input.s)) { p.ghost = true; p.ghostState = input.s; p.lastState = input.s; }
      else { p.ghost = false; p.ghostState = null; }
      return;
    }
    if (input.t === 'hideTag') {   // the admin's tag: on show for everyone or gone from above their name
      if (!isStaff(conn)) return;
      const username = String(conn?.username || '').toLowerCase();
      if (input.on) TAG_HIDDEN.add(username); else TAG_HIDDEN.delete(username);
      realtimeRoom.publish(p.topic, { t: 'profile', id: p.id, name: p.name, color: p.color, lv: p.lv, cos: p.cos, mon: p.mon, title: playerTitle(conn), shy: !!p.shy });
      return;
    }
    if (input.t === 'shy') {   // the owner's shy button: the title above their head, for everyone
      if (!isStaff(conn)) return;
      p.shy = !!input.on;
      realtimeRoom.publish(p.topic, { t: 'profile', id: p.id, name: p.name, color: p.color, lv: p.lv, cos: p.cos, mon: p.mon, title: playerTitle(conn), shy: p.shy });
      return;
    }
    if (input.t === 'globalMsg') {   // the admin's word, to everyone on the server at once
      if (!isStaff(conn)) return;
      const text = FILTER.clean(String(input.text ?? '')).trim().slice(0, 180);
      if (!text) return;
      for (const q of players.values()) q.conn.send({ t: 'globalMsg', text, by: p.name });
      return;
    }
    if (input.t === 'lbBan') {   // the leaderboard's BAN key (the owner's REPORT key): that player is out, and out for good
      if (!isStaff(conn)) return;
      const target = playersById.get(Number(input.id));
      if (!target || target.room !== p.room || target.id === p.id) return;
      const u = String(target.conn?.username || '').trim().toLowerCase();
      if (u) { BANNED_PLAYERS.add(u); banQueue.add.push(u); banQueue.del = banQueue.del.filter(x => x !== u); }
      target.conn.send({ t: 'banned', why: 'BANNED BY THE OWNER' });
      target.conn.close(4003, 'Banned');
      return;
    }
    if (input.t === 'unbanName') {   // /unban plus their websim name: takes the ban back for good
      if (!isStaff(conn)) return;
      const name = String(input.name || '').trim().toLowerCase().slice(0, 24);
      if (!name || !BANNED_PLAYERS.has(name)) { conn.send({ t: 'globalMsg', text: name ? 'NO BAN ON ' + name.toUpperCase() : 'GIVE A NAME', by: 'SERVER' }); return; }
      BANNED_PLAYERS.delete(name); banQueue.del.push(name); banQueue.add = banQueue.add.filter(x => x !== name);
      conn.send({ t: 'globalMsg', text: 'UNBANNED ' + name.toUpperCase(), by: 'SERVER' });
      return;
    }
    if (input.t === 'friend') { handleFriend(conn, p, input); return; }
    if (input.t === 'endRound') {   // the admin ends the hunt where it stands: the apes survived this one
      if (!isStaff(conn)) return;
      const state = getModeRoom(p.room).monster;
      if (state.phase === 1) { finishMonster(p.room, 2, Date.now()); publishModes(p.room, realtimeRoom); }
      return;
    }
    if (input.t === 'infTimer') {   // the admin's Infinite Timer: the hunt runs till someone ends it
      if (!isStaff(conn)) return;
      const state = getModeRoom(p.room).monster;
      state.infTimer = !!input.on;
      if (state.phase === 1) state.huntEndsAt = state.infTimer ? 0 : Date.now() + (p.room === 'BTF' ? 240000 : 120000);
      publishModes(p.room, realtimeRoom);
      return;
    }
    const now = Date.now();
    if (now - p.msgAt >= 1000) { p.msgAt = now; p.msgCount = 0; }
    if (++p.msgCount > 70) return;
    if (input.t === 'chat') {
      const text = FILTER.clean(String(input.text ?? '')).trim().slice(0, 180);
      if (text) realtimeRoom.publish(p.topic, { t: 'chat', id: p.id, name: p.name, text }, { except: [conn.id] });
      return;
    }
    if (input.t === 'modeJoin' || input.t === 'modeLeave') {
      const kind = input.m; if (kind !== 'monster' && kind !== 'splash') return;
      if (p.room === 'CLASS' && kind === 'splash') return;   // CLASS: BE THE MONSTER only
      const state = getModeRoom(p.room)[kind]; if (state.phase !== 0) return;
      if (input.t === 'modeJoin') state.members[p.id] = true;
      else { delete state.members[p.id]; delete state.votesBy[p.id]; }
      publishModes(p.room, realtimeRoom);
      return;
    }
    if (input.t === 'stood') {
      const s = getModeRoom(p.room).splash, i = Number(input.i);
      if (s.phase !== 2 || s.round < 2 || s.states[p.id] !== 1 || !Number.isInteger(i) || i < 0 || i > 500) return;
      if (s.sink[i] === undefined) { s.sink[i] = Date.now(); realtimeRoom.publish(p.topic, { t: 'sink', i, age: 0 }); }
      return;
    }
    if (input.t === 'vote') {
      const kind = input.m, map = Number(input.map);
      if ((kind !== 'monster' && kind !== 'splash') || !Number.isInteger(map) || map < 0 || map > 2) return;
      if (p.room === 'CLASS' && kind === 'splash') return;   // CLASS: BE THE MONSTER only
      const state = getModeRoom(p.room)[kind];
      if (state.phase !== 0) return;
      state.members[p.id] = true; state.votesBy[p.id] = map;
      publishModes(p.room, realtimeRoom);
      return;
    }
    if (input.t === 'rtc') {
      const target = playersById.get(Number(input.to)), data = input.data;
      if (!target || target.room !== p.room || !data || typeof data !== 'object' || Array.isArray(data)) return;
      // RTC only relays these small, known signaling shapes; avoid serializing arbitrary nested client objects here.
      const d = data.description, c = data.candidate;
      const validDescription = d && typeof d === 'object' && typeof d.sdp === 'string' && d.sdp.length <= 42000 && ['offer', 'answer', 'pranswer', 'rollback'].includes(d.type);
      const validCandidate = c && typeof c === 'object' && typeof c.candidate === 'string' && c.candidate.length <= 2000;
      if (!validDescription && !validCandidate) return;
      target.conn.send({ t: 'rtc', from: p.id, data });
      return;
    }
    if (input.t === 'state') {
      if (!validState(input.s) || now - p.stateAt < 95) return;
      if (p.ghost && p.ghostState) { realtimeRoom.publish(p.topic, { t: 'state', id: p.id, s: p.ghostState }, { except: [conn.id] }); return; }   // frozen: the world only ever sees the ghost spot
      p.stateAt = now; p.lastState = input.s;
      for (const q of roomPlayers(p.room)) {   // the admin's touch of death: their head, your head, too close, you're out
        if (!q.touchKill || q.id === p.id || !q.lastState) continue;
        const a = q.lastState.h, b = input.s.h, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
        if (dx * dx + dy * dy + dz * dz < 2.25) { conn.close(4002, 'Touched the admin'); return; }
      }
      realtimeRoom.publish(p.topic, { t: 'state', id: p.id, s: input.s }, { except: [conn.id] });
      return;
    }
    if (input.t === 'through' || input.t === 'died') {
      const s = getModeRoom(p.room).splash;
      if (s.phase !== 2 || s.states[p.id] !== 1) return;
      s.states[p.id] = input.t === 'through' ? 2 : 4;
      const outcomes = Object.values(s.states);
      if (outcomes.length && outcomes.every(v => v === 2 || v === 3 || v === 4)) advanceSplashRound(s, now);
      realtimeRoom.publish(p.topic, modeMessage(p.room, 'splash'));
      return;
    }
    if (input.t === 'dead') {
      const s = getModeRoom(p.room).monster;
      if (s.phase !== 1) return;
      if (s.players[p.id] === 3) finishMonster(p.room, 2, now);
      else if (s.players[p.id] === 1) {
        if (p.room === 'BTF') {   // INFECTION: whoever the monster kills rises as a monster too, till no apes are left
          s.players[p.id] = 3;
          if (!s.mons.includes(p.id)) s.mons.push(p.id);
        } else s.players[p.id] = 2;
        if (!Object.values(s.players).some(role => role === 1)) finishMonster(p.room, 1, now);
      }
      realtimeRoom.publish(p.topic, modeMessage(p.room, 'monster'));
      return;
    }
    if (input.t === 'profile') {
      const requestedName = (clampText(input.name || p.name, 24, realtimeRoom) || 'Gilla').toUpperCase();   // every name is ALL CAPS
      if (isBannedPlayer(conn, requestedName)) {
        conn.send({ t: 'error', msg: 'BANNED' });
        conn.close(4003, 'Banned');
        return;
      }
      p.name = playerName(conn, requestedName, realtimeRoom);
      if (p.name !== requestedName) conn.send({ t: 'name', name: p.name, msg: 'NAMES ARE ALL CAPS' });
      p.color = colorValue(input.color || p.color);
      p.lv = Math.max(1, Math.min(9999, Math.floor(Number(input.lv) || p.lv)));
      if (Array.isArray(input.cos)) p.cos = input.cos.slice(0, 9).map(n => Number.isFinite(Number(n)) ? Math.max(0, Math.min(999999, Math.floor(Number(n)))) : 0);
      p.mon = typeof input.mon === 'string' ? input.mon.slice(0, 32) : p.mon;
      realtimeRoom.publish(p.topic, { t: 'profile', id: p.id, name: p.name, color: p.color, lv: p.lv, cos: p.cos, mon: p.mon, title: playerTitle(conn), shy: !!p.shy }, { except: [conn.id] });
      return;
    }
    if (input.t === 'mute') {
      p.muted = !!input.muted;
      if (p.room === 'MIC' && p.muted) {   // the MIC-ONLY lobby: mute and you're moved out to the public lobby
        joinPlayer(conn, { name: p.name, color: p.color, lv: p.lv, cos: p.cos, room: 'PUBLIC', mic: true }, realtimeRoom);
        return;
      }
      realtimeRoom.publish(p.topic, { t: 'mute', id: p.id, muted: p.muted }, { except: [conn.id] });
      return;
    }
    if (input.t === 'morph' || input.t === 'powers' || input.t === 'mako' || input.t === 'makoCaught') {
      const msg = { ...input, id: p.id, from: p.id };
      if (JSON.stringify(msg).length <= 45000) realtimeRoom.publish(p.topic, msg, { except: [conn.id] });
      return;
    }
    if (input.t === 'm32' && input.a === 'poll') {   // the poll: the server counts, everyone's bars agree
      let votes = pollVotes.get(p.room);
      if (!votes) { votes = new Map(); pollVotes.set(p.room, votes); }
      votes.set(fkey(conn), input.v ? 1 : 0);
      let yes = 0, no = 0; for (const v of votes.values()) (v ? yes++ : no++);
      realtimeRoom.publish(p.topic, { t: 'm32', a: 'poll', yes, no });
      return;
    }
    if (input.t === 'm32' && input.a === 'hello') {   // catch up: the poll as it stands
      const votes = pollVotes.get(p.room);
      if (votes && votes.size) { let yes = 0, no = 0; for (const v of votes.values()) (v ? yes++ : no++); conn.send({ t: 'm32', a: 'state', poll: { yes, no } }); }
    }
    if (!RELAY_TYPES.has(input.t)) return;
    if (input.t === 'gore') {
      if (input.k === 'die') p.lastDeath = { k: 'die', how: String(input.how || ''), cut: input.cut || null, gap: Number(input.gap) || 0, v: input.v || null, key: String(input.key || ('d' + p.id)), seed: input.seed | 0, hd: input.hd || null, at: input.at || null };
      else if (input.k === 'alive') p.lastDeath = null;
      const relay = { ...input, id: p.id, from: p.id };
      if (JSON.stringify(relay).length <= 45000) realtimeRoom.publish(p.topic, relay, { except: [conn.id] });
      return;
    }
    const relay = { ...input, from: p.id, by: p.id };   // by: who did it - a grab without its grabber never holds anyone
    if (JSON.stringify(relay).length > 45000) return;
    realtimeRoom.publish(p.topic, relay, { except: [conn.id] });
  },
  async onClose(conn, realtimeRoom) {
    connections.delete(conn.id);
    leavePlayer(conn, realtimeRoom);
  },
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/multiplayer-status' && request.method === 'GET') {
      return Response.json({ ok: true, transport: 'websim-realtime', players: players.size });
    }
    if (url.pathname === '/api/donators' && request.method === 'GET') {
      let status = '';
      try { status = await syncDonators(env); } catch (e) { status = 'outer ' + (e?.message || e); }
      return Response.json({ ok: true, status, count: DONATORS.size, donators: [...DONATORS.entries()].slice(0, 50).map(([username, credits]) => ({ username, credits })) });
    }
    return new Response('Not found', { status: 404 });
  },
};
