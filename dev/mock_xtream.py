#!/usr/bin/env python3
"""Fake Xtream Codes provider + static server for the app, for testing without real credentials.

Run:  python3 dev/mock_xtream.py   ->  http://<laptop-ip>:8090/  (login: server <laptop-ip>:8090, demo / demo)
Streams redirect to public test videos. Sends no CORS headers on purpose (real providers often don't).
"""
import base64, json, os, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
# even ids play everywhere; odd ids are an fMP4 stream the 2021 TV's AVPlay never prepares (tests the 'no response' message)
HLS = ['https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'https://test-streams.mux.dev/tos_ismc/main.m3u8']
MP4 = 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_5MB.mp4'

LIVE_CATS = [('1', 'News | الأخبار'), ('2', 'Sports | الرياضة'), ('3', 'Movies 24/7'), ('4', 'Kids')]
LIVE = [{'num': i, 'name': ('قناة %d' % i) if i % 5 == 0 else 'Channel %d' % i, 'stream_id': i, 'stream_icon': '',
         'category_id': LIVE_CATS[i % 4][0], 'tv_archive': 1 if i % 3 == 0 else 0, 'tv_archive_duration': '3'}
        for i in range(1, 3001)]
VOD_CATS = [('10', 'Action'), ('11', 'Arabic Movies')]
VOD = [{'num': i, 'name': 'Movie %d' % i, 'stream_id': 5000 + i, 'stream_icon': '', 'rating': '7',
        'category_id': VOD_CATS[i % 2][0], 'container_extension': 'mp4'} for i in range(1, 41)]
SER_CATS = [('20', 'Drama')]
SERIES = [{'series_id': 700 + i, 'name': 'Series %d' % i, 'cover': '', 'plot': 'Plot of series %d' % i,
           'category_id': '20'} for i in range(1, 11)]


def b64(s):
    return base64.b64encode(s.encode()).decode()


def listing(start, title, now):
    stop = start + 3600
    fmt = lambda t: time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(t))
    return {'title': b64(title), 'description': b64('About ' + title), 'start': fmt(start), 'end': fmt(stop),
            'start_timestamp': str(start), 'stop_timestamp': str(stop),
            'has_archive': 1 if stop < now else 0, 'now_playing': 1 if start <= now < stop else 0}


def api(q):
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
    if a == 'get_live_streams': return pick(LIVE)
    if a == 'get_vod_categories': return cats(VOD_CATS)
    if a == 'get_vod_streams': return pick(VOD)
    if a == 'get_series_categories': return cats(SER_CATS)
    if a == 'get_series': return pick(SERIES)
    if a == 'get_series_info':
        sid = q.get('series_id')
        return {'info': {'name': 'Series ' + sid},
                'episodes': {str(s): [{'id': '%s%d%02d' % (sid, s, e), 'episode_num': e, 'season': s,
                                       'title': 'S%dE%d' % (s, e), 'container_extension': 'mp4'}
                                      for e in range(1, 6)] for s in (1, 2)}}
    if a == 'get_short_epg':
        return {'epg_listings': [listing(hour, 'برنامج الآن', now), listing(hour + 3600, 'Next show', now)]}
    if a == 'get_simple_data_table':
        return {'epg_listings': [listing(hour + h * 3600, 'Show at %+dh' % h, now) for h in range(-24, 3)]}
    return []


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP, **kw)

    def log_message(self, *a):  # no access log: real URLs would carry credentials
        pass

    def do_GET(self):
        u = urlparse(self.path)
        parts = u.path.strip('/').split('/')
        if u.path == '/player_api.php':
            body = json.dumps(api({k: v[0] for k, v in parse_qs(u.query).items()})).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif parts[0] in ('live', 'timeshift', 'movie', 'series'):
            sid = ''.join(c for c in parts[-1].split('.')[0] if c.isdigit()) or '0'
            self.send_response(302)
            self.send_header('Location', MP4 if parts[0] in ('movie', 'series') else HLS[int(sid) % 2])
            self.end_headers()
        else:
            super().do_GET()


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8090))
    print('mock xtream on :%d (user demo / pass demo)' % port, flush=True)
    ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()
