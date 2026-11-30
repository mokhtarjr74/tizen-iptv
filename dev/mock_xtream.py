#!/usr/bin/env python3
"""Fake Xtream Codes provider + static server for the app, for testing without real credentials.

Run:  python3 dev/mock_xtream.py   ->  http://<laptop-ip>:8090/  (login: server <laptop-ip>:8090, demo / demo)
Streams redirect to public test videos; logos, posters and backdrops are generated SVGs (some missing or broken
on purpose). Sends no CORS headers on purpose (real providers often don't).
"""
import base64, json, os, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
# even ids play everywhere; odd ids are an fMP4 stream the 2021 TV's AVPlay never prepares (tests the 'no response' message)
HLS = ['https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'https://test-streams.mux.dev/tos_ismc/main.m3u8']
MP4 = 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_5MB.mp4'
TRACKS = 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8'  # 2 audio, 8 subtitle tracks

LIVE_CATS = [('1', 'News | الأخبار'), ('2', 'Sports | الرياضة'), ('3', 'Movies 24/7'), ('4', 'Kids')]
VOD_CATS = [('10', 'Action'), ('11', 'Arabic Movies'), ('12', 'Drama')]
SER_CATS = [('20', 'Drama'), ('21', 'Comedy')]


def icon(host, kind, n):
    return 'http://%s/img/%s/%d.svg' % (host, kind, n)


def live(host):
    def logo(i):
        if i % 7 == 0: return ''                                  # no logo
        if i % 11 == 0: return 'http://%s/img/missing.png' % host  # broken logo
        return icon(host, 'logo', i)
    return [{'num': i, 'name': ('قناة %d' % i) if i % 5 == 0 else 'Channel %d' % i, 'stream_id': i, 'stream_icon': logo(i), 'epg_channel_id': '' if i % 13 == 0 else 'ch%d' % i,
             'category_id': LIVE_CATS[i % 4][0], 'tv_archive': 1 if i % 3 == 0 else 0, 'tv_archive_duration': '3'}
            for i in range(1, 3001)]


def vod(host):
    return [{'num': i, 'name': ('فيلم %d' % i) if i % 5 == 0 else 'Movie %d' % i, 'stream_id': 5000 + i,
             'stream_icon': '' if i % 9 == 0 else icon(host, 'poster', 5000 + i), 'rating': str(5 + i % 5),
             'category_id': VOD_CATS[i % 3][0], 'container_extension': 'm3u8' if i % 2 else 'mp4'} for i in range(1, 61)]  # odd: 10-min HLS, to test resume


def series(host):
    return [{'series_id': 700 + i, 'name': 'Series %d' % i, 'cover': icon(host, 'poster', 700 + i),
             'backdrop_path': [icon(host, 'backdrop', 700 + i)] if i % 3 else [],  # some series without a backdrop, like the real provider 'plot': 'Three generations share one building in series %d.' % i,
             'genre': 'Drama', 'releaseDate': '20%02d-03-01' % (10 + i), 'rating': '7.%d' % i, 'category_id': SER_CATS[i % 2][0]}
            for i in range(1, 21)]


def b64(s):
    return base64.b64encode(s.encode()).decode()


def listing(start, title, now):
    stop = start + 3600
    fmt = lambda t: time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(t))
    return {'title': b64(title), 'description': b64('About ' + title), 'start': fmt(start), 'end': fmt(stop),
            'start_timestamp': str(start), 'stop_timestamp': str(stop),
            'has_archive': 1 if stop < now else 0, 'now_playing': 1 if start <= now < stop else 0}


