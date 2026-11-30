/* global L, webapis, tizen, Hls */
// UI, remote keys and player. Chromium 76: no ?. ?? replaceAll.
// Never put a stream/API URL in a message, log or the DOM: it carries the password.
'use strict';
var TV = typeof webapis !== 'undefined' && !!webapis.avplay;
var ROWS = 12;
var TABS = ['Live', 'Movies', 'Series', 'Settings'];
var $ = function (id) { return document.getElementById(id); };
var esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
};
function store(k, v) {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem(k));
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) { return null; }
}

var S = { acc: null, info: null, ext: 'm3u8', live: [], byId: {}, byNum: {}, favs: store('favs') || [],
  tab: 0, t: [], zone: 'login', nav: 0, di: 0, li: 0, play: null, epg: {}, numBuf: '' };
var T = function () { return S.t[S.tab]; };
var cur = function () { var s = T().stack; return s[s.length - 1]; };

// ---------- keys ----------
var K = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 10009, CHUP: 427, CHDN: 428, PLAYPAUSE: 10252,
  PLAY: 415, PAUSE: 19, STOP: 413, FF: 417, RW: 412, INFO: 457 };
if (TV) {
  [['ChannelUp', 'CHUP'], ['ChannelDown', 'CHDN'], ['MediaPlayPause', 'PLAYPAUSE'], ['MediaPlay', 'PLAY'],
    ['MediaPause', 'PAUSE'], ['MediaStop', 'STOP'], ['MediaFastForward', 'FF'], ['MediaRewind', 'RW'], ['Info', 'INFO'],
    ['0'], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9']].forEach(function (p) {
    try {
      tizen.tvinputdevice.registerKey(p[0]);
      if (p[1]) K[p[1]] = tizen.tvinputdevice.getKey(p[0]).code;
    } catch (e) { /* key not on this remote */ }
  });
}
var BROWSER = { 27: 'BACK', 8: 'BACK', 33: 'CHUP', 34: 'CHDN', 32: 'PLAYPAUSE', 73: 'INFO' }; // Esc/Bksp, PgUp/PgDn, Space, i
function keyName(c) {
  for (var n in K) if (K[n] === c) return n;
  if (!TV && BROWSER[c]) return BROWSER[c];
  if (c >= 48 && c <= 57) return 'N' + (c - 48);
  if (c >= 96 && c <= 105) return 'N' + (c - 96);
  return null;
}

// ---------- small UI helpers ----------
var msgTimer;
function msg(text, ms) {
  clearTimeout(msgTimer);
  $('msg').textContent = text || '';
  $('msg').classList.toggle('hidden', !text);
  if (text && ms) msgTimer = setTimeout(function () { msg(); }, ms);
}
function hm(sec) {
  var d = new Date(sec * 1000), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return p(d.getHours()) + ':' + p(d.getMinutes());
}
function clock(ms) {
  var s = Math.floor(ms / 1000), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return Math.floor(s / 3600) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}

// ---------- network ----------
function get(action, params, acc) {
  var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000);
  return fetch(L.apiUrl(acc || S.acc, action, params), { signal: ctl.signal }).then(function (r) {
    if (!r.ok) throw new Error('server answered ' + r.status);
    return r.json();
  }, function (e) {
    throw new Error(e.name === 'AbortError' ? 'no answer from the server' : 'network error, check the server address and Wi-Fi');
  }).finally(function () { clearTimeout(t); });
}
// A slow answer must not land after the user moved on (other tab, playing, newer request).
function navToken() {
  var n = ++S.nav, tab = S.tab;
  return function () { return n === S.nav && tab === S.tab && S.zone !== 'player'; };
}

