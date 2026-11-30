// Pure helpers for the Xtream Codes API. Runs on the TV (Chromium 76) and in node for tests.
// Keep URLs built here out of logs and the screen: they carry the user's password.
var L = (function () {
  var enc = encodeURIComponent;

  function normServer(s) {
    s = String(s || '').trim();
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    var m = /^(https?:\/\/)(?:[^\/?#@]*@)?([^\/?#]+)/i.exec(s);  // drop any user:pass@ so it never shows on screen
    return m ? m[1] + m[2] : s;
  }

  function b64(s) {
    if (!s) return '';
    try {
      var bin = atob(s), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (e) { return s; }  // not base64 or not UTF-8: some providers send plain text
  }

  function apiUrl(acc, action, params) {
    var u = acc.server + '/player_api.php?username=' + enc(acc.user) + '&password=' + enc(acc.pass);
    if (action) u += '&action=' + enc(action);
    for (var k in (params || {})) u += '&' + k + '=' + enc(params[k]);
    return u;
  }

  function path(acc, kind, id, ext) {
    return acc.server + '/' + kind + '/' + enc(acc.user) + '/' + enc(acc.pass) + '/' + id + '.' + ext;
  }
  function liveUrl(acc, id, ext) { return path(acc, 'live', id, ext); }
  function vodUrl(acc, id, ext) { return path(acc, 'movie', id, ext); }
  function episodeUrl(acc, id, ext) { return path(acc, 'series', id, ext); }

  // start is the EPG listing's server-local "YYYY-MM-DD HH:MM:SS"
  function timeshiftUrl(acc, streamId, start, minutes) {
    var t = start.slice(0, 10) + ':' + start.slice(11, 13) + '-' + start.slice(14, 16);
    return path(acc, 'timeshift', minutes + '/' + t + '/' + streamId, 'ts');
  }

  // First row to render so `focus` sits mid-window, clamped to the list.
  function windowStart(focus, count, rows) {
    return Math.max(0, Math.min(focus - Math.floor(rows / 2), count - rows));
  }

  // Search key: lower case, single spaces, Arabic diacritics/tatweel dropped, alef/taa marbuta/yaa variants folded.
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[آأإ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ').trim();
  }

  // Percent of [start, stop] elapsed at now (seconds), clamped to 0..100.
  function progress(start, stop, now) {
    if (!(stop > start)) return 0;
    return Math.max(0, Math.min(100, Math.round((now - start) * 100 / (stop - start))));
  }

  // Xtream vod info → "2h 8m" / "45m" / ""
  function runtime(info) {
    var s = +info.duration_secs;
    if (!s && info.duration) { var p = String(info.duration).split(':'); s = (+p[0]) * 3600 + (+p[1] || 0) * 60; }
    if (!s) return '';
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return (h ? h + 'h ' : '') + m + 'm';
  }

  // Providers send backdrop_path as an array or a string.
  function firstUrl(x) { return Array.isArray(x) ? String(x[0] || '') : String(x || ''); }

  // Most-recently-used list: item first, older copies (same key) dropped, at most max entries.
  function mru(list, item, key, max) {
    var id = key ? key(item) : item;
    return [item].concat((list || []).filter(function (x) { return (key ? key(x) : x) !== id; })).slice(0, max);
  }

  // Where to resume (ms): only after 10 s in and before 95 % of the way, else start over.
  function resumeAt(pos, dur) { return pos > 10000 && (!dur || pos < dur * 0.95) ? Math.floor(pos) : 0; }

  // Audio/subtitle track languages, keyed by ISO 639-1 and both 639-2 forms.
  var LANGS = [['en eng', 'English', 'الإنجليزية'], ['ar ara', 'Arabic', 'العربية'], ['fr fre fra', 'French', 'الفرنسية'],
    ['es spa', 'Spanish', 'الإسبانية'], ['de ger deu', 'German', 'الألمانية'], ['tr tur', 'Turkish', 'التركية'], ['hi hin', 'Hindi', 'الهندية'],
    ['ur urd', 'Urdu', 'الأردية'], ['fa per fas', 'Persian', 'الفارسية'], ['it ita', 'Italian', 'الإيطالية'], ['pt por', 'Portuguese', 'البرتغالية'],
    ['ru rus', 'Russian', 'الروسية'], ['ja jpn', 'Japanese', 'اليابانية'], ['ko kor', 'Korean', 'الكورية'], ['zh chi zho', 'Chinese', 'الصينية'],
    ['nl dut nld', 'Dutch', 'الهولندية'], ['ku kur', 'Kurdish', 'الكردية'], ['he heb', 'Hebrew', 'العبرية'], ['id ind', 'Indonesian', 'الإندونيسية']];
  function langName(code, ui) {
    var c = String(code || '').toLowerCase().split(/[-_]/)[0];
    if (!c) return '';
    for (var i = 0; i < LANGS.length; i++) if ((' ' + LANGS[i][0] + ' ').indexOf(' ' + c + ' ') >= 0) return LANGS[i][ui === 'ar' ? 2 : 1];
    return c.toUpperCase();
  }
  // AVPlay getTotalTrackInfo() extra_info: JSON with "language" (audio) or "track_lang" (text).
  function trackLang(extra) {
    try { var o = JSON.parse(extra); return String(o.language || o.track_lang || ''); } catch (e) { return ''; }
  }

  // The episode after `id` in `season`, else the first of the next season. by = { season: [eps] }, seasons sorted.
  function nextEpisode(by, seasons, season, id) {
    var list = by[season] || [], i, si = seasons.indexOf(String(season));
    for (i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) break;
    if (si < 0 || i >= list.length) return null;
    if (i + 1 < list.length) return { season: String(season), ep: list[i + 1] };
    var ns = seasons[si + 1];
    return ns && by[ns] && by[ns].length ? { season: ns, ep: by[ns][0] } : null;
  }

  // The episode before `id` in `season`, else the last of the previous season.
  function prevEpisode(by, seasons, season, id) {
    var list = by[season] || [], i, si = seasons.indexOf(String(season));
    for (i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) break;
    if (si < 0 || i >= list.length) return null;
    if (i > 0) return { season: String(season), ep: list[i - 1] };
    var ps = seasons[si - 1], pl = ps && by[ps];
    return pl && pl.length ? { season: ps, ep: pl[pl.length - 1] } : null;
  }

  // Resume point (ms) for `id` in a saved list of { id, pos, dur }.
  function resumeFor(list, id) {
    for (var i = 0; list && i < list.length; i++) if (String(list[i].id) === String(id)) return resumeAt(list[i].pos, list[i].dur);
    return 0;
  }

  // ms added by the n-th press of a skip burst: 15 s, then 30 s from the 5th, then 1 min from the 9th
  function skipStep(n) { return n <= 4 ? 15000 : n <= 8 ? 30000 : 60000; }
  // keep a seek target inside the film and short of its last 5 s (duration unknown: only the start bound)
  function clampSeek(ms, dur) { return Math.max(0, dur > 0 ? Math.min(dur - 5000, ms) : ms); }

  return { skipStep: skipStep, clampSeek: clampSeek, resumeFor: resumeFor, langName: langName, trackLang: trackLang, nextEpisode: nextEpisode, prevEpisode: prevEpisode, mru: mru, resumeAt: resumeAt, normServer: normServer, b64: b64, apiUrl: apiUrl, liveUrl: liveUrl, vodUrl: vodUrl,
    episodeUrl: episodeUrl, timeshiftUrl: timeshiftUrl, windowStart: windowStart,
    norm: norm, progress: progress, runtime: runtime, firstUrl: firstUrl };
})();
if (typeof module !== 'undefined') module.exports = L;
