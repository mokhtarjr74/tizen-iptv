// Pure helpers for the Xtream Codes API. Runs on the TV (Chromium 76) and in node for tests.
// Keep URLs built here out of logs and the screen: they carry the user's password.
var L = (function () {
  var enc = encodeURIComponent;

  function normServer(s) {
    s = String(s || '').trim();
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    var m = /^(https?:\/\/[^\/?#]+)/i.exec(s);
    return m ? m[1] : s;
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

  return { normServer: normServer, b64: b64, apiUrl: apiUrl, liveUrl: liveUrl, vodUrl: vodUrl,
    episodeUrl: episodeUrl, timeshiftUrl: timeshiftUrl, windowStart: windowStart };
})();
if (typeof module !== 'undefined') module.exports = L;