// ---------- player ----------
var P = {
  url: null, hls: null,
  play: function (url, startMs) {
    P.stop();
    P.url = url;
    P.ok = false;
    msg('Loading…');
    var fail = function (why) { if (P.url === url) msg('Cannot play this (' + why + ')', 6000); };
    var ok = function () { P.ok = true; msg(); };
    // a dead stream can hang in prepare with no error event: say so instead of a silent black screen
    P.timer = setTimeout(function () { if (!P.ok) fail('no response, try another channel'); }, 20000);
    if (TV) {
      var av = webapis.avplay;
      try {
        av.open(url);
        av.setDisplayRect(0, 0, 1920, 1080);
        av.setListener({
          onbufferingstart: function () { msg('Buffering…'); },
          onbufferingcomplete: function () { msg(); },
          onstreamcompleted: function () { leavePlayer(); },
          onerror: function (type) { fail(type); }
        });
        av.prepareAsync(function () {
          if (P.url !== url) return;  // user already zapped away
          ok();
          if (startMs) try { av.seekTo(startMs); } catch (e) { /* live */ }
          av.play();
        }, function (e) { fail(e && e.name); });
      } catch (e) { fail(e.name); }
    } else {
      var v = $('vid');
      v.onerror = function () { fail('media error'); };
      v.onplaying = ok;
      v.onended = leavePlayer;
      if (/\.m3u8$/.test(url) && window.Hls && Hls.isSupported()) {
        P.hls = new Hls();
        P.hls.on(Hls.Events.ERROR, function (ev, d) { if (d.fatal) fail(d.details); });
        P.hls.loadSource(url);
        P.hls.attachMedia(v);
      } else v.src = url;
      if (startMs) v.currentTime = startMs / 1000;
      v.play().catch(function () {});
    }
  },
  stop: function () {
    clearTimeout(P.timer);
    if (!P.url) return;
    P.url = null;
    if (TV) {
      try { webapis.avplay.stop(); } catch (e) { /* not playing */ }
      try { webapis.avplay.close(); } catch (e) { /* already closed */ }
    }
    else {
      if (P.hls) { P.hls.destroy(); P.hls = null; }
      var v = $('vid'); v.onerror = null; v.removeAttribute('src'); v.load();
    }
  },
  toggle: function () {
    if (TV) { var av = webapis.avplay; if (av.getState() === 'PLAYING') av.pause(); else av.play(); }
    else { var v = $('vid'); if (v.paused) v.play(); else v.pause(); }
  },
  seek: function (ms) {
    try {
      if (!TV) $('vid').currentTime += ms / 1000;
      else if (ms > 0) webapis.avplay.jumpForward(ms);
      else webapis.avplay.jumpBackward(-ms);
    } catch (e) { msg('Cannot seek here', 2000); }
  },
  pos: function () { try { return TV ? webapis.avplay.getCurrentTime() : $('vid').currentTime * 1000; } catch (e) { return 0; } },
  dur: function () { try { return TV ? webapis.avplay.getDuration() : ($('vid').duration || 0) * 1000; } catch (e) { return 0; } }
};

document.addEventListener('visibilitychange', function () {
  if (document.hidden && P.url) {
    S.resume = { url: P.url, ms: S.play.kind === 'live' ? 0 : P.pos() };
    P.stop();
  } else if (!document.hidden && S.resume) {
    P.play(S.resume.url, S.resume.ms);
    S.resume = null;
  }
});

function enterPlayer(play) {
  S.play = play;
  S.zone = 'player';
  document.body.className = 'playing';
  banner();
}
function leavePlayer() {
  P.stop();
  document.body.className = '';
  $('banner').classList.add('hidden');
  msg();
  var l = cur(), p = S.play;
  if (l && p && p.kind === 'live' && l.items === p.list) l.i = p.i;  // keep focus on the channel you zapped to
  S.zone = l ? 'items' : 'groups';
  render();
}
function playLive(list, i) {
  var ch = list[i];
  store('last', ch.stream_id);
  P.play(L.liveUrl(S.acc, ch.stream_id, S.ext));
  enterPlayer({ kind: 'live', list: list, i: i });
}
function playVod(url, title, startMs) {
  P.play(url, startMs);
  enterPlayer({ kind: 'vod', title: title });
}
function zap(d) {
  var p = S.play, n = p.list.length;
  playLive(p.list, (p.i + d + n) % n);
}

