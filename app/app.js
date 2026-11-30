/* global L, webapis, tizen, Hls */
// UI, remote keys and player. Chromium 76: no ?. ?? replaceAll.
// Never put a stream/API URL in a message, log or the DOM: it carries the password. (Logo/poster URLs are provider art.)
'use strict';
var TV = typeof webapis !== 'undefined' && !!webapis.avplay;
var ROWS = 8, GROWS = 11, COLS = 9, EPCOLS = 5, GRID_ROWS = 2, CHIPS = 8, PREVIEW_MS = 1000;
var TABS = ['live', 'movies', 'series', 'settings'];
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

// ---------- words ----------
var WORDS = {
  en: { live: 'Live', movies: 'Movies', series: 'Series', settings: 'Settings', sLive: 'Search channels', sMovies: 'Search movies',
    sSeries: 'Search series', fav: 'Favorites', all: 'All channels', results: function (n) { return n + (n === 1 ? ' result' : ' results'); },
    onair: 'Live', next: 'Next', noGuide: 'No guide information', addFav: 'Add to favorites', delFav: 'Remove favorite',
    catchup: 'Catch-up', full: 'Full screen', options: 'Options', page: 'Page', play: 'Play', episodes: 'Episodes', season: 'Season',
    ep: 'E', starting: 'Starting preview', loading: 'Loading', buffering: 'Buffering', categories: 'Categories', back: 'Back',
    select: 'Select', pause: 'Pause', seek: '30 s', language: 'Language', langName: 'English', account: 'Account',
    changeLogin: 'Change login', reload: 'Reload lists', user: 'Username', status: 'Status', expires: 'Expires', never: 'Never',
    connections: 'Connections', server: 'Server', signin: 'Sign in to your IPTV',
    signinNote: 'Xtream Codes details from your provider. Saved only on this device.', pass: 'Password', connect: 'Connect',
    fill: 'Fill in all three fields', noChannel: 'No channel with that number', exit: 'Press Back again to exit',
    cantPlay: 'Cannot play this', noResponse: 'no response, try another channel', loadFail: 'Loading failed',
    connectFail: 'Could not connect', wrongLogin: 'wrong username or password', network: 'network error, check the server address and Wi-Fi',
    noAnswer: 'no answer from the server', serverSaid: 'server answered', noCatchup: 'No catch-up for this channel',
    noEpisodes: 'No episodes', added: 'Added to favorites', removed: 'Removed from favorites', catalogue: 'Loading the whole catalogue',
    nothing: 'Nothing here', cantSeek: 'Cannot seek here', recent: 'Recently watched', reconnecting: 'Reconnecting…',
    tracks: 'Audio and subtitles', audio: 'Audio', subtitles: 'Subtitles', off: 'Off', track: 'Track', noTracks: 'No other audio or subtitles' },
  ar: { live: 'مباشر', movies: 'أفلام', series: 'مسلسلات', settings: 'الإعدادات', sLive: 'ابحث عن قناة', sMovies: 'ابحث عن فيلم',
    sSeries: 'ابحث عن مسلسل', fav: 'المفضلة', all: 'كل القنوات', results: function (n) { return n + ' نتيجة'; },
    onair: 'على الهواء', next: 'التالي', noGuide: 'لا يوجد دليل برامج', addFav: 'أضف إلى المفضلة', delFav: 'احذف من المفضلة',
    catchup: 'إعادة المشاهدة', full: 'ملء الشاشة', options: 'خيارات', page: 'صفحة', play: 'تشغيل', episodes: 'الحلقات', season: 'الموسم',
    ep: 'ح', starting: 'جارٍ تشغيل المعاينة', loading: 'جارٍ التحميل', buffering: 'جارٍ التخزين المؤقت', categories: 'الأقسام', back: 'رجوع',
    select: 'اختيار', pause: 'إيقاف مؤقت', seek: '30 ث', language: 'اللغة', langName: 'العربية', account: 'الحساب',
    changeLogin: 'تغيير الحساب', reload: 'تحديث القوائم', user: 'اسم المستخدم', status: 'الحالة', expires: 'ينتهي', never: 'لا ينتهي',
    connections: 'الاتصالات', server: 'الخادم', signin: 'سجّل الدخول إلى IPTV',
    signinNote: 'بيانات Xtream Codes من مزوّد الخدمة. تُحفظ على هذا الجهاز فقط.', pass: 'كلمة المرور', connect: 'اتصال',
    fill: 'املأ الحقول الثلاثة', noChannel: 'لا توجد قناة بهذا الرقم', exit: 'اضغط رجوع مرة أخرى للخروج',
    cantPlay: 'تعذّر التشغيل', noResponse: 'لا استجابة، جرّب قناة أخرى', loadFail: 'تعذّر التحميل',
    connectFail: 'تعذّر الاتصال', wrongLogin: 'اسم المستخدم أو كلمة المرور غير صحيحة', network: 'خطأ في الشبكة، تحقق من عنوان الخادم والواي فاي',
    noAnswer: 'الخادم لا يستجيب', serverSaid: 'رد الخادم', noCatchup: 'لا تتوفر إعادة لهذه القناة',
    noEpisodes: 'لا توجد حلقات', added: 'أُضيفت إلى المفضلة', removed: 'حُذفت من المفضلة', catalogue: 'جارٍ تحميل القائمة كاملة',
    nothing: 'لا يوجد شيء هنا', cantSeek: 'لا يمكن التقديم هنا', recent: 'شوهد مؤخرًا', reconnecting: 'جارٍ إعادة الاتصال…',
    tracks: 'الصوت والترجمة', audio: 'الصوت', subtitles: 'الترجمة', off: 'إيقاف', track: 'مسار', noTracks: 'لا يوجد صوت أو ترجمة أخرى' }
};
function t(k) { return WORDS[S.lang][k]; }

function mkV(kind) { return { kind: kind, cats: null, ci: 0, items: [], i: 0, q: '', all: null, before: null, eps: null }; }
var S = { acc: null, info: null, ext: 'm3u8', lang: store('lang') === 'ar' ? 'ar' : 'en',
  live: [], byId: {}, byNum: {}, liveCats: [], favs: store('favs') || [],
  tab: 0, ti: 0, zone: 'login', li: 1, oi: 0, si: 0, nav: 0,
  lv: { groups: [], gi: 2, list: [], i: 0, title: '', mode: 'ch', q: '', before: null },
  vd: [mkV('vod'), mkV('series')],
  playing: null, skip: null, full: false, epg: {}, vinfo: {}, bgUrl: null, resume: null, numBuf: '' };
var V = function () { return S.vd[S.tab - 1]; };
var G_RECENT = 0, G_ALL = 2, MAX_RECENT = 20;
var REC = { live: store('recent_live') || [], vod: store('recent_vod') || [], series: store('recent_series') || [],
  eps: store('recent_eps') || [] };  // every episode's own resume point, so moving between episodes never loses one
function recLive(c) { REC.live = L.mru(REC.live, c.stream_id, null, MAX_RECENT); store('recent_live', REC.live); }
// rec = { type: 'vod', item } or { type: 'ep', series, ep, season }; pos/dur in ms
function recVod(rec, pos, dur) {
  if (rec.type === 'vod') {
    var m = rec.item;
    REC.vod = L.mru(REC.vod, { stream_id: m.stream_id, name: m.name, k: m.k, icon: m.icon, rating: m.rating, ext: m.ext, pos: pos, dur: dur },
      function (x) { return x.stream_id; }, MAX_RECENT);
    store('recent_vod', REC.vod);
  } else {
    var s = rec.series, e = rec.ep;
    REC.series = L.mru(REC.series, { series_id: s.series_id, name: s.name, k: s.k, icon: s.icon, plot: s.plot, genre: s.genre, year: s.year,
      rating: s.rating, backdrop: s.backdrop, ep: { id: e.id, n: e.n, name: e.name, ext: e.ext, icon: e.icon, season: rec.season, pos: pos, dur: dur } },
      function (x) { return x.series_id; }, MAX_RECENT);
    store('recent_series', REC.series);
    REC.eps = L.mru(REC.eps, { id: String(e.id), pos: pos, dur: dur }, function (x) { return x.id; }, 400);
    store('recent_eps', REC.eps);
  }
}
function findRec(list, key, id) { for (var i = 0; i < list.length; i++) if (String(list[i][key]) === String(id)) return list[i]; return null; }
function savePos() {
  var p = S.playing, pos = P.pos();
  if (p && p.kind === 'vod' && p.rec && P.ok && !P.failed && pos >= 1000) recVod(p.rec, pos, P.dur());
}
setInterval(savePos, 15000);
var focusedCh = function () { var l = S.lv; return l.mode === 'ch' ? l.list[l.i] : null; };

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