def api(q, host):
    a = q.get('action', '')
    if q.get('username') != 'demo' or q.get('password') != 'demo':
        return {'user_info': {'auth': 0}}
    cat = q.get('category_id')
    pick = lambda rows: [r for r in rows if not cat or r['category_id'] == cat]
    cats = lambda cs: [{'category_id': c, 'category_name': n, 'parent_id': 0} for c, n in cs]
    now = int(time.time())
    hour = now - now % 3600
    if a == '':
        return {'user_info': {'auth': 1, 'status': 'Active', 'username': 'demo', 'exp_date': str(now + 86400 * 90),
                              'max_connections': '1', 'allowed_output_formats': ['m3u8', 'ts']},
                'server_info': {'timezone': 'Africa/Cairo'}}
    if a == 'get_live_categories': return cats(LIVE_CATS)
    if a == 'get_live_streams': return pick(live(host))
    if a == 'get_vod_categories': return cats(VOD_CATS)
    if a == 'get_vod_streams': return pick(vod(host))
    if a == 'get_vod_info':
        sid = int(q.get('vod_id', 0))
        return {'info': {'name': 'Movie %d' % (sid - 5000), 'plot': 'A lighthouse keeper finds a stranger washed ashore in movie %d.' % (sid - 5000),
                         'genre': 'Drama, Adventure', 'releasedate': '2021-05-01', 'rating': '7.4', 'duration_secs': 6000 + sid % 50 * 60,
                         'duration': '01:40:00', 'backdrop_path': [icon(host, 'backdrop', sid)] if sid % 4 else [],
                         'movie_image': icon(host, 'poster', sid)},
                'movie_data': {'stream_id': sid, 'container_extension': 'mp4'}}
    if a == 'get_series_categories': return cats(SER_CATS)
    if a == 'get_series': return pick(series(host))
    if a == 'get_series_info':
        sid = q.get('series_id')
        return {'info': {'name': 'Series ' + sid},
                'episodes': {str(s): [{'id': '%s%d%02d' % (sid, s, e), 'episode_num': e, 'season': s,
                                       'title': 'Episode %d' % e, 'container_extension': 'mp4',
                                       'info': {'movie_image': icon(host, 'backdrop', int(sid) * 10 + e), 'plot': 'Episode plot'}}
                                      for e in range(1, 7)] for s in (1, 2, 3)}}
    if a == 'get_short_epg':
        return {'epg_listings': [listing(hour, 'برنامج الآن', now), listing(hour + 3600, 'Next show', now)]}
    if a == 'get_simple_data_table':
        return {'epg_listings': [listing(hour + h * 3600, 'Show at %+dh' % h, now) for h in range(-24, 3)]}
    return []


def svg(kind, n):
    h1, h2 = n * 47 % 360, (n * 47 + 140) % 360
    if kind == 'logo':
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="56" fill="hsl(%d,60%%,48%%)"/>'
                '<text x="64" y="76" font-size="36" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#fff">%d</text></svg>' % (h1, n))
    w, h = (400, 600) if kind == 'poster' else (1600, 900)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="hsl(%d,45%%,40%%)"/><stop offset="1" stop-color="hsl(%d,55%%,12%%)"/></linearGradient></defs>'
            '<rect width="%d" height="%d" fill="url(#g)"/><circle cx="%d" cy="%d" r="%d" fill="hsl(%d,80%%,75%%)" opacity=".85"/>'
            '<rect y="%d" width="%d" height="%d" fill="hsl(%d,40%%,8%%)"/></svg>'
            % (w, h, h1, h2, w, h, w * .68, h * .36, w * .07, h1, h * .7, w, h * .3, h2))


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP, **kw)

    def log_message(self, *a):  # no access log: real URLs would carry credentials
        pass

    def send(self, code, ctype, body):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        parts = u.path.strip('/').split('/')
        host = self.headers.get('Host', 'localhost:8090')
        if u.path == '/player_api.php':
            self.send(200, 'application/json', json.dumps(api({k: v[0] for k, v in parse_qs(u.query).items()}, host)).encode())
        elif parts[0] == 'img' and len(parts) == 3 and parts[1] in ('logo', 'poster', 'backdrop'):
            self.send(200, 'image/svg+xml', svg(parts[1], int(parts[2].split('.')[0])).encode())
        elif parts[0] == 'img':
            self.send(404, 'text/plain', b'no image')
        elif parts[0] in ('live', 'timeshift', 'movie', 'series'):
            sid = ''.join(c for c in parts[-1].split('.')[0] if c.isdigit()) or '0'
            if parts[0] == 'live' and int(sid) % 17 == 0:  # dead channels, to test reconnecting
                return self.send(404, 'text/plain', b'gone')
            self.send_response(302)
            vod = parts[0] in ('movie', 'series') and not parts[-1].endswith('.m3u8')
            self.send_header('Location', TRACKS if sid == '5001' else MP4 if vod else HLS[0] if parts[0] in ('movie', 'series') else HLS[int(sid) % 2])
            self.end_headers()
        else:
            super().do_GET()


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8090))
    print('mock xtream on :%d (user demo / pass demo)' % port, flush=True)
    ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()