var bannerTimer;
function banner() {
  var p = S.play, b = $('banner'), h;
  if (p.kind === 'live') {
    var ch = p.list[p.i];
    h = '<h3 dir="auto">' + esc(ch.num) + '  ' + esc(ch.name) + '</h3><div class="epg" id="bepg">' + epgHtml(ch) + '</div>';
    loadEpg(ch).then(function () { var e = $('bepg'); if (e && S.play === p) e.innerHTML = epgHtml(ch); });
  } else {
    h = '<h3 dir="auto">' + esc(p.title) + '</h3><div>' + clock(P.pos()) + ' / ' + clock(P.dur()) +
      '   ·   OK pause · ◀ ▶ 30 s</div>';
  }
  b.innerHTML = h;
  b.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(function () { b.classList.add('hidden'); }, 5000);
}

// number keys: type a channel number, jump after 1.5 s
var numTimer;
function digit(n) {
  if (S.play && S.play.kind === 'vod' && S.zone === 'player') return;
  S.numBuf = (S.numBuf + n).slice(-4);
  $('num').textContent = S.numBuf;
  $('num').classList.remove('hidden');
  clearTimeout(numTimer);
  numTimer = setTimeout(function () {
    var ch = S.byNum[+S.numBuf];
    S.numBuf = '';
    $('num').classList.add('hidden');
    if (!ch) return msg('No channel with that number', 2000);
    playLive(S.live, S.live.indexOf(ch));
  }, 1500);
}

// ---------- EPG ----------
function loadEpg(ch) {
  var c = S.epg[ch.stream_id];
  if (c && Date.now() - c.t < 300000) return Promise.resolve(c.rows);
  return get('get_short_epg', { stream_id: ch.stream_id, limit: 2 }).then(function (d) {
    return (d.epg_listings || []).map(function (x) {
      return { title: L.b64(x.title),
        start: x.start_timestamp ? hm(+x.start_timestamp) : String(x.start || '').slice(11, 16),
        end: x.stop_timestamp ? hm(+x.stop_timestamp) : String(x.end || '').slice(11, 16) };
    });
  }).catch(function () { return []; }).then(function (rows) {
    S.epg[ch.stream_id] = { t: Date.now(), rows: rows };
    return rows;
  });
}
function epgHtml(ch) {
  var c = S.epg[ch.stream_id];
  if (!c) return '<div>…</div>';
  if (!c.rows.length) return '<div>No guide info</div>';
  return c.rows.map(function (r, i) {
    return '<div dir="auto"><b>' + (i ? 'Next' : 'Now') + ' ' + r.start + '–' + r.end + '</b>' + esc(r.title) + '</div>';
  }).join('');
}

// ---------- catch-up ----------
function openCatchup(ch) {
  msg('Loading catch-up…');
  var still = navToken();
  get('get_simple_data_table', { stream_id: ch.stream_id }).then(function (d) {
    if (!still()) return msg();
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var items = (d.epg_listings || []).filter(function (x) { return +x.has_archive === 1; }).reverse().map(function (x) {
      var st = +x.start_timestamp;
      return { name: days[new Date(st * 1000).getDay()] + ' ' + hm(st) + '  ' + L.b64(x.title),
        start: x.start, minutes: Math.round((+x.stop_timestamp - st) / 60), sid: ch.stream_id };
    });
    if (!items.length) return msg('No catch-up for this channel', 3000);
    msg();
    T().stack.push({ kind: 'catchup', title: ch.name + ' · catch-up', items: items, i: 0 });
    S.zone = 'items';
    render();
  }).catch(function (e) { msg('Catch-up failed: ' + e.message, 4000); });
}

