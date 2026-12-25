"""Draw the built-in style pictures. All of them are original drawings made by this script,
inspired by Indian folk art traditions, so there is no copyright problem in shipping them."""
import math, random, sys, pathlib
import cairocffi as c, numpy as np, cv2
S = 640
out = pathlib.Path(sys.argv[1]); out.mkdir(exist_ok=True)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16)/255 for i in (0, 2, 4))
class P:
    def __init__(s, bg, seed):
        s.sf = c.ImageSurface(c.FORMAT_RGB24, S, S); s.x = c.Context(s.sf); s.r = random.Random(seed)
        s.x.set_source_rgb(*hexc(bg)); s.x.paint(); s.x.set_line_cap(c.LINE_CAP_ROUND); s.x.set_line_join(c.LINE_JOIN_ROUND)
    def col(s, h, a=1): s.x.set_source_rgba(*hexc(h), a)
    def poly(s, pts, fill=None, line=None, w=2):
        s.x.new_path(); [s.x.line_to(*p) for p in pts]; s.x.close_path()
        if fill: s.col(fill); s.x.fill_preserve()
        if line: s.col(line); s.x.set_line_width(w); s.x.stroke()
        s.x.new_path()
    def line(s, pts, h, w=2):
        s.x.new_path(); [s.x.line_to(*p) for p in pts]; s.col(h); s.x.set_line_width(w); s.x.stroke()
    def circ(s, x, y, r, fill=None, line=None, w=2):
        s.x.new_path(); s.x.arc(x, y, r, 0, 2*math.pi)
        if fill: s.col(fill); s.x.fill_preserve()
        if line: s.col(line); s.x.set_line_width(w); s.x.stroke()
        s.x.new_path()
    def petal(s, x, y, a, L, W, fill, line=None, w=2):
        s.x.save(); s.x.translate(x, y); s.x.rotate(a); s.x.new_path(); s.x.move_to(0, 0)
        s.x.curve_to(L*.3, -W, L*.8, -W*.7, L, 0); s.x.curve_to(L*.8, W*.7, L*.3, W, 0, 0)
        s.col(fill); s.x.fill_preserve()
        if line: s.col(line); s.x.set_line_width(w); s.x.stroke()
        s.x.restore(); s.x.new_path()
    def save(s, name, grain=5, blur=0):
        a = np.ndarray((S, S, 4), np.uint8, s.sf.get_data())[:, :, :3].copy()
        if blur: a = cv2.GaussianBlur(a, (0, 0), blur)
        n = np.random.default_rng(1).normal(0, grain, (S, S, 1)).astype(np.int16)
        a = np.clip(a.astype(np.int16)+n, 0, 255).astype(np.uint8)
        cv2.imwrite(str(out/f'{name}.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 90])

def warli():
    p = P('#7a3320', 1); W = '#f4e6d2'; r = p.r
    def man(x, y, k, ph):
        p.poly([(x-9*k, y-16*k), (x+9*k, y-16*k), (x, y)], W); p.poly([(x-8*k, y+15*k), (x+8*k, y+15*k), (x, y)], W)
        p.circ(x, y-23*k, 5*k, W)
        for d in (-1, 1):
            p.line([(x+d*8*k, y-15*k), (x+d*17*k, y-(9+6*math.sin(ph))*k), (x+d*21*k, y-20*k)], W, 2*k)
            p.line([(x+d*5*k, y+15*k), (x+d*(9+4*math.cos(ph))*k, y+25*k), (x+d*7*k, y+36*k)], W, 2*k)
    for i in range(46):
        a = i*.36; R = 38+i*4.4; man(320+R*math.cos(a), 320+R*math.sin(a), .85, i)
    for gx, gy in [(80, 90), (560, 90), (80, 560), (560, 560)]:
        for a in range(-80, 81, 13):
            t = math.radians(a-90); L = 74
            ex, ey = gx+L*math.cos(t), gy+34+L*math.sin(t); p.line([(gx, gy+34), (ex, ey)], W, 1.8)
            for q in (.45, .6, .75, .9):
                bx, by = gx+L*q*math.cos(t), gy+34+L*q*math.sin(t)
                for d in (-.7, .7): p.line([(bx, by), (bx+11*math.cos(t+d), by+11*math.sin(t+d))], W, 1.4)
    for e in (10, 26):
        for i in range(0, S, 16):
            for f in (lambda u, v: (u, v), lambda u, v: (u, S-v), lambda u, v: (v, u), lambda u, v: (S-v, u)):
                p.poly([f(i, e-8), f(i+16, e-8), f(i+8, e+6)], W)
    p.save('warli', 9)

def madhubani():
    p = P('#fbeecb', 2); K = '#1c1512'; C = ['#d8342b', '#f2a71b', '#1f7a4d', '#1d4f9c', '#d94f8c']
    for y in range(0, S, 8): p.line([(0, y), (S, y)], '#e9cf95', 1)
    def fish(x, y, k, a, col):
        p.x.save(); p.x.translate(x, y); p.x.rotate(a); p.x.scale(k, k)
        p.poly([(42, 0), (72, -24), (64, 0), (72, 24)], C[1], K, 3); p.petal(-50, 0, 0, 100, 38, col, K, 3)
        for i in range(-22, 34, 9): p.line([(i, -20+abs(i)*.3), (i+5, 0), (i, 20-abs(i)*.3)], K, 1.8)
        p.circ(-32, -4, 7, '#ffffff', K, 2.4); p.circ(-32, -4, 3, K); p.x.restore()
    def flower(x, y, R, n, a, b):
        for i in range(n): p.petal(x, y, i*2*math.pi/n, R, R*.34, a, K, 2.6)
        for i in range(n): p.petal(x, y, (i+.5)*2*math.pi/n, R*.62, R*.2, b, K, 2)
        p.circ(x, y, R*.2, C[1], K, 2.4)
    flower(320, 320, 128, 14, C[0], C[1]); r = p.r
    for i in range(10):
        a = i*2*math.pi/10; fish(320+200*math.cos(a), 320+200*math.sin(a), .95, a+math.pi/2, C[i % 5])
    for i, (x, y) in enumerate([(70, 70), (570, 70), (70, 570), (570, 570)]): flower(x, y, 66, 10, C[(i+2) % 5], C[(i+4) % 5])
    for _ in range(900):
        x, y = r.random()*S, r.random()*S
        if abs(math.hypot(x-320, y-320)-150) < 14 or math.hypot(x-320, y-320) > 262: p.circ(x, y, 2.1, r.choice(C+[K, K]))
    for i in range(0, S, 20):
        for j, f in enumerate((lambda u, v: (u, v), lambda u, v: (u, S-v), lambda u, v: (v, u), lambda u, v: (S-v, u))):
            p.poly([f(i, 0), f(i+20, 0), f(i+10, 18)], C[(i//20+j) % 5], K, 2)
    p.save('madhubani', 4)

def pattachitra():
    p = P('#b8231f', 3); K = '#14100f'; W = '#f7ead0'; G = '#e2a52a'; T = '#1e6f63'
    for ring, (R, n, L, col) in enumerate([(250, 30, 60, G), (186, 24, 58, T), (124, 18, 56, W), (66, 12, 52, G)]):
        p.circ(320, 320, R+L*.55, None, K, 8); p.circ(320, 320, R+L*.55, None, W, 2.5)
        for i in range(n):
            a = i*2*math.pi/n; x, y = 320+(R-14)*math.cos(a), 320+(R-14)*math.sin(a)
            p.petal(x, y, a, L, 15, col, K, 3); p.petal(x, y, a, L*.55, 6, '#b8231f', K, 1.6)
    for i in range(12): p.petal(320, 320, i*math.pi/6, 56, 13, W, K, 2.6)
    p.circ(320, 320, 13, G, K, 3)
    for (cx, cy) in [(0, 0), (S, 0), (0, S), (S, S)]:
        for R in range(34, 130, 16):
            for i in range(48): a = i*2*math.pi/48; p.circ(cx+R*math.cos(a), cy+R*math.sin(a), 3.4, [W, G, K][(R//16) % 3])
    p.save('pattachitra', 4)

def blockprint():
    p = P('#eee0c4', 4); A = '#1f3a63'; B = '#9c2f24'
    for gy in range(-1, 8):
        for gx in range(-1, 8):
            x, y = gx*100+(50 if gy % 2 else 0), gy*92+20
            p.line([(x, y+44), (x, y-10)], A, 3.4)
            for k in range(5):
                t = -math.pi/2+(k-2)*.5; p.petal(x, y-4, t, 40-abs(k-2)*4, 9, B if k % 2 else A)
            for d in (-1, 1): p.petal(x, y+30, -math.pi/2+d*1.0, 32, 8, A)
            for k in range(9): p.circ(x+48*math.cos(k*.7), y+48*math.sin(k*.7), 2.4, B)
    p.save('block-print', 12, .8)

def bandhani():
    p = P('#a3123f', 5); r = p.r
    for R, col in [(60, '#f6c22f'), (96, '#ffffff'), (132, '#f6c22f'), (176, '#ffffff'), (222, '#f6c22f'), (268, '#ffffff'), (316, '#f6c22f'), (364, '#ffffff'), (412, '#f6c22f')]:
        for w in (0, 13):
            n = int(2*math.pi*(R+w)/13)
            for i in range(n):
                a = i*2*math.pi/n; x, y = 320+(R+w)*math.cos(a)+r.uniform(-1.4, 1.4), 320+(R+w)*math.sin(a)+r.uniform(-1.4, 1.4)
                p.circ(x, y, 4.2, col); p.circ(x, y, 1.6, '#6d0b2c')
    for i in range(16): p.petal(320, 320, i*math.pi/8, 44, 8, '#f6c22f')
    p.save('bandhani', 9, .9)

def strokes(name, pal, n, L, w, field, seed, bg, grain=6):
    p = P(bg, seed); r = p.r
    for k in range(n):
        x, y = r.uniform(-20, S+20), r.uniform(-20, S+20); f = 1-.55*k/n
        a = field(x, y)+r.uniform(-.22, .22); col = r.choice(pal(x, y)); ww = w*f*r.uniform(.6, 1.2); pts = []
        for i in range(7): pts.append((x, y)); x += L*f/6*math.cos(a); y += L*f/6*math.sin(a); a += r.uniform(-.1, .1)
        p.line(pts, col, ww); p.line([(q[0]-ww*.25, q[1]-ww*.25) for q in pts], '#ffffff' if r.random() < .12 else col, ww*.3)
    p.save(name, grain)

def monsoon():
    def f(x, y):
        return sum(math.atan2(y-cy, x-cx)*k for cx, cy, k in ((190, 220, .5), (470, 300, .5)))+math.pi/2
    def pal(x, y): return ['#12305c', '#1d5a94', '#3b8dbd', '#8cc4cf', '#0e2243'] if y < 430+30*math.sin(x/60) else ['#1c5b46', '#3f8f56', '#c7c04c', '#0f3a33']
    strokes('monsoon', pal, 5200, 74, 10, f, 6, '#12305c')

def marigold():
    def f(x, y): return math.atan2((y % 214)-107, (x % 214)-107)+math.pi/2
    def pal(x, y):
        d = math.hypot((x % 214)-107, (y % 214)-107)
        return ['#ffb703', '#ffd34d', '#fb8500'] if d < 60 else ['#e85d04', '#dc2f02', '#fb8500'] if d < 100 else ['#386641', '#1b4332', '#6a994e']
    strokes('marigold', pal, 6500, 40, 9, f, 7, '#dc6a04')

def ink():
    p = P('#f3efe4', 8); r = p.r
    for k in range(5):
        base = 170+k*92; tone = ['#c9c6bd', '#a3a19b', '#74736f', '#454442', '#171616'][k]
        pts = [(x, base-60*abs(math.sin(x/(70+k*17)+k*1.7))-16*math.sin(x/23+k)) for x in range(-10, S+20, 10)]
        p.poly(pts+[(S+20, base+62), (-20, base+62)], tone)
        for x, y in pts[::1]:
            for _ in range(5): dx = r.uniform(-6, 6); p.line([(x+dx, y+4), (x+dx+r.uniform(-9, 9), y+r.uniform(24, 66))], r.choice(['#171616', '#5d5c58', '#e9e5da']), r.uniform(.8, 3))
    for _ in range(170): p.circ(r.random()*S, r.random()*S, r.uniform(.6, 3.2), '#171616')
    p.save('ink-hills', 5, .7)

for f in (warli, madhubani, pattachitra, blockprint, bandhani, monsoon, marigold, ink): f()
