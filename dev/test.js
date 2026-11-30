// Run: node dev/test.js
const assert = require('assert');
const L = require('../app/lib.js');
const acc = { server: 'http://h:8080', user: 'u', pass: 'p' };

assert.strictEqual(L.normServer('h:8080/'), 'http://h:8080');
assert.strictEqual(L.normServer(' https://h.tv:443/player_api.php?x=1 '), 'https://h.tv:443');
assert.strictEqual(L.normServer('http://h:8080/c/'), 'http://h:8080');
assert.strictEqual(L.normServer('http://u:p@h:8080/x'), 'http://h:8080');   // never keep login details in the address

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

// search normalisation: Arabic letter variants and diacritics, case, spaces
assert.strictEqual(L.norm('الأخبار'), 'الاخبار');
assert.strictEqual(L.norm('قناة'), L.norm('قناه'));
assert.strictEqual(L.norm('مُسَلْسَل'), 'مسلسل');
assert.strictEqual(L.norm(' Cairo  SPORTS '), 'cairo sports');

assert.strictEqual(L.progress(100, 200, 150), 50);
assert.strictEqual(L.progress(100, 200, 50), 0);
assert.strictEqual(L.progress(100, 200, 999), 100);
assert.strictEqual(L.progress(0, 0, 5), 0);

assert.strictEqual(L.runtime({ duration_secs: 7680 }), '2h 8m');
assert.strictEqual(L.runtime({ duration: '01:58:00' }), '1h 58m');
assert.strictEqual(L.runtime({ duration: '00:45:00' }), '45m');
assert.strictEqual(L.runtime({}), '');

assert.strictEqual(L.firstUrl(['a', 'b']), 'a');
assert.strictEqual(L.firstUrl('x'), 'x');
assert.strictEqual(L.firstUrl(null), '');

// recently watched: newest first, no duplicates, capped
assert.deepStrictEqual(L.mru([1, 2, 3], 2, null, 20), [2, 1, 3]);
assert.deepStrictEqual(L.mru([1, 2, 3], 4, null, 3), [4, 1, 2]);
assert.deepStrictEqual(L.mru(null, 5, null, 3), [5]);
assert.deepStrictEqual(L.mru([{ id: 1 }, { id: 2 }], { id: 2, x: 1 }, function (o) { return o.id; }, 5), [{ id: 2, x: 1 }, { id: 1 }]);

// resume point (ms): only after 10 s and before 95 %
assert.strictEqual(L.resumeAt(5000, 100000), 0);
assert.strictEqual(L.resumeAt(50000, 100000), 50000);
assert.strictEqual(L.resumeAt(96000, 100000), 0);
assert.strictEqual(L.resumeAt(50000, 0), 50000);
assert.strictEqual(L.resumeAt(undefined, undefined), 0);

// track languages: ISO 639-1/2 codes to a name in the UI language
assert.strictEqual(L.langName('eng', 'en'), 'English');
assert.strictEqual(L.langName('ar', 'ar'), 'العربية');
assert.strictEqual(L.langName('fre', 'en'), 'French');
assert.strictEqual(L.langName('xyz', 'en'), 'XYZ');
assert.strictEqual(L.langName('', 'en'), '');
// AVPlay track extra_info is a JSON string; the language key differs for audio and text
assert.strictEqual(L.trackLang('{"language":"eng","channels":2}'), 'eng');
assert.strictEqual(L.trackLang('{"track_lang":"ara"}'), 'ara');
assert.strictEqual(L.trackLang('not json'), '');
assert.strictEqual(L.trackLang(undefined), '');

// next episode: same season, then the first of the next season, then none
var by = { '1': [{ id: 'a' }, { id: 'b' }], '2': [{ id: 'c' }] };
assert.deepStrictEqual(L.nextEpisode(by, ['1', '2'], '1', 'a'), { season: '1', ep: { id: 'b' } });
assert.deepStrictEqual(L.nextEpisode(by, ['1', '2'], '1', 'b'), { season: '2', ep: { id: 'c' } });
assert.strictEqual(L.nextEpisode(by, ['1', '2'], '2', 'c'), null);
assert.strictEqual(L.nextEpisode(by, ['1', '2'], '9', 'a'), null);

// previous episode: same season, then the last of the previous season, then none
assert.deepStrictEqual(L.prevEpisode(by, ['1', '2'], '1', 'b'), { season: '1', ep: { id: 'a' } });
assert.deepStrictEqual(L.prevEpisode(by, ['1', '2'], '2', 'c'), { season: '1', ep: { id: 'b' } });
assert.strictEqual(L.prevEpisode(by, ['1', '2'], '1', 'a'), null);

// per-episode resume point from the saved list (ids may be numbers or strings)
assert.strictEqual(L.resumeFor([{ id: '7', pos: 50000, dur: 100000 }], 7), 50000);
assert.strictEqual(L.resumeFor([{ id: '7', pos: 99000, dur: 100000 }], '7'), 0);
assert.strictEqual(L.resumeFor([], 7), 0);
assert.strictEqual(L.resumeFor(null, 7), 0);

// skipping: 15 s per press, more as presses pile up (taps or a held key)
assert.strictEqual(L.skipStep(1), 15000);
assert.strictEqual(L.skipStep(4), 15000);
assert.strictEqual(L.skipStep(5), 30000);
assert.strictEqual(L.skipStep(8), 30000);
assert.strictEqual(L.skipStep(9), 60000);
assert.strictEqual(L.skipStep(40), 60000);
// a skip target stays inside the film, short of the last 5 s
assert.strictEqual(L.clampSeek(-5000, 100000), 0);
assert.strictEqual(L.clampSeek(200000, 100000), 95000);
assert.strictEqual(L.clampSeek(50000, 100000), 50000);
assert.strictEqual(L.clampSeek(50000, 0), 50000);

console.log('ok');