// ---------- lists ----------
function liveGroups() {
  return [{ name: 'Search', kind: 'search' }, { name: '★ Favorites', kind: 'favs' }, { name: 'All channels', kind: 'all' }]
    .concat(S.liveCats.map(function (c) { return { name: c.category_name, id: c.category_id, kind: 'cat' }; }));
}
function setList(kind, title, items, extra) {
  var l = { kind: kind, title: title, items: items, i: 0 };
  for (var k in (extra || {})) l[k] = extra[k];
  T().stack = [l];
  S.zone = items.length || l.search ? 'items' : 'groups';
  if (l.search) focusSearch();
  render();
}
function openGroup(g) {
  switch (g.kind) {
    case 'search': $('search').value = ''; return setList('live', 'Search', [], { search: true });
    case 'favs': return setList('live', 'Favorites', S.favs.map(function (id) { return S.byId[id]; }).filter(Boolean));
    case 'all': return setList('live', 'All channels', S.live);
    case 'cat': return setList('live', g.name, S.live.filter(function (c) { return String(c.category_id) === String(g.id); }));
    case 'vod': case 'series':
      msg('Loading…');
      var still = navToken();
      return get(g.kind === 'vod' ? 'get_vod_streams' : 'get_series', { category_id: g.id }).then(function (r) {
        msg();
        if (still()) setList(g.kind, g.name, r || []);
      }).catch(function (e) { msg('Loading failed: ' + e.message, 4000); });
    case 'login': return showLogin('');
    case 'reload': return connect(S.acc);
  }
}
function loadCats(t, action, kind) {
  t.groups = [];
  get(action).then(function (r) {
    t.groups = (r || []).map(function (c) { return { name: c.category_name, id: c.category_id, kind: kind }; });
    render();
  }).catch(function (e) { msg('Loading failed: ' + e.message, 4000); });
}
function setTab(i) {
  S.tab = i;
  var t = T();
  if (!t.groups) loadCats(t, i === 1 ? 'get_vod_categories' : 'get_series_categories', i === 1 ? 'vod' : 'series');
  render();
}
function openSeries(s) {
  msg('Loading episodes…');
  var still = navToken();
  get('get_series_info', { series_id: s.series_id }).then(function (d) {
    if (!still()) return msg();
    var eps = [], all = d.episodes || {};
    Object.keys(all).forEach(function (k) {
      (all[k] || []).forEach(function (e) {
        eps.push({ name: 'S' + e.season + ' E' + e.episode_num + '  ' + (e.title || ''), id: e.id,
          ext: e.container_extension || 'mp4', season: +e.season, ep: +e.episode_num });
      });
    });
    eps.sort(function (a, b) { return a.season - b.season || a.ep - b.ep; });
    msg();
    if (!eps.length) return msg('No episodes', 3000);
    T().stack.push({ kind: 'episodes', title: s.name, items: eps, i: 0 });
    S.zone = 'items';
    render();
  }).catch(function (e) { msg('Loading failed: ' + e.message, 4000); });
}

function isFav(ch) { return S.favs.indexOf(ch.stream_id) >= 0; }
function toggleFav(ch) {
  var i = S.favs.indexOf(ch.stream_id);
  if (i >= 0) S.favs.splice(i, 1); else S.favs.push(ch.stream_id);
  store('favs', S.favs);
  msg(i >= 0 ? 'Removed from favorites' : 'Added to favorites', 1500);
}

function buttons(kind, it) {
  if (kind === 'live') return ['Play', isFav(it) ? 'Remove favorite' : 'Add to favorites'].concat(+it.tv_archive === 1 ? ['Catch-up'] : []);
  return [kind === 'series' ? 'Episodes' : 'Play'];
}
function primary(l) {
  var it = l.items[l.i];
  if (l.kind === 'live') return playLive(l.items, l.i);
  if (l.kind === 'vod') return playVod(L.vodUrl(S.acc, it.stream_id, it.container_extension || 'mp4'), it.name);
  if (l.kind === 'series') return openSeries(it);
  if (l.kind === 'episodes') return playVod(L.episodeUrl(S.acc, it.id, it.ext), l.title + ' ' + it.name);
  if (l.kind === 'catchup') return playVod(L.timeshiftUrl(S.acc, it.sid, it.start, it.minutes), it.name);
}
function press(l, b) {
  var it = l.items[l.i];
  if (b === 'Catch-up') return openCatchup(it);
  if (b === 'Play' || b === 'Episodes') return primary(l);
  toggleFav(it);
  render();
}

