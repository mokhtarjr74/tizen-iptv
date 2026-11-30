// Run: node dev/test.js
const assert = require('assert');
const L = require('../app/lib.js');
const acc = { server: 'http://h:8080', user: 'u', pass: 'p' };

assert.strictEqual(L.normServer('h:8080/'), 'http://h:8080');
assert.strictEqual(L.normServer(' https://h.tv:443/player_api.php?x=1 '), 'https://h.tv:443');
assert.strictEqual(L.normServer('http://h:8080/c/'), 'http://h:8080');

assert.strictEqual(L.b64('2KfZhNij2K7YqNin2LE='), 'الأخبار');   // Arabic UTF-8
assert.strictEqual(L.b64(''), '');
assert.strictEqual(L.b64('News'), 'News');   // plain-text title that is also valid base64

assert.strictEqual(L.apiUrl(acc, 'get_short_epg', { stream_id: 5, limit: 2 }),
  'http://h:8080/player_api.php?username=u&password=p&action=get_short_epg&stream_id=5&limit=2');
assert.strictEqual(L.apiUrl({ server: 'http://h', user: 'a b', pass: 'x&y' }),
  'http://h/player_api.php?username=a%20b&password=x%26y');

assert.strictEqual(L.liveUrl(acc, 5, 'm3u8'), 'http://h:8080/live/u/p/5.m3u8');
assert.strictEqual(L.vodUrl(acc, 7, 'mkv'), 'http://h:8080/movie/u/p/7.mkv');
assert.strictEqual(L.episodeUrl(acc, 9, 'mp4'), 'http://h:8080/series/u/p/9.mp4');
assert.strictEqual(L.timeshiftUrl(acc, 5, '2026-11-30 20:00:00', 60),
  'http://h:8080/timeshift/u/p/60/2026-11-30:20-00/5.ts');

assert.strictEqual(L.windowStart(0, 100, 10), 0);
assert.strictEqual(L.windowStart(50, 100, 10), 45);
assert.strictEqual(L.windowStart(99, 100, 10), 90);
assert.strictEqual(L.windowStart(3, 5, 10), 0);

console.log('ok');