// ---------- small helpers ----------
var msgTimer;
function msg(text, ms) {
  clearTimeout(msgTimer);
  $('msg').textContent = text || '';
  $('msg').classList.toggle('hidden', !text);
  if (text && ms) msgTimer = setTimeout(function () { msg(); }, ms);
}
var pad = function (n) { return (n < 10 ? '0' : '') + n; };
function hm(sec) { var d = new Date(sec * 1000); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 3600) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); }
function initials(name) {
  var w = String(name || '').replace(/[|()[\]:._\-]/g, ' ').trim().split(/\s+/);
  return (w[0] || '').charAt(0).toUpperCase() + (w[1] && /^[A-Za-z0-9]/.test(w[1]) ? w[1].charAt(0).toUpperCase() : '');
}
var BAD = {};  // image URLs that failed once: don't re-create them on every render
function img(url) { return url && !BAD[url] ? '<img src="' + esc(url) + '" onerror="BAD[this.getAttribute(\'src\')]=1;this.remove()">' : ''; }
// Full-screen art: only wide backdrops, shown once fully downloaded (a half-loaded 1280px JPEG paints in strips).
function setBg(url) {
  if (url && BAD[url]) url = null;
  if (url === S.bgUrl) return;
  S.bgUrl = url;
  $('bg').style.backgroundImage = '';
  if (!url) return;
  var im = new Image();
  im.onload = function () { if (S.bgUrl === url) $('bg').style.backgroundImage = 'url("' + String(url).replace(/["\\\n\r]/g, encodeURIComponent) + '")'; };
  im.onerror = function () { BAD[url] = 1; if (S.bgUrl === url) { S.bgUrl = null; if (!S.full) render(); } };
  im.src = url;
}
// Titles without a wide backdrop show their poster at its own size instead of stretched across the screen.
function keyart(url) { return url ? '<div class="keyart">' + img(url) + '</div>' : ''; }

// ---------- network ----------
function get(action, params, acc) {
  var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, 45000);
  return fetch(L.apiUrl(acc || S.acc, action, params), { signal: ctl.signal }).then(function (r) {
    if (!r.ok) throw new Error(t('serverSaid') + ' ' + r.status);
    return r.json();
  }, function (e) {
    throw new Error(e.name === 'AbortError' ? t('noAnswer') : t('network'));
  }).finally(function () { clearTimeout(tm); });
}
// A slow answer must not land after the user moved on (other tab, full screen, newer request).
function navToken() {
  var n = ++S.nav, tab = S.tab;
  return function () { return n === S.nav && tab === S.tab && !S.full; };
}

// ---------- player ----------
// Live channels retry by themselves, backing off; a one-connection plan can refuse an instant re-open.
var retry = { n: 0, timer: null, ch: null, waits: [2000, 5000, 10000] };
function retryLive() {
  var p = S.playing;
  if (!p || p.kind !== 'live') return false;
  if (retry.ch !== p.ch) { retry.ch = p.ch; retry.n = 0; }
  if (retry.n >= retry.waits.length) return false;
  var wait = retry.waits[retry.n++];
  clearTimeout(retry.timer);
  retry.timer = setTimeout(function () { if (S.playing === p) playLive(p.ch, true); }, wait);
  if (S.full) msg(t('reconnecting'), wait);
  return true;
}
var P = {
  url: null, hls: null, ok: false, failed: false, subs: -1,
  play: function (url, startMs) {
    P.stop();
    P.url = url; P.ok = false; P.failed = false; P.subs = -1;
    var fail = function (why) {
      if (P.url !== url) return;
      P.ok = false; P.failed = true;
      if (!retryLive()) msg(t('cantPlay') + ' (' + why + ')', 6000);
      render();
    };
    var ok = function () { if (P.url === url) { P.ok = true; P.failed = false; clearTimeout(retry.timer); retry.n = 0; if (S.full) msg(); render(); } };
    // a dead stream can hang in prepare with no error event: say so instead of a silent black screen
    P.timer = setTimeout(function () { if (!P.ok) fail(t('noResponse')); }, 20000);
    if (TV) {
      var av = webapis.avplay;
      try {
        av.open(url);
        av.setDisplayRect(0, 0, 1920, 1080);
        av.setListener({
          onbufferingstart: function () { if (S.full) msg(t('buffering')); },
          onbufferingcomplete: function () { if (S.full) msg(); },
          onstreamcompleted: function () { if (S.playing && S.playing.kind === 'vod') stopVod(true); else fail('ended'); },
          onerror: function (type) { fail(type); },
          onsubtitlechange: function (ms, text) { if (P.subs >= 0) showSub(text, ms); }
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
      v.onended = function () { if (S.playing && S.playing.kind === 'vod') stopVod(true); else fail('ended'); };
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
    cancelSkip();
    showSub('');
    if (!P.url) return;
    P.url = null; P.ok = false;
    if (TV) {
      try { webapis.avplay.stop(); } catch (e) { /* not playing */ }
      try { webapis.avplay.close(); } catch (e) { /* already closed */ }
    } else {
      if (P.hls) { P.hls.destroy(); P.hls = null; }
      var v = $('vid'); v.onerror = null; v.removeAttribute('src'); v.load();
    }
  },
  toggle: function () {
    if (TV) { var av = webapis.avplay; if (av.getState() === 'PLAYING') av.pause(); else av.play(); }
    else { var v = $('vid'); if (v.paused) v.play(); else v.pause(); }
  },
  paused: function () { try { return TV ? webapis.avplay.getState() === 'PAUSED' : $('vid').paused; } catch (e) { return false; } },
  seekTo: function (ms) {
    try { if (TV) webapis.avplay.seekTo(Math.max(0, Math.floor(ms))); else $('vid').currentTime = Math.max(0, ms) / 1000; } catch (e) { msg(t('cantSeek'), 2000); }
  },
  pos: function () { try { return TV ? webapis.avplay.getCurrentTime() : $('vid').currentTime * 1000; } catch (e) { return 0; } },
  dur: function () { try { return TV ? webapis.avplay.getDuration() : ($('vid').duration || 0) * 1000; } catch (e) { return 0; } }
};

document.addEventListener('visibilitychange', function () {
  if (document.hidden && P.url) {
    savePos();
    S.resume = { url: P.url, ms: S.playing && S.playing.kind === 'vod' ? P.pos() : 0 };
    P.stop();
  } else if (!document.hidden && S.resume) {
    P.play(S.resume.url, S.resume.ms);
    S.resume = null;
  }
});

// ---------- live: preview, full screen, zapping ----------
var pvTimer;
function schedulePreview() {
  clearTimeout(pvTimer); pvTimer = null;
  var c = focusedCh();
  if (S.tab !== 0 || !c || S.full || (S.playing && S.playing.ch === c && !P.failed)) return;
  pvTimer = setTimeout(function () {
    pvTimer = null;
    if (S.tab === 0 && focusedCh() === c && !S.full) playLive(c);
  }, PREVIEW_MS);
}
function playLive(c, auto) {
  clearTimeout(pvTimer); pvTimer = null; clearTimeout(retry.timer);
  if (!auto) { retry.ch = c; retry.n = 0; }  // you chose it: fresh tries
  store('last', c.stream_id);
  P.play(L.liveUrl(S.acc, c.stream_id, S.ext));
  S.playing = { kind: 'live', ch: c };
  loadEpg(c);
  render();
}
function stopLive() {
  clearTimeout(pvTimer); pvTimer = null; clearTimeout(retry.timer);
  if (S.playing && S.playing.kind === 'live') { P.stop(); S.playing = null; }
}
function goFull() {
  var c = focusedCh();
  if (!c) return;
  if (!S.playing || S.playing.ch !== c || P.failed) playLive(c);
  recLive(c);
  S.full = true;
  document.body.classList.add('full');
  osd();
}
function leaveFull() {
  S.full = false;
  document.body.classList.remove('full');
  hideBar();
  msg();
  var l = S.lv, p = S.playing;
  if (p && p.kind === 'live') { var i = l.list.indexOf(p.ch); if (i >= 0 && l.mode === 'ch') l.i = i; }
  if (S.tab === 0) S.zone = l.list.length ? 'items' : 'groups';
  render();
}
function zap(d) {
  var l = S.lv, n = l.list.length;
  if (l.mode !== 'ch' || !n) return;
  l.i = (l.i + d + n) % n;
  playLive(l.list[l.i]);
  recLive(l.list[l.i]);
  osd();
}
function playVod(url, title, startMs, rec) {
  clearTimeout(pvTimer); pvTimer = null; clearTimeout(retry.timer); closeTracks();
  P.play(url, startMs);
  S.playing = { kind: 'vod', title: title, rec: rec };
  if (rec) { var old = rec.type === 'vod' ? findRec(REC.vod, 'stream_id', rec.item.stream_id) : null; recVod(rec, startMs || 0, old ? old.dur : 0); }
  S.full = true;
  document.body.classList.add('full');
  osd();
}
function epResume(e, it) {
  var lr = findRec(REC.series, 'series_id', e.series.series_id);
  return L.resumeFor(REC.eps, it.id) || (lr && lr.ep && String(lr.ep.id) === String(it.id) ? L.resumeAt(lr.ep.pos, lr.ep.dur) : 0);
}
function playEpisode(e, season, it, at) {
  var si = e.seasons.indexOf(season);
  if (si >= 0) { e.si = si; e.i = Math.max(0, e.by[season].indexOf(it)); }
  playVod(L.episodeUrl(S.acc, it.id, it.ext), e.series.name + ' · ' + t('season') + ' ' + season + ' ' + t('ep') + it.n, at,
    { type: 'ep', series: e.series, ep: it, season: season, eps: e });
}
function stopVod(ended) {
  var p = S.playing;
  closeTracks();
  if (ended && p && p.rec) {
    recVod(p.rec, 0, 0);  // finished: next time starts over
    var r = p.rec, nx = r.type === 'ep' && r.eps ? L.nextEpisode(r.eps.by, r.eps.seasons, r.season, r.ep.id) : null;
    if (nx) return playEpisode(r.eps, nx.season, nx.ep, epResume(r.eps, nx.ep));
  } else savePos();
  P.stop();
  S.playing = null;
  var v = S.tab === 1 || S.tab === 2 ? V() : null;
  if (v && v.cats && v.cats[v.ci] && v.cats[v.ci].id === '__recent' && !v.q && !v.eps) { v.items = recentOf(v).slice(); v.i = 0; }
  leaveFull();
  schedulePreview();
}

// ---------- skipping ----------
// Each press adds to one pending jump (15 s, more as presses pile up, see L.skipStep), previewed on the seek bar.
// The film jumps once, 0.8 s after the last press: one seek instead of many (AVPlay is slow with a burst).
// Relative jumps go through seekTo: on the TV, jumpBackward is ignored for HLS while seekTo works.
function nudge(dir) {
  var sk = S.skip || (S.skip = { n: 0, ms: 0, dir: dir, base: P.pos() });
  if (sk.dir !== dir) { sk.dir = dir; sk.n = 0; }  // turning round: small steps again
  sk.n++;
  sk.ms = L.clampSeek(sk.base + sk.ms + dir * L.skipStep(sk.n), P.dur()) - sk.base;
  clearTimeout(sk.timer);
  sk.timer = setTimeout(commitSkip, 800);
}
function commitSkip() {
  var sk = S.skip;
  if (!sk) return;
  S.skip = null;
  P.seekTo(sk.base + sk.ms);
  if (barShown()) setTimeout(function () { if (barShown()) morph($('osd'), barHtml(S.playing)); }, 300);
}
function cancelSkip() { if (S.skip) { clearTimeout(S.skip.timer); S.skip = null; } }
function mmss(ms) { var s = Math.round(Math.abs(ms) / 1000); return Math.floor(s / 60) + ':' + pad(s % 60); }

// ---------- player controls (the bar at the bottom in full screen) ----------
// Movies/episodes: seek bar, [prev ep] -30 s, play/pause, +30 s, [next ep], stop, [audio and subtitles].
// Live: previous channel, stop, next channel, favorite. Hidden: OK or Down shows it. Shown: it has the remote.
var ICO = { prev: 'M6 5h2v14H6zM9.5 12L19 5v14z', next: 'M16 5h2v14h-2zM5 5v14l9.5-7z', rw: 'M11 6v12L3 12zM20 6v12l-8-6z',
  ff: 'M4 6v12l8-6zM13 6v12l8-6z', play: 'M8 5v14l11-7z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z', stop: 'M6 6h12v12H6z' };
var osdTimer, osdTick;
function controls(p) {
  if (p.kind === 'live') return ['prev', 'stop', 'next', 'fav'];
  var r = p.rec, e = r && r.type === 'ep' && r.eps, c = [];
  if (e && L.prevEpisode(e.by, e.seasons, r.season, r.ep.id)) c.push('prev');
  c.push('rw', 'pp', 'ff');
  if (e && L.nextEpisode(e.by, e.seasons, r.season, r.ep.id)) c.push('next');
  c.push('stop');
  if (p.tracks) c.push('tracks');
  return c;
}
function barHtml(p) {
  var b = S.bar || {}, seekF = b.row === 'seek' && !b.auto, icons = '', texts = '', h;
  controls(p).forEach(function (a) {
    var on = a === b.a && !seekF && !b.auto;  // an informing bar shows no focus
    if (a === 'tracks' || a === 'fav') {
      texts += '<div class="ctx' + (on ? ' focus' : '') + '" data-a="' + a + '">' + (a === 'tracks' ? t('tracks') : isFav(p.ch) ? t('delFav') : t('addFav')) + '</div>';
    } else {
      icons += '<div class="cb' + (a === 'pp' ? ' big' : '') + (on ? ' focus' : '') + '" data-a="' + a + '">' + (a === 'ff' ? '<small>15</small>' : '') +
        '<svg viewBox="0 0 24 24"><path d="' + ICO[a === 'pp' ? (P.paused() ? 'play' : 'pause') : a] + '"/></svg>' + (a === 'rw' ? '<small>15</small>' : '') + '</div>';
    }
  });
  if (p.kind === 'live') {
    var c = p.ch;
    h = '<div class="live"><i></i>' + t('onair') + '</div><h3><span class="n">' + esc(c.num || '') + '</span><span dir="auto">' + esc(c.name) + '</span></h3>' + epgBlock(c);
  } else {
    var pos = P.pos(), dur = P.dur(), sk = S.skip, to = sk ? sk.base + sk.ms : pos;
    var pc = function (ms) { return (dur ? Math.max(0, Math.min(100, ms * 100 / dur)) : 0).toFixed(2); };
    h = '<h3 dir="auto">' + esc(p.title) + '</h3><div class="sk' + (sk ? ' skipping' : '') + '" dir="ltr"><span class="tm">' + clock(pos) + '</span><div class="trk' + (seekF ? ' focus' : '') +
      '"><i style="width:' + pc(pos) + '%"></i>' +
      (sk ? '<span class="jb" style="left:' + pc(Math.min(pos, to)) + '%;width:' + Math.abs(pc(to) - pc(pos)).toFixed(2) + '%"></span>' +
        '<span class="tip" style="left:' + pc(to) + '%">' + (sk.ms < 0 ? '−' : '+') + mmss(sk.ms) + ' → ' + clock(to) + '</span>' : '') +
      '<b style="left:' + pc(to) + '%"></b></div><span class="tm r">' + clock(dur) + '</span></div>';
  }
  return h + '<div class="ctl" dir="ltr">' + icons + '<span class="sp"></span>' + texts + '</div>';
}
function barShown() { return !$('osd').classList.contains('hidden'); }
// auto: shown on its own (new channel or film). It only informs: keys act as if it were hidden, so Back still
// leaves at once. Opened with OK, Down or the mouse, it takes the remote.
function showBar(row, auto) {
  var p = S.playing, o = $('osd');
  if (!p) return;
  if (p.kind === 'vod') p.tracks = trackList().length > 1;
  var list = controls(p);
  if (!S.bar || !barShown() || (S.bar.auto && !auto)) S.bar = { a: p.kind === 'live' ? 'next' : 'pp', row: row || 'btns', auto: !!auto };
  if (list.indexOf(S.bar.a) < 0) S.bar.a = p.kind === 'live' ? 'next' : 'pp';
  morph(o, barHtml(p));
  o.classList.remove('hidden');
  clearInterval(osdTick);
  osdTick = setInterval(function () { if (S.playing === p && barShown()) morph(o, barHtml(p)); else clearInterval(osdTick); }, 1000);
  if (p.kind === 'live') loadEpg(p.ch).then(function () { if (S.playing === p && barShown()) morph(o, barHtml(p)); });
  hideBarLater();
}
function osd() { showBar(null, true); }
function hideBar() { clearTimeout(osdTimer); clearInterval(osdTick); $('osd').classList.add('hidden'); S.bar = null; }
function hideBarLater() {
  clearTimeout(osdTimer);
  osdTimer = setTimeout(function () {
    if (S.playing && S.playing.kind === 'vod' && P.paused()) return hideBarLater();  // paused: keep the controls up
    hideBar();
  }, 5000);
}
function act(a, auto) {
  var p = S.playing;
  if (!p) return;
  if (a === 'pp') P.toggle();
  else if (a === 'rw' || a === 'ff') nudge(a === 'ff' ? 1 : -1);
  else if (a === 'stop') { if (p.kind === 'vod') return stopVod(); stopLive(); return leaveFull(); }
  else if (a === 'tracks') return openTracks();
  else if (a === 'fav') toggleFav(p.ch);
  else if (p.kind === 'live') return zap(a === 'next' ? 1 : -1);
  else {
    var r = p.rec, e = r.eps, nx = (a === 'next' ? L.nextEpisode : L.prevEpisode)(e.by, e.seasons, r.season, r.ep.id);
    if (nx) { savePos(); return playEpisode(e, nx.season, nx.ep, epResume(e, nx.ep)); }
  }
  showBar(null, auto);
  setTimeout(function () { if (S.playing === p && barShown()) showBar(null, auto); }, 400);  // the play/pause icon and time settle
}

// ---------- audio and subtitle tracks (movies and episodes) ----------
function trackList() {
  var audio = [], text = [];
  if (TV) {
    var info = [], cur = {};
    try { info = webapis.avplay.getTotalTrackInfo() || []; } catch (e) { /* not prepared */ }
    try { (webapis.avplay.getCurrentStreamInfo() || []).forEach(function (x) { cur[x.type] = x.index; }); } catch (e) { /* idem */ }
    info.forEach(function (x) {
      if (x.type === 'AUDIO') audio.push({ type: 'AUDIO', id: x.index, lang: L.trackLang(x.extra_info), on: cur.AUDIO === x.index });
      if (x.type === 'TEXT') text.push({ type: 'TEXT', id: x.index, lang: L.trackLang(x.extra_info), on: P.subs === x.index });
    });
  } else if (P.hls) {
    P.hls.audioTracks.forEach(function (x, i) { audio.push({ type: 'AUDIO', id: i, lang: x.lang, name: x.name, on: P.hls.audioTrack === i }); });
    P.hls.subtitleTracks.forEach(function (x, i) { text.push({ type: 'TEXT', id: i, lang: x.lang, name: x.name, on: P.hls.subtitleTrack === i }); });
  }
  if (text.length) text.unshift({ type: 'TEXT', id: -1, off: true, on: !text.some(function (x) { return x.on; }) });
  if (audio.length < 2) audio = [];  // one audio track: nothing to choose
  return audio.concat(text);
}
function openTracks() {
  var list = trackList();
  if (!list.length) return msg(t('noTracks'), 2000);
  var on = list.map(function (x) { return x.on; }).indexOf(true);
  S.tracks = { list: list, i: on >= 0 ? on : 0 };
  hideBar();
  renderTracks();
}
function closeTracks() { S.tracks = null; $('tracks').classList.add('hidden'); }
function renderTracks() {
  var tr = S.tracks, h = '', last = '', seen = {};
  tr.list.forEach(function (x, i) {
    if (x.type !== last) { h += '<p class="h">' + t(x.type === 'AUDIO' ? 'audio' : 'subtitles') + '</p>'; last = x.type; }
    // the stream's own label when it has one ("English (Forced)"), else the language, else a number; repeats get numbered
    var name = x.off ? t('off') : (x.name && !/^[a-z]{2,3}$/i.test(x.name) ? x.name : L.langName(x.lang || x.name, S.lang)) || t('track') + ' ' + (i + 1);
    var key = x.type + name;
    seen[key] = (seen[key] || 0) + 1;
    if (seen[key] > 1) name += ' ' + seen[key];
    h += '<div data-i="' + i + '" class="row' + (i === tr.i ? ' focus' : x.on ? ' on' : '') + '"><span dir="auto">' + esc(name) + '</span></div>';
  });
  var box = $('tracks');
  morph(box, h);
  box.classList.remove('hidden');
  var f = box.querySelector('.focus');  // long lists scroll to keep the focused row on screen
  if (f && f.offsetTop + f.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = f.offsetTop + f.offsetHeight - box.clientHeight + 24;
  else if (f && f.offsetTop < box.scrollTop + 24) box.scrollTop = Math.max(0, f.offsetTop - 64);
}
function tracksKey(k) {
  var tr = S.tracks;
  if (k === 'UP') tr.i = Math.max(0, tr.i - 1);
  if (k === 'DOWN') tr.i = Math.min(tr.list.length - 1, tr.i + 1);
  if (k === 'BACK' || k === 'LEFT' || k === 'RIGHT') return closeTracks();
  if (k === 'OK') { setTrack(tr.list[tr.i]); return closeTracks(); }
  renderTracks();
}
function setTrack(x) {
  try {
    if (TV) {
      var av = webapis.avplay;
      if (x.type === 'AUDIO') av.setSelectTrack('AUDIO', x.id);
      else if (x.id < 0) { av.setSilentSubtitle(true); P.subs = -1; showSub(''); }
      else { av.setSelectTrack('TEXT', x.id); av.setSilentSubtitle(false); P.subs = x.id; }
    } else if (P.hls) {
      if (x.type === 'AUDIO') P.hls.audioTrack = x.id; else P.hls.subtitleTrack = x.id;  // -1 = off
    }
  } catch (e) { msg(t('noTracks'), 2000); }
}
var subTimer;
function showSub(text, ms) {
  clearTimeout(subTimer);
  $('sub').textContent = String(text || '').replace(/<[^>]*>/g, '');
  if (text) subTimer = setTimeout(function () { $('sub').textContent = ''; }, +ms || 4000);
}

// number keys: type a channel number, jump after 1.5 s
var numTimer;
function digit(n) {
  if (S.full && S.playing && S.playing.kind === 'vod') return;
  if (!S.numBuf && n === 0) { var pc = prevChannel(); if (pc) jumpTo(pc); return; }  // 0 alone: back to the last channel
  S.numBuf = (S.numBuf + n).slice(-4);
  $('num').textContent = S.numBuf;
  $('num').classList.remove('hidden');
  clearTimeout(numTimer);
  numTimer = setTimeout(numDone, 1500);
}
function numDone(cancel) {
  clearTimeout(numTimer);
  var n = S.numBuf;
  S.numBuf = '';
  $('num').classList.add('hidden');
  if (!cancel) jumpTo(S.byNum[+n]);
}
function prevChannel() {
  var p = S.playing, cur = p && p.kind === 'live' ? p.ch.stream_id : REC.live[0];
  return S.byId[REC.live[0] === cur ? REC.live[1] : REC.live[0]];
}
function jumpTo(ch) {
  if (!ch) return msg(t('noChannel'), 2000);
  var l = S.lv, i = S.tab === 0 && l.mode === 'ch' ? l.list.indexOf(ch) : -1;
  S.tab = 0;
  if (i < 0) { openLiveGroup(G_ALL); i = S.live.indexOf(ch); }
  l.i = i;
  goFull();
}

// ---------- EPG ----------
function loadEpg(ch) {
  var c = S.epg[ch.stream_id];
  if (!ch.epg_channel_id) {  // provider has no guide for this channel: don't ask
    if (!c) S.epg[ch.stream_id] = { t: Date.now(), rows: [] };
    return Promise.resolve([]);
  }
  if (c && (c.loading || Date.now() - c.t < 300000)) return c.loading || Promise.resolve(c.rows);
  var pr = get('get_short_epg', { stream_id: ch.stream_id, limit: 2 }).then(function (d) {
    return (d.epg_listings || []).map(function (x) {
      return { title: L.b64(x.title), start: +x.start_timestamp || 0, stop: +x.stop_timestamp || 0,
        s: String(x.start || '').slice(11, 16), e: String(x.end || '').slice(11, 16) };
    });
  }).catch(function () { return null; }).then(function (rows) {
    S.epg[ch.stream_id] = { t: rows ? Date.now() : Date.now() - 270000, rows: rows || [] };  // a failed lookup retries after 30 s
    rows = rows || [];
    return rows;
  });
  S.epg[ch.stream_id] = { t: 0, rows: [], loading: pr };
  return pr;
}
var epgTimer;
function epgVisible(list) {
  clearTimeout(epgTimer);
  epgTimer = setTimeout(function () {
    var todo = list.filter(function (c) { var e = S.epg[c.stream_id]; return !e || (!e.loading && Date.now() - e.t > 300000); });
    if (!todo.length) return;
    Promise.all(todo.map(loadEpg)).then(function () { if (S.tab === 0 && !S.full) render(); });
  }, 350);
}
function epgNow(c) {
  var e = S.epg[c.stream_id], now = Date.now() / 1000;
  if (!e || !e.rows.length) return null;
  var r = e.rows.filter(function (x) { return x.start <= now && now < x.stop; })[0] || e.rows[0];
  return { title: r.title, pct: L.progress(r.start, r.stop, now) };
}
function epgBlock(c) {
  var e = S.epg[c.stream_id];
  if (!e || e.loading) return '<p>…</p>';
  if (!e.rows.length) return '<p>' + t('noGuide') + '</p>';
  var now = Date.now() / 1000, r0 = e.rows[0], r1 = e.rows[1];
  var span = function (r) { return r.start ? hm(r.start) + '–' + hm(r.stop) : r.s + '–' + r.e; };
  return '<div class="prow"><span class="t" dir="ltr">' + span(r0) + '</span><span dir="auto">' + esc(r0.title) + '</span></div>' +
    '<div class="bar"><i style="width:' + L.progress(r0.start, r0.stop, now) + '%"></i></div>' +
    (r1 ? '<div class="prow next"><span class="t" dir="ltr">' + (r1.start ? hm(r1.start) : r1.s) + '</span><span dir="auto">' + esc(r1.title) + '</span></div>' : '');
}

// ---------- live lists ----------
function liveGroups() {
  var count = {};
  S.live.forEach(function (c) { count[c.category_id] = (count[c.category_id] || 0) + 1; });
  return [{ kind: 'recent' }, { kind: 'favs' }, { kind: 'all', n: S.live.length }].concat(S.liveCats.map(function (c) {
    return { kind: 'cat', id: String(c.category_id), name: c.category_name, n: count[c.category_id] || 0 };
  }));
}
function groupName(g) { return g.kind === 'recent' ? t('recent') : g.kind === 'favs' ? t('fav') : g.kind === 'all' ? t('all') : g.name; }
function openLiveGroup(gi) {
  var l = S.lv, g = l.groups[gi];
  l.gi = gi; l.mode = 'ch'; l.q = ''; l.before = null; $('search').value = '';
  var ids = function (a) { return a.map(function (id) { return S.byId[id]; }).filter(Boolean); };
  l.list = g.kind === 'recent' ? ids(REC.live) : g.kind === 'favs' ? ids(S.favs)
    : g.kind === 'all' ? S.live : S.live.filter(function (c) { return String(c.category_id) === g.id; });
  l.title = groupName(g);
  var p = S.playing, at = p && p.kind === 'live' ? l.list.indexOf(p.ch) : -1;
  l.i = at >= 0 ? at : 0;
  if (S.tab === 0) S.zone = l.list.length ? 'items' : 'groups';
  schedulePreview();
  render();
}
function isFav(c) { return S.favs.indexOf(c.stream_id) >= 0; }
function toggleFav(c) {
  var i = S.favs.indexOf(c.stream_id);
  if (i >= 0) S.favs.splice(i, 1); else S.favs.push(c.stream_id);
  store('favs', S.favs);
  msg(i >= 0 ? t('removed') : t('added'), 1500);
}
function openCatchup(ch) {
  msg(t('loading'));
  var still = navToken();
  get('get_simple_data_table', { stream_id: ch.stream_id }).then(function (d) {
    if (!still() || focusedCh() !== ch) return msg();
    var days = S.lang === 'ar' ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var items = (d.epg_listings || []).filter(function (x) { return +x.has_archive === 1; }).reverse().map(function (x) {
      var st = +x.start_timestamp;
      return { name: L.b64(x.title), when: days[new Date(st * 1000).getDay()] + ' ' + hm(st), start: x.start,
        minutes: Math.round((+x.stop_timestamp - st) / 60), sid: ch.stream_id, ch: ch };
    });
    if (!items.length) return msg(t('noCatchup'), 3000);
    msg();
    var l = S.lv;
    if (!l.before) l.before = { list: l.list, i: l.i, title: l.title };
    l.mode = 'catchup'; l.list = items; l.i = 0; l.title = ch.name + ' · ' + t('catchup');
    S.zone = 'items';
    render();
  }).catch(function (e) { msg(t('loadFail') + ': ' + e.message, 4000); });
}
function restoreLive() {
  var l = S.lv, b = l.before;
  if (!b) return;
  l.list = b.list; l.i = b.i; l.title = b.title; l.mode = 'ch'; l.before = null; l.q = ''; $('search').value = '';
  schedulePreview();
}

// ---------- movies and series ----------
function slim(kind, r) {
  return (Array.isArray(r) ? r : []).map(function (x) {
    return kind === 'vod'
      ? { stream_id: x.stream_id, name: x.name, k: L.norm(x.name), icon: x.stream_icon, rating: x.rating, ext: x.container_extension }
      : { series_id: x.series_id, name: x.name, k: L.norm(x.name), icon: x.cover, plot: x.plot, genre: x.genre, year: String(x.releaseDate || x.year || '').slice(0, 4),
        rating: x.rating, backdrop: L.firstUrl(x.backdrop_path) };
  });
}
function loadCats(v) {
  v.cats = [];
  get(v.kind === 'vod' ? 'get_vod_categories' : 'get_series_categories').then(function (r) {
    v.cats = [{ id: '__recent' }].concat((Array.isArray(r) ? r : []).map(function (c) { return { id: c.category_id, name: c.category_name }; }));
    openCat(v, recentOf(v).length || v.cats.length < 2 ? 0 : 1);
  }).catch(function (e) { v.cats = null; msg(t('loadFail') + ': ' + e.message, 4000); });
}
function recentOf(v) { return v.kind === 'vod' ? REC.vod : REC.series; }
function openCat(v, ci) {
  v.ci = ci;
  clearTimeout(v.timer);
  if (v.cats[ci].id === '__recent') { v.items = recentOf(v).slice(); v.i = 0; scheduleInfo(); return render(); }
  v.items = []; v.i = 0;  // never show, or play from, the previous category's posters under this chip
  v.timer = setTimeout(function () {
    var still = navToken(), cat = v.cats[ci];
    get(v.kind === 'vod' ? 'get_vod_streams' : 'get_series', { category_id: cat.id }).then(function (r) {
      if (v.ci !== ci || v.q) return;
      v.items = slim(v.kind, r); v.i = 0;  // right for this chip even if the user went elsewhere meanwhile
      if (!still()) return;
      scheduleInfo();
      render();
    }).catch(function (e) { msg(t('loadFail') + ': ' + e.message, 4000); });
  }, 350);
  render();
}
var infoTimer;
function scheduleInfo() {
  var v = V();
  clearTimeout(infoTimer);
  if (!v || v.kind !== 'vod' || v.eps) return;
  var it = v.items[v.i];
  if (!it || S.vinfo[it.stream_id]) return;
  infoTimer = setTimeout(function () {
    get('get_vod_info', { vod_id: it.stream_id }).then(function (d) {
      var i = d && d.info ? d.info : {};
      S.vinfo[it.stream_id] = { plot: i.plot || i.description || '', genre: i.genre || '', rating: i.rating || it.rating,
        year: String(i.releasedate || i.release_date || i.year || '').slice(0, 4), runtime: L.runtime(i),
        backdrop: L.firstUrl(i.backdrop_path), cover: i.cover_big || '' };
      if (V() === v && v.items[v.i] === it && !S.full) render();
    }).catch(function () { S.vinfo[it.stream_id] = { rating: it.rating }; });
  }, 350);
}
function openEpisodes(v, s) {
  msg(t('loading'));
  var still = navToken();
  get('get_series_info', { series_id: s.series_id }).then(function (d) {
    msg();
    if (!still() || V() !== v || v.items[v.i] !== s || v.eps || S.zone !== 'items') return;
    var all = d.episodes || {}, by = {}, seasons = [];
    Object.keys(all).forEach(function (k) {
      (all[k] || []).forEach(function (e) {
        var sn = String(e.season || k);
        if (!by[sn]) { by[sn] = []; seasons.push(sn); }
        by[sn].push({ id: e.id, n: +e.episode_num || 0, name: e.title || '', ext: e.container_extension || 'mp4',
          icon: e.info && (e.info.movie_image || e.info.cover_big) || '' });
      });
    });
    seasons.sort(function (a, b) { return a - b; });
    seasons.forEach(function (sn) { by[sn].sort(function (a, b) { return a.n - b.n; }); });
    if (!seasons.length) return msg(t('noEpisodes'), 3000);
    v.eps = { series: s, seasons: seasons, by: by, si: 0, i: 0 };
    var last = findRec(REC.series, 'series_id', s.series_id);
    if (last && last.ep) {
      var si = seasons.indexOf(String(last.ep.season));
      if (si >= 0) { v.eps.si = si; by[seasons[si]].forEach(function (x, i) { if (String(x.id) === String(last.ep.id)) v.eps.i = i; }); }
    }
    S.zone = 'items';
    render();
  }).catch(function (e) { msg(t('loadFail') + ': ' + e.message, 4000); });
}

// ---------- search (inside each tab) ----------
function onSearch(value) {
  var q = L.norm(value);
  if (S.tab === 0) {
    var l = S.lv;
    if (!q) { restoreLive(); return render(); }
    if (!l.before) l.before = { list: l.mode === 'ch' ? l.list : l.before.list, i: l.i, title: l.title };
    l.mode = 'ch'; l.q = value;
    l.list = S.live.filter(function (c) { return c._k.indexOf(q) >= 0; }).slice(0, 1000);
    l.i = 0; l.title = t('results')(l.list.length);
    return render();
  }
  var v = V();
  if (!v) return;
  if (!q) {
    if (v.before) { v.items = v.before.items; v.i = v.before.i; v.before = null; }
    v.q = '';
    if (!v.items.length && v.cats && v.cats.length) return openCat(v, v.ci);  // the category never arrived: ask again
    return render();
  }
  if (!v.before) v.before = { items: v.items, i: v.i };
  v.q = value; v.eps = null;
  var run = function () {
    if (v.q !== value) return;
    v.items = v.all.filter(function (x) { return x.k.indexOf(q) >= 0; }).slice(0, 300);
    v.i = 0;
    scheduleInfo();
    render();
  };
  if (v.all) return run();
  if (!v.allP) {
    msg(t('catalogue'));
    v.allP = get(v.kind === 'vod' ? 'get_vod_streams' : 'get_series').then(function (r) { msg(); v.all = slim(v.kind, r); })
      .catch(function (e) { v.allP = null; msg(t('loadFail') + ': ' + e.message, 4000); throw e; });
  }
  v.allP.then(run, function () {});
}
var searchTimer;
$('search').addEventListener('input', function () {
  var val = this.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () { onSearch(val); }, 200);
});
$('search').addEventListener('focus', function () { if (S.zone !== 'search') { S.zone = 'search'; render(); } });  // clicked
$('search').addEventListener('blur', function () { if (S.zone === 'search') { S.zone = contentZone(); schedulePreview(); render(); } });
function contentZone() {
  if (S.tab === 0) return S.lv.list.length ? 'items' : 'groups';
  if (S.tab === 3) return 'set';
  return V().items.length || V().eps ? 'items' : 'cats';
}
function focusSearch() { S.zone = 'search'; render(); $('search').focus(); }

// ---------- render ----------
var tagI = function (html, i) { return html.replace(/^<(\w+)/, '<$1 data-i="' + i + '"'); };  // index for mouse clicks
function rows(list, focus, active, fn, max) {
  var start = L.windowStart(focus, list.length, max), h = '';
  for (var i = start; i < Math.min(list.length, start + max); i++) h += tagI(fn(list[i], i === focus && active, i === focus), i);
  return h;
}
function chRow(c, focus) {
  var e = epgNow(c);
  return '<div class="ch' + (focus ? ' focus' : '') + '"><span class="logo">' + esc(initials(c.name)) + img(c.stream_icon) + '</span>' +
    '<span class="num">' + esc(c.num || '') + '</span><span class="meta"><span class="name" dir="auto">' + esc(c.name) + '</span>' +
    '<span class="now">' + (e ? '<span class="bar"><i style="width:' + e.pct + '%"></i></span><span dir="auto">' + esc(e.title) + '</span>' : '') +
    '</span></span>' + (isFav(c) ? '<span class="fav">★</span>' : '') + '</div>';
}
function catchRow(x, focus) {
  return '<div class="ch' + (focus ? ' focus' : '') + '"><span class="t" dir="ltr">' + esc(x.when) + '</span><span class="meta"><span class="name" dir="auto">' +
    esc(x.name) + '</span></span></div>';
}
function liveCard() {
  var l = S.lv, c = l.mode === 'ch' ? l.list[l.i] : l.list.length && l.list[l.i].ch;
  if (!c) return '';
  var on = S.playing && S.playing.kind === 'live' && S.playing.ch === c && P.ok;
  var h = '<div class="card"><div class="live' + (on ? '' : ' off') + '"><i></i>' + t('onair') + '</div><h3><span class="n">' + esc(c.num || '') +
    '</span><span dir="auto">' + esc(c.name) + '</span></h3>' + epgBlock(c);
  if (S.zone === 'opts') {
    h += '<div class="opts">' + liveOpts(c).map(function (b, i) { return '<div data-i="' + i + '" class="btn' + (i === S.oi ? ' focus' : '') + '">' + b.label + '</div>'; }).join('') + '</div>';
  }
  return h + '</div>';
}
function liveOpts(c) {
  var o = [{ k: 'fav', label: isFav(c) ? t('delFav') : t('addFav') }];
  if (+c.tv_archive === 1) o.push({ k: 'catchup', label: t('catchup') });
  return o;
}
function renderLive() {
  var l = S.lv, c = focusedCh();
  var h = '<div class="col groups">' + rows(l.groups, l.gi, S.zone === 'groups', function (g, f, cur) {
    return '<div class="row' + (f ? ' focus' : cur ? ' on' : '') + '"><span dir="auto">' + esc(groupName(g)) + '</span>' +
      (g.n != null ? '<span class="n">' + g.n + '</span>' : '') + '</div>';
  }, GROWS) + '</div>';
  var title = l.mode === 'catchup' ? l.title : l.q ? t('results')(l.list.length) : groupName(l.groups[l.gi]);
  h += '<div class="col channels"><div class="ltitle"><span dir="auto">' + esc(title) + '</span>' + (l.list.length ? '<b>' + (l.i + 1) + ' / ' + l.list.length + '</b>' : '') + '</div>';
  h += l.list.length ? rows(l.list, l.i, S.zone === 'items' || S.zone === 'opts', l.mode === 'ch' ? chRow : catchRow, ROWS) : '<div class="empty">' + t('nothing') + '</div>';
  h += '</div>' + liveCard();
  var waiting = c && !P.failed && (pvTimer || (S.playing && S.playing.ch === c && !P.ok));
  if (waiting) h += '<div class="waiting"><span class="spin"></span>' + t('starting') + '</div>';
  if (l.mode === 'ch') { var s = L.windowStart(l.i, l.list.length, ROWS); epgVisible(l.list.slice(s, s + ROWS)); }
  return h;
}
function pbar(r) { return r && r.dur && L.resumeAt(r.pos, r.dur) ? '<span class="pbar"><i style="width:' + Math.round(r.pos * 100 / r.dur) + '%"></i></span>' : ''; }
function poster(x, focus) {
  var r = x.stream_id != null ? findRec(REC.vod, 'stream_id', x.stream_id) : findRec(REC.series, 'series_id', x.series_id);
  return '<div class="poster' + (focus ? ' focus' : '') + '"><b dir="auto">' + esc(x.name) + '</b>' + img(x.icon) + pbar(r && (r.ep || r)) + '</div>';
}
function epCard(x, focus) {
  var r = V().eps && findRec(REC.series, 'series_id', V().eps.series.series_id), own = findRec(REC.eps, 'id', x.id);
  return '<div class="poster ep' + (focus ? ' focus' : '') + '">' + img(x.icon) + '<span class="num">' + t('ep') + x.n + '</span><b dir="auto">' + esc(x.name) + '</b>' +
    pbar(own || (r && r.ep && String(r.ep.id) === String(x.id) ? r.ep : null)) + '</div>';
}
function hero(title, meta, plot) {
  return '<div class="hero"><h1 dir="auto">' + esc(title) + '</h1><div class="metarow">' + meta + '</div>' +
    (plot ? '<p class="plot" dir="auto">' + esc(plot) + '</p>' : '') + '</div>';
}
// GRID_ROWS rows of `cols`, scrolled so the focused row stays visible.
function grid(list, focus, active, fn, cols, cls) {
  var r0 = L.windowStart(Math.floor(focus / cols), Math.ceil(list.length / cols), GRID_ROWS), h = '<div class="grid' + (cls ? ' ' + cls : '') + '">';
  for (var i = r0 * cols; i < Math.min(list.length, (r0 + GRID_ROWS) * cols); i++) h += tagI(fn(list[i], i === focus && active, i === focus), i);
  return h + '</div>';
}
function metaHtml(year, rating, genre, runtime) {
  return (year ? '<span class="m">' + esc(year) + '</span>' : '') + (rating && +rating ? '<span class="m">' + esc((+rating).toFixed(1)) + '/10</span>' : '') +
    (genre ? '<span dir="auto">' + esc(String(genre).split(',').slice(0, 2).join(',')) + '</span>' : '') + (runtime ? '<span class="m">' + esc(runtime) + '</span>' : '');
}
function renderVod() {
  var v = V(), h = '', zi = S.zone === 'items', zc = S.zone === 'cats';
  if (v.eps) {
    var e = v.eps, s = e.series, list = e.by[e.seasons[e.si]], ep = list[e.i];
    setBg(s.backdrop || null);
    if (!S.bgUrl) h += keyart(s.icon);
    h += hero(s.name, metaHtml(s.year, s.rating, s.genre, '') + '<span>' + t('season') + ' ' + esc(e.seasons[e.si]) + ' · ' + t('ep') + ep.n + '</span>',
      ep.name || s.plot);
    h += '<div class="cats">' + rows(e.seasons, e.si, zc, function (sn, f, cur) {
      return '<span class="chip' + (f ? ' focus' : cur ? ' on' : '') + '">' + t('season') + ' ' + esc(sn) + '</span>';
    }, CHIPS) + '</div>';
    return h + grid(list, e.i, zi, epCard, EPCOLS, 'eps');
  }
  var it = v.items[v.i];
  if (it) {
    if (v.kind === 'vod') {
      var known = S.vinfo[it.stream_id], inf = known || {};
      setBg(inf.backdrop || null);               // until the details arrive: plain background, never a stretched poster
      if (known && !S.bgUrl) h += keyart(inf.cover || it.icon);
      h += hero(it.name, metaHtml(inf.year, inf.rating || it.rating, inf.genre, inf.runtime), inf.plot);
    } else {
      setBg(it.backdrop || null);
      if (!S.bgUrl) h += keyart(it.icon);
      h += hero(it.name, metaHtml(it.year, it.rating, it.genre, ''), it.plot);
    }
  } else setBg(null);
  h += '<div class="cats">' + (v.q ? '<span class="chip on">' + t('results')(v.items.length) + '</span>'
    : !v.cats || !v.cats.length ? '<span class="chip">' + t('loading') + '</span>'
    : rows(v.cats, v.ci, zc, function (c, f, cur) { return '<span class="chip' + (f ? ' focus' : cur ? ' on' : '') + '" dir="auto">' + esc(c.id === '__recent' ? t('recent') : c.name) + '</span>'; }, CHIPS)) + '</div>';
  if (v.items.length) h += grid(v.items, v.i, zi, poster, COLS);
  return h;
}
function settingsRows() {
  return [{ k: 'lang', label: t('language'), val: t('langName') }, { k: 'account', label: t('account') },
    { k: 'login', label: t('changeLogin') }, { k: 'reload', label: t('reload') }];
}
function renderSettings() {
  var u = S.info || {};
  var h = '<div class="col groups" style="width:520px">' + rows(settingsRows(), S.si, S.zone === 'set', function (r, f) {
    return '<div class="row' + (f ? ' focus' : '') + '"><span>' + r.label + '</span>' + (r.val ? '<span class="n">' + r.val + '</span>' : '') + '</div>';
  }, 8) + '</div>';
  return h + '<div class="card top"><h3>' + t('account') + '</h3>' +
    '<p>' + t('user') + ': <span dir="ltr">' + esc(u.username) + '</span></p><p>' + t('status') + ': ' + esc(u.status) + '</p>' +
    '<p>' + t('expires') + ': <span dir="ltr">' + (+u.exp_date ? new Date(u.exp_date * 1000).toLocaleDateString() : t('never')) + '</span></p>' +
    '<p>' + t('connections') + ': ' + esc(u.max_connections) + '</p><p>' + t('server') + ': <span dir="ltr">' + esc(S.acc && S.acc.server) + '</span></p></div>';
}
function hintsHtml() {
  var key = function (k, label, name) { return '<span data-k="' + name + '"><span class="key">' + k + '</span>' + label + '</span>'; };
  var fwd = S.lang === 'ar' ? '◀' : '▶';
  if (S.tab === 0) return S.lv.mode === 'catchup' ? key('OK', t('play'), 'OK') + key('↩', t('back'), 'BACK')
    : key('OK', t('full'), 'OK') + key(fwd, t('options'), S.lang === 'ar' ? 'LEFT' : 'RIGHT') + key('CH', t('page'), 'CHDN');
  if (S.tab === 3) return key('OK', t('select'), 'OK');
  var v = V();
  if (v.eps) return key('OK', t('play'), 'OK') + key('↩', t('back'), 'BACK');
  return key('OK', v.kind === 'vod' ? t('play') : t('episodes'), 'OK') + key('▲', t('categories'), 'UP');
}
// Update `el` to match `html`, keeping nodes that did not change: images don't reload, CSS transitions run and a
// click lands on the node it was aimed at. Children with data-i are matched by it, so scrolled rows keep their logos.
var tpl = document.createElement('template');
function morph(el, html) { tpl.innerHTML = html; sync(el, tpl.content); }
function sync(a, b) {
  var keyed = {}, kids = a.childNodes, nb = Array.prototype.slice.call(b.childNodes), i, x, y, k;
  for (i = 0; i < kids.length; i++) { x = kids[i]; if (x.nodeType === 1 && x.hasAttribute('data-i')) keyed[x.getAttribute('data-i')] = x; }
  for (i = 0; i < nb.length; i++) {
    y = nb[i]; x = kids[i];
    k = y.nodeType === 1 ? y.getAttribute('data-i') : null;
    if (k !== null && keyed[k] && keyed[k] !== x && keyed[k].nodeName === y.nodeName) { a.insertBefore(keyed[k], x || null); x = keyed[k]; }
    if (x && x.nodeType === 1 && x.hasAttribute('data-i')) delete keyed[x.getAttribute('data-i')];
    if (!x) a.appendChild(y);
    else if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) a.replaceChild(y, x);
    else if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
    else { attrs(x, y); sync(x, y); }
  }
  while (kids.length > nb.length) a.removeChild(a.lastChild);
}
function attrs(x, y) {
  var i, n;
  for (i = x.attributes.length - 1; i >= 0; i--) { n = x.attributes[i].name; if (!y.hasAttribute(n)) x.removeAttribute(n); }
  for (i = 0; i < y.attributes.length; i++) { n = y.attributes[i]; if (x.getAttribute(n.name) !== n.value) x.setAttribute(n.name, n.value); }
}
// The chip strip is windowed by count, so long names can push the focused chip out: scroll it back in.
function chipInView() {
  var f = document.querySelector('#screen .cats .focus') || document.querySelector('#screen .cats .on');
  if (!f) return;
  var box = f.parentNode, a = box.getBoundingClientRect(), b = f.getBoundingClientRect(), z = box.clientWidth / (a.width || 1);
  if (b.right > a.right) box.scrollLeft += (b.right - a.right) * z;      // deltas work in every RTL scrollLeft model
  else if (b.left < a.left) box.scrollLeft -= (a.left - b.left) * z;
}
function render() {
  if (S.zone === 'login' || S.full) return;
  morph($('tabs'), TABS.map(function (k, i) {
    return '<span data-i="' + i + '" class="tab' + (i === S.tab ? ' on' : '') + (S.zone === 'tabs' && S.ti === i ? ' cur' : '') + '">' + t(k) + '</span>';
  }).join(''));
  var sb = $('sbox');
  sb.style.visibility = S.tab === 3 ? 'hidden' : '';
  sb.className = (S.zone === 'tabs' && S.ti === 4 ? 'cur' : '') + (S.zone === 'search' ? ' active' : '');
  $('search').placeholder = t(['sLive', 'sMovies', 'sSeries'][S.tab] || 'sLive');
  if (S.tab === 0) { $('bg').className = 'clear'; setBg(null); $('scrim').className = 'live'; morph($('screen'), renderLive()); }
  else if (S.tab === 3) { $('bg').className = ''; setBg(null); $('scrim').className = 'plain'; morph($('screen'), renderSettings()); }
  else { $('bg').className = ''; $('scrim').className = 'hero'; morph($('screen'), renderVod()); chipInView(); }
  morph($('hints'), hintsHtml());
}
setInterval(function () { $('clock').textContent = hm(Date.now() / 1000); }, 10000);
$('clock').textContent = hm(Date.now() / 1000);

// ---------- language ----------
function applyLang() {
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = S.lang;
  Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = t(el.getAttribute('data-t')); });
  Array.prototype.forEach.call(document.querySelectorAll('#lng span'), function (el) { el.classList.toggle('on', el.getAttribute('data-l') === S.lang); });
}
function setLang(l) {
  S.lang = l; store('lang', l);
  applyLang();
  if (S.zone === 'login') loginRender(); else render();
}

// ---------- login ----------
var LOGIN = ['lng', 'srv', 'usr', 'pwd', 'go'];
function showLogin(err, typed) {
  stopLive(); P.stop(); S.playing = null; S.full = false;
  document.body.className = '';
  $('ui').classList.add('hidden');
  $('bg').className = ''; setBg(null); $('scrim').className = 'plain';
  $('login').classList.remove('hidden');
  var a = typed || S.acc || store('acc') || {};
  $('srv').value = a.server || '';
  $('usr').value = a.user || '';
  $('pwd').value = a.pass || '';
  $('lerr').textContent = err || '';
  S.zone = 'login';
  S.li = a.server ? 4 : 1;
  loginRender();
}
function loginRender() {
  LOGIN.forEach(function (id, i) { $(id).classList.toggle('focus', i === S.li); });
}
function submitLogin() {
  var acc = { server: L.normServer($('srv').value), user: $('usr').value.trim(), pass: $('pwd').value };
  if (!$('srv').value.trim() || !acc.user || !acc.pass) { $('lerr').textContent = t('fill'); return; }
  connect(acc);
}
function loginKey(k) {
  if (k === 'UP') S.li = Math.max(0, S.li - 1);
  else if (k === 'DOWN') S.li = Math.min(4, S.li + 1);
  else if (S.li === 0 && (k === 'LEFT' || k === 'RIGHT' || k === 'OK')) return setLang(S.lang === 'ar' ? 'en' : 'ar');
  else if (k === 'OK') { if (S.li === 4) return submitLogin(); $(LOGIN[S.li]).focus(); }
  else if (k === 'BACK') {
    if (S.live.length) { $('login').classList.add('hidden'); $('ui').classList.remove('hidden'); S.zone = 'tabs'; S.ti = S.tab; return render(); }
    return exitApp();
  }
  loginRender();
}

function connect(acc, tries) {
  $('lerr').textContent = '';
  msg(t('loading'));
  return get('', {}, acc).then(function (d) {
    if (!d || !d.user_info || String(d.user_info.auth) !== '1') throw new Error(t('wrongLogin'));
    S.acc = acc;
    S.info = d.user_info;
    var f = S.info.allowed_output_formats || [];
    S.ext = !TV || !f.length || f.indexOf('m3u8') >= 0 ? 'm3u8' : 'ts';
    store('acc', acc);
    return Promise.all([get('get_live_categories'), get('get_live_streams')]);
  }).then(function (r) {
    S.liveCats = Array.isArray(r[0]) ? r[0] : [];
    S.live = Array.isArray(r[1]) ? r[1] : [];
    S.byId = {}; S.byNum = {};
    S.live.forEach(function (c) { S.byId[c.stream_id] = c; c._k = L.norm(c.name); if (c.num) S.byNum[+c.num] = c; });
    S.vd = [mkV('vod'), mkV('series')]; S.vinfo = {}; S.epg = {};
    S.lv.groups = liveGroups();
    $('login').classList.add('hidden');
    $('ui').classList.remove('hidden');
    msg();
    S.tab = 0;
    S.zone = 'items';
    var hasRecent = REC.live.some(function (id) { return S.byId[id]; });
    openLiveGroup(hasRecent ? G_RECENT : G_ALL);
    var last = S.live.indexOf(S.byId[store('last')]);
    if (!hasRecent && last >= 0) { S.lv.i = last; schedulePreview(); render(); }
  }).catch(function (e) {
    msg();
    var wrong = e.message === t('wrongLogin');
    if (!wrong && S.live.length && S.zone !== 'login') return msg(t('connectFail') + ': ' + e.message, 5000);  // reload failed: keep the lists
    if (!wrong && tries !== undefined && tries < 3) {  // start-up: the TV's Wi-Fi may still be coming up
      msg(t('reconnecting'));
      return setTimeout(function () { connect(acc, tries + 1); }, [3000, 6000, 12000][tries]);
    }
    showLogin(t('connectFail') + ': ' + e.message, acc);
  });
}

// ---------- keys per screen ----------
var backAt = 0;
function exitApp() {
  if (Date.now() - backAt < 2000) { if (TV) tizen.application.getCurrentApplication().exit(); else window.close(); return; }
  backAt = Date.now();
  msg(t('exit'), 2000);
}
function enterTab(i) {
  if (i !== S.tab) {
    if (S.tab === 0) stopLive();
    S.tab = i;
    $('search').value = i === 0 ? S.lv.q : i === 3 ? '' : V().q;
    if (i === 1 || i === 2) {
      var v = V();
      if (!v.cats) loadCats(v);
      else if (v.cats.length && !v.items.length && !v.q) openCat(v, v.ci);
      else scheduleInfo();
    }
  }
  S.zone = contentZone();
  schedulePreview();
  render();
}
function tabsKey(k) {
  var max = S.tab === 3 ? 3 : 4;
  if (k === 'LEFT') S.ti = Math.max(0, S.ti - 1);
  if (k === 'RIGHT') S.ti = Math.min(max, S.ti + 1);
  if (k === 'OK' || k === 'DOWN') return S.ti === 4 && k === 'OK' ? focusSearch() : enterTab(S.ti === 4 ? S.tab : S.ti);
  if (k === 'BACK') return exitApp();
  render();
}
function toTabs() { S.zone = 'tabs'; S.ti = S.tab; render(); }
function liveKey(k) {
  var l = S.lv, n = l.list.length;
  if (S.zone === 'groups') {
    if (k === 'UP') { if (l.gi > 0) l.gi--; else return toTabs(); }
    if (k === 'DOWN') l.gi = Math.min(l.gi + 1, l.groups.length - 1);
    if (k === 'CHUP') l.gi = Math.max(0, l.gi - GROWS);
    if (k === 'CHDN') l.gi = Math.min(l.groups.length - 1, l.gi + GROWS);
    if (k === 'OK' || k === 'RIGHT') return openLiveGroup(l.gi);
    if (k === 'BACK') return toTabs();
  } else if (S.zone === 'items') {
    if (k === 'UP') { if (l.i > 0) l.i--; else return toTabs(); }
    if (k === 'DOWN') l.i = Math.min(l.i + 1, n - 1);
    if (k === 'CHUP') l.i = Math.max(0, l.i - ROWS);
    if (k === 'CHDN') l.i = Math.min(n - 1, l.i + ROWS);
    if (k === 'LEFT') S.zone = 'groups';
    if (k === 'RIGHT' && l.mode === 'ch') { S.zone = 'opts'; S.oi = 0; }
    if (k === 'OK') {
      if (l.mode === 'ch') return goFull();
      var x = l.list[l.i];
      return playVod(L.timeshiftUrl(S.acc, x.sid, x.start, x.minutes), x.ch.name + ' · ' + x.name);
    }
    if (k === 'BACK') { if (l.before) restoreLive(); else S.zone = 'groups'; }
    schedulePreview();
  } else if (S.zone === 'opts') {
    var c = focusedCh(), o = liveOpts(c);
    if (k === 'UP') S.oi = Math.max(0, S.oi - 1);
    if (k === 'DOWN') S.oi = Math.min(o.length - 1, S.oi + 1);
    if (k === 'LEFT' || k === 'BACK') S.zone = 'items';
    if (k === 'OK') { if (o[S.oi].k === 'catchup') return openCatchup(c); toggleFav(c); }
  }
  render();
}
function vodKey(k) {
  var v = V(), e = v.eps;
  if (S.zone === 'cats') {
    if (k === 'LEFT' || k === 'RIGHT') {
      var d = k === 'RIGHT' ? 1 : -1;
      if (e) { e.si = Math.max(0, Math.min(e.seasons.length - 1, e.si + d)); e.i = 0; }
      else if (!v.q && v.cats && v.cats.length) return openCat(v, Math.max(0, Math.min(v.cats.length - 1, v.ci + d)));
    }
    if ((k === 'DOWN' || k === 'OK') && (e || v.items.length)) S.zone = 'items';
    if (k === 'UP') return toTabs();
    if (k === 'BACK') { if (e) { v.eps = null; S.zone = 'items'; } else if (v.q) { $('search').value = ''; onSearch(''); } else return toTabs(); }
  } else if (S.zone === 'items') {
    var list = e ? e.by[e.seasons[e.si]] : v.items, idx = e ? e.i : v.i, n = list.length, cols = e ? EPCOLS : COLS;
    if (k === 'LEFT') idx = Math.max(0, idx - 1);
    if (k === 'RIGHT') idx = Math.min(n - 1, idx + 1);
    if (k === 'DOWN' && Math.floor(idx / cols) < Math.floor((n - 1) / cols)) idx = Math.min(n - 1, idx + cols);
    if (k === 'UP') { if (idx >= cols) idx -= cols; else S.zone = 'cats'; }
    if (k === 'CHUP') idx = Math.max(0, idx - cols * GRID_ROWS);
    if (k === 'CHDN') idx = Math.min(n - 1, idx + cols * GRID_ROWS);
    if (e) e.i = idx; else { v.i = idx; scheduleInfo(); }
    if (k === 'OK') {
      var it = list[idx];
      if (e) return playEpisode(e, e.seasons[e.si], it, epResume(e, it));
      if (v.kind === 'vod') {
        var mr = findRec(REC.vod, 'stream_id', it.stream_id);
        return playVod(L.vodUrl(S.acc, it.stream_id, it.ext || 'mp4'), it.name, mr ? L.resumeAt(mr.pos, mr.dur) : 0, { type: 'vod', item: it });
      }
      return openEpisodes(v, it);
    }
    if (k === 'BACK') { if (e) v.eps = null; else if (v.q) { $('search').value = ''; return onSearch(''); } else S.zone = 'cats'; }
  }
  render();
}
function setKey(k) {
  var r = settingsRows();
  if (k === 'UP') { if (S.si > 0) S.si--; else return toTabs(); }
  if (k === 'DOWN') S.si = Math.min(r.length - 1, S.si + 1);
  if (k === 'BACK') return toTabs();
  if (k === 'OK') {
    var a = r[S.si].k;
    if (a === 'lang') return setLang(S.lang === 'ar' ? 'en' : 'ar');
    if (a === 'login') return showLogin('');
    if (a === 'reload') return connect(S.acc);
  }
  render();
}
function uiKey(k) {
  if (S.lang === 'ar' && (k === 'LEFT' || k === 'RIGHT')) k = k === 'LEFT' ? 'RIGHT' : 'LEFT';  // mirror navigation, not seeking
  if (S.zone === 'tabs') return tabsKey(k);
  if (S.tab === 0) return liveKey(k);
  if (S.tab === 3) return setKey(k);
  return vodKey(k);
}
function playerKey(k) {
  var p = S.playing;
  if (!p) return;
  if (S.tracks) return tracksKey(k);
  var vod = p.kind === 'vod', shown = barShown() && !S.bar.auto;
  // the remote's media and channel keys always do their own thing
  if (vod && (k === 'PLAYPAUSE' || k === 'PLAY' || k === 'PAUSE')) return act('pp', true);
  if (vod && (k === 'FF' || k === 'RW')) return act(k === 'FF' ? 'ff' : 'rw', true);
  if (k === 'STOP') return act('stop');
  if (k === 'INFO') return shown ? hideBar() : showBar();
  if (!vod && (k === 'CHUP' || k === 'CHDN')) return zap(k === 'CHUP' ? 1 : -1);
  if (!vod && k === 'OK' && P.failed) playLive(p.ch);  // a failed channel: OK tries again
  if (S.skip && k === 'BACK') { cancelSkip(); return showBar(null, true); }  // Back before the jump: never mind
  if (!shown) {
    if (k === 'BACK') return vod ? stopVod() : leaveFull();
    if (k === 'OK' || k === 'DOWN') return showBar();
    if (vod && (k === 'LEFT' || k === 'RIGHT')) { nudge(k === 'RIGHT' ? 1 : -1); return showBar(null, true); }
    if (k === 'UP') return vod ? showBar() : zap(1);
    return;
  }
  var b = S.bar, list = controls(p), i = list.indexOf(b.a);
  if (k === 'BACK') return hideBar();
  if (b.row === 'seek') {
    if (k === 'LEFT' || k === 'RIGHT') nudge(k === 'RIGHT' ? 1 : -1);
    if (k === 'OK') P.toggle();
    if (k === 'DOWN') b.row = 'btns';
  } else {
    if (k === 'LEFT' && i > 0) b.a = list[i - 1];
    if (k === 'RIGHT' && i < list.length - 1) b.a = list[i + 1];
    if (k === 'UP' && vod) b.row = 'seek';
    if (k === 'OK') return act(b.a);
  }
  showBar();
}
// Keys while an <input> has focus: only leave it on Enter/Done/Cancel/Up/Down/Esc/Back, let typing through.
function inputKey(e, el) {
  var c = e.keyCode, next = c === 13 || c === 65376 || c === 40, prev = c === 38;
  if (!(next || prev || c === 65385 || c === 27 || c === 10009)) return false;
  if (el.id === 'search') {
    var has = S.tab === 0 ? S.lv.list.length : V().items.length;
    S.zone = next && has ? 'items' : prev ? 'tabs' : contentZone();
    S.ti = S.tab === 3 ? S.tab : 4;
    el.blur();
    schedulePreview();
    render();
  } else {
    if (next) S.li = Math.min(4, S.li + 1);
    if (prev) S.li = Math.max(0, S.li - 1);
    el.blur();
    loginRender();
  }
  return true;
}
// Mouse (laptop window): the sign-in screen also takes clicks; a clicked field becomes the focused one.
$('lng').addEventListener('click', function (e) { var l = e.target.getAttribute('data-l'); if (l && l !== S.lang) setLang(l); });
$('go').addEventListener('click', submitLogin);
['srv', 'usr', 'pwd'].forEach(function (id) { $(id).addEventListener('focus', function () { S.li = LOGIN.indexOf(id); loginRender(); }); });
// Mouse (laptop window): a click focuses what it hits, and a click on the focused item, a tab, a group or a
// category acts as OK. Right-click or the mouse's back button is Back. The wheel moves through the list under the pointer.
var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
function mouseBack() { if (S.zone === 'login') return loginKey('BACK'); if (S.full) return playerKey('BACK'); uiKey('BACK'); }
document.addEventListener('contextmenu', function (e) { e.preventDefault(); if (e.target.tagName !== 'INPUT') mouseBack(); });
document.addEventListener('mouseup', function (e) { if (e.button === 3) mouseBack(); });
document.addEventListener('click', function (e) {
  if (S.zone === 'login' || !S.live.length) return;
  var el = e.target, k = el.closest('[data-k]'), tab = el.closest('.tab'), hit = el.closest('#screen [data-i]'), tr = el.closest('#tracks [data-i]');
  if (S.full) {
    if (tr) { S.tracks.i = +tr.getAttribute('data-i'); return tracksKey('OK'); }
    if (S.tracks) return closeTracks();
    var btn = el.closest('#osd [data-a]'), sk = el.closest('#osd .trk');
    if (btn) { S.bar = S.bar || {}; S.bar.a = btn.getAttribute('data-a'); S.bar.row = 'btns'; return act(S.bar.a); }
    if (sk) { var r = sk.getBoundingClientRect(); cancelSkip(); P.seekTo((e.clientX - r.left) / r.width * P.dur()); return showBar(); }
    if (el.closest('#osd')) return showBar();
    if (S.playing && S.playing.kind === 'vod') return act('pp');  // click on the picture: play/pause
    return barShown() ? hideBar() : showBar();
  }
  if (k) return uiKey(k.getAttribute('data-k'));
  if (tab) { S.ti = +tab.getAttribute('data-i'); return enterTab(S.ti); }
  if (el.closest('#sbox')) return S.tab === 3 || S.zone === 'search' ? null : focusSearch();
  if (!hit) return;
  var i = +hit.getAttribute('data-i'), box = hit.parentNode.classList;
  if (S.tab === 0) {
    var l = S.lv;
    if (box.contains('groups')) { S.zone = 'groups'; l.gi = i; return liveKey('OK'); }
    if (box.contains('opts')) { S.oi = i; return liveKey('OK'); }
    if ((S.zone === 'items' || S.zone === 'opts') && l.i === i) { S.zone = 'items'; return liveKey('OK'); }
    S.zone = 'items'; l.i = i; schedulePreview(); return render();
  }
  if (S.tab === 3) { S.zone = 'set'; S.si = i; return setKey('OK'); }
  var v = V(), ep = v.eps;
  if (box.contains('cats')) {
    S.zone = 'cats';
    if (ep) { if (ep.si !== i) { ep.si = i; ep.i = 0; } return render(); }
    return v.ci === i ? render() : openCat(v, i);
  }
  if (S.zone === 'items' && (ep ? ep.i : v.i) === i) return vodKey('OK');
  S.zone = 'items';
  if (ep) ep.i = i; else { v.i = i; scheduleInfo(); }
  render();
});
var idleTimer;
document.addEventListener('mousemove', function () {
  if (S.full && S.playing && !S.tracks) { if (barShown()) hideBarLater(); else showBar(); }  // moving the mouse shows the controls
  document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(function () { document.body.classList.add('idle'); }, 2500);
});
var wheelAcc = 0, wheelAt = 0;
document.addEventListener('wheel', function (e) {
  if (S.zone === 'login' || !S.live.length || S.full) return;
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) < 40 || Date.now() - wheelAt < 60) return;  // one step per notch; trackpads don't race
  var d = wheelAcc > 0 ? 1 : -1, box = e.target.closest('.channels, .groups, .grid');
  wheelAcc = 0; wheelAt = Date.now();
  if (!box || S.tab === 3) return;
  if (S.tab === 0) {
    var l = S.lv;
    if (box.classList.contains('groups')) { S.zone = 'groups'; l.gi = clamp(l.gi + d, 0, l.groups.length - 1); }
    else if (l.list.length) { S.zone = 'items'; l.i = clamp(l.i + d, 0, l.list.length - 1); schedulePreview(); }
    return render();
  }
  var v = V(), ep = v.eps, list = ep ? ep.by[ep.seasons[ep.si]] : v.items, cols = ep ? EPCOLS : COLS, cur = ep ? ep.i : v.i;
  var idx = Math.min(list.length - 1, cur + d * cols);
  if (idx < 0 || Math.floor(idx / cols) === Math.floor(cur / cols)) return;  // already on the first / last row
  S.zone = 'items';
  if (ep) ep.i = idx; else { v.i = idx; scheduleInfo(); }
  render();
}, { passive: true });
document.addEventListener('keydown', function (e) {
  var el = document.activeElement;
  if (el && el.tagName === 'INPUT') { if (inputKey(e, el)) e.preventDefault(); return; }
  var k = keyName(e.keyCode);
  if (!k) return;
  e.preventDefault();
  if (k.charAt(0) === 'N' && S.zone !== 'login' && S.live.length) return digit(+k.slice(1));
  if (S.numBuf && (k === 'OK' || k === 'BACK')) return numDone(k === 'BACK');
  if (S.zone === 'login') return loginKey(k);
  if (S.full) return playerKey(k);
  uiKey(k);
});

// ---------- start ----------
// Keep only this device's player. On the TV a leftover <video> is an opaque black layer over the AVPlay picture.
$(TV ? 'vid' : 'av').remove();
if (!TV) {
  // browser and laptop window: dark page behind the video element, scale the 1920x1080 layout to the window, load the
  // bundled hls.js (not a CDN: it runs next to the saved password, and Pi-hole or no internet would break playback)
  document.documentElement.classList.add('web');
  var fit = function () { document.documentElement.style.zoom = Math.min(innerWidth / 1920, innerHeight / 1080); };
  fit(); addEventListener('resize', fit);
  var s = document.createElement('script');
  s.src = 'vendor/hls.min.js';
  document.head.appendChild(s);
}
applyLang();
if (store('acc')) connect(store('acc'), 0); else showLogin('');