// ---------- render ----------
function rows(list, focus, active, label) {
  if (!list.length) return '<div class="row empty">' + (list === T().groups ? 'Loading…' : 'Nothing here') + '</div>';
  var start = L.windowStart(focus, list.length, ROWS), h = '';
  for (var i = start; i < Math.min(list.length, start + ROWS); i++) {
    h += '<div class="row' + (i === focus ? (active ? ' sel' : ' cur') : '') + '" dir="auto">' + esc(label(list[i])) + '</div>';
  }
  return h;
}
function label(kind) {
  if (kind === 'live') return function (c) { return (isFav(c) ? '★ ' : '') + (c.num ? c.num + '  ' : '') + c.name; };
  return function (x) { return x.name; };
}
var epgTimer;
function renderDetails() {
  var l = cur(), h = '';
  if (S.tab === 3) {
    var u = S.info || {};
    h = '<h2>Account</h2><p>User: ' + esc(u.username) + '</p><p>Status: ' + esc(u.status) + '</p><p>Expires: ' +
      (+u.exp_date ? new Date(u.exp_date * 1000).toLocaleDateString() : 'never') + '</p><p>Connections: ' +
      esc(u.max_connections) + '</p><p>Server: ' + esc(S.acc && S.acc.server) + '</p>';
  } else if (l && l.items.length) {
    var it = l.items[l.i];
    h = '<h2 dir="auto">' + esc(it.name) + '</h2>';
    if (l.kind === 'live') {
      h += '<div class="epg">' + epgHtml(it) + '</div>';
      clearTimeout(epgTimer);
      if (!S.epg[it.stream_id]) epgTimer = setTimeout(function () { loadEpg(it).then(renderDetails); }, 400);
    }
    if (it.plot) h += '<p dir="auto">' + esc(it.plot) + '</p>';
    if (it.rating) h += '<p>Rating ' + esc(it.rating) + '</p>';
    h += buttons(l.kind, it).map(function (b, i) {
      return '<div class="btn' + (S.zone === 'details' && S.di === i ? ' sel' : '') + '">' + b + '</div>';
    }).join('');
  }
  $('c2').innerHTML = h;
}
function render() {
  var t = T(), l = cur();
  $('tabs').innerHTML = TABS.map(function (n, i) {
    return '<span class="tab' + (i === S.tab ? (S.zone === 'tabs' ? ' sel' : ' cur') : '') + '">' + n + '</span>';
  }).join('');
  $('c0').innerHTML = rows(t.groups || [], t.gi, S.zone === 'groups', function (g) { return g.name; });
  $('c1h').textContent = l ? l.title + (l.items.length ? '  ·  ' + (l.i + 1) + ' / ' + l.items.length : '') : '';
  $('search').style.display = l && l.search ? '' : 'none';
  $('c1l').innerHTML = l ? rows(l.items, l.i, S.zone === 'items', label(l.kind)) : '';
  renderDetails();
}

// ---------- search ----------
function focusSearch() { S.zone = 'search'; render(); $('search').focus(); }
$('search').addEventListener('blur', function () {
  if (S.zone === 'search') { S.zone = cur().items.length ? 'items' : 'groups'; render(); }
});
$('search').addEventListener('input', function () {
  var q = this.value.trim().toLowerCase(), l = cur();
  l.items = q.length < 2 ? [] : S.live.filter(function (c) { return String(c.name).toLowerCase().indexOf(q) >= 0; }).slice(0, 1000);
  l.i = 0;
  render();
});

// ---------- login ----------
var LOGIN = ['srv', 'usr', 'pwd', 'go'];
function showLogin(err, typed) {
  P.stop();
  document.body.className = '';
  $('ui').classList.add('hidden');
  $('login').classList.remove('hidden');
  var a = typed || S.acc || store('acc') || {};
  $('srv').value = a.server || '';
  $('usr').value = a.user || '';
  $('pwd').value = a.pass || '';
  $('lerr').textContent = err || '';
  S.zone = 'login';
  S.li = a.server ? 3 : 0;
  loginRender();
}
function loginRender() {
  LOGIN.forEach(function (id, i) { $(id).classList.toggle('sel', i === S.li); });
}
function submitLogin() {
  var acc = { server: L.normServer($('srv').value), user: $('usr').value.trim(), pass: $('pwd').value };
  if (!$('srv').value.trim() || !acc.user || !acc.pass) { $('lerr').textContent = 'Fill in all three fields.'; return; }
  connect(acc);
}
function loginKey(k) {
  if (k === 'UP') S.li = Math.max(0, S.li - 1);
  else if (k === 'DOWN') S.li = Math.min(3, S.li + 1);
  else if (k === 'OK') { if (S.li === 3) return submitLogin(); $(LOGIN[S.li]).focus(); }
  else if (k === 'BACK') { if (S.live.length) { $('login').classList.add('hidden'); $('ui').classList.remove('hidden'); S.zone = 'groups'; render(); } else exitApp(); }
  loginRender();
}

function connect(acc) {
  $('lerr').textContent = '';
  msg('Connecting…');
  return get('', {}, acc).then(function (d) {
    if (!d || !d.user_info || String(d.user_info.auth) !== '1') throw new Error('wrong username or password');
    S.acc = acc;
    S.info = d.user_info;
    var f = S.info.allowed_output_formats || [];
    S.ext = !TV || !f.length || f.indexOf('m3u8') >= 0 ? 'm3u8' : 'ts';
    store('acc', acc);
    msg('Loading channels…');
    return Promise.all([get('get_live_categories'), get('get_live_streams')]);
  }).then(function (r) {
    S.liveCats = r[0] || [];
    S.live = r[1] || [];
    S.byId = {}; S.byNum = {};
    S.live.forEach(function (c) { S.byId[c.stream_id] = c; if (c.num) S.byNum[+c.num] = c; });
    S.t = [{ groups: liveGroups(), gi: 2, stack: [] }, { groups: null, gi: 0, stack: [] }, { groups: null, gi: 0, stack: [] },
      { groups: [{ name: 'Account', kind: 'account' }, { name: 'Change login', kind: 'login' }, { name: 'Reload lists', kind: 'reload' }], gi: 0, stack: [] }];
    $('login').classList.add('hidden');
    $('ui').classList.remove('hidden');
    msg();
    S.tab = 0;
    setList('live', 'All channels', S.live);
    var last = S.live.indexOf(S.byId[store('last')]);
    if (last >= 0) { cur().i = last; render(); }
  }).catch(function (e) {
    msg();
    showLogin('Could not connect: ' + e.message, acc);
  });
}

// ---------- main key handler ----------
var backAt = 0;
function exitApp() {
  if (Date.now() - backAt < 2000) { if (TV) tizen.application.getCurrentApplication().exit(); return; }
  backAt = Date.now();
  msg('Press Back again to exit', 2000);
}

function uiKey(k) {
  var t = T(), l = cur();
  if (S.zone === 'tabs') {
    if (k === 'LEFT' || k === 'RIGHT') return setTab((S.tab + (k === 'LEFT' ? 3 : 1)) % 4);
    if (k === 'DOWN' || k === 'OK') S.zone = 'groups';
    if (k === 'BACK') return exitApp();
  } else if (S.zone === 'groups') {
    if (k === 'UP') { if (t.gi > 0) t.gi--; else S.zone = 'tabs'; }
    if (k === 'DOWN') t.gi = Math.min(t.gi + 1, (t.groups || []).length - 1);
    if ((k === 'OK' || k === 'RIGHT') && t.groups && t.groups.length) {
      if (l && k === 'RIGHT' && l.items.length) S.zone = 'items';
      else return openGroup(t.groups[t.gi]);
    }
    if (k === 'BACK') return exitApp();
  } else if (S.zone === 'items') {
    var n = l.items.length;
    if (k === 'UP') { if (l.i > 0) l.i--; else if (l.search) return focusSearch(); }
    if (k === 'DOWN') l.i = Math.min(l.i + 1, n - 1);
    if (k === 'CHUP') l.i = Math.max(0, l.i - ROWS);
    if (k === 'CHDN') l.i = Math.min(n - 1, l.i + ROWS);
    if (k === 'LEFT') S.zone = 'groups';
    if (k === 'RIGHT') { S.zone = 'details'; S.di = 0; }
    if (k === 'OK') return primary(l);
    if (k === 'BACK') { if (t.stack.length > 1) t.stack.pop(); else S.zone = 'groups'; }
  } else if (S.zone === 'details') {
    var bs = buttons(l.kind, l.items[l.i]);
    if (k === 'UP') S.di = Math.max(0, S.di - 1);
    if (k === 'DOWN') S.di = Math.min(bs.length - 1, S.di + 1);
    if (k === 'LEFT' || k === 'BACK') S.zone = 'items';
    if (k === 'OK') return press(l, bs[S.di]);
  }
  render();
}

function playerKey(k) {
  var live = S.play.kind === 'live';
  if (k === 'BACK' || k === 'STOP') return leavePlayer();
  if (live) {
    if (k === 'CHUP' || k === 'UP') return zap(1);
    if (k === 'CHDN' || k === 'DOWN') return zap(-1);
    if (k === 'OK' || k === 'INFO') return banner();
    return;
  }
  if (k === 'OK' || k === 'PLAYPAUSE' || k === 'PLAY' || k === 'PAUSE') P.toggle();
  if (k === 'LEFT' || k === 'RW') P.seek(-30000);
  if (k === 'RIGHT' || k === 'FF') P.seek(30000);
  setTimeout(banner, 300);
}

// Keys while an <input> has focus: only leave it on Enter/Done/Cancel/Up/Down/Esc/Back, let typing through.
function inputKey(e, el) {
  var c = e.keyCode, next = c === 13 || c === 65376 || c === 40, prev = c === 38;
  if (!(next || prev || c === 65385 || c === 27 || c === 10009)) return false;
  if (S.zone === 'search') S.zone = cur().items.length && !prev ? 'items' : 'groups';
  if (S.zone === 'login') {
    if (next) S.li = Math.min(3, S.li + 1);
    if (prev) S.li = Math.max(0, S.li - 1);
  }
  el.blur();
  if (S.zone === 'login') loginRender(); else render();
  return true;
}

document.addEventListener('keydown', function (e) {
  var el = document.activeElement;
  if (el && el.tagName === 'INPUT') { if (inputKey(e, el)) e.preventDefault(); return; }
  var k = keyName(e.keyCode);
  if (!k) return;
  e.preventDefault();
  if (k.charAt(0) === 'N' && S.zone !== 'login' && S.live.length) return digit(+k.slice(1));
  if (S.zone === 'login') return loginKey(k);
  if (S.zone === 'player') return playerKey(k);
  uiKey(k);
});

// ---------- start ----------
// Keep only this device's player. On the TV a leftover <video> is an opaque black layer over the AVPlay picture.
$(TV ? 'vid' : 'av').remove();
if (!TV) {
  // browser dev mode: scale the 1920x1080 layout to the window, load hls.js
  var fit = function () { document.documentElement.style.zoom = Math.min(innerWidth / 1920, innerHeight / 1080); };
  fit(); addEventListener('resize', fit);
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js';
  document.head.appendChild(s);
}
if (store('acc')) connect(store('acc')); else showLogin('');
