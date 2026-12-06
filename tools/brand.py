"""Draw Eerah's icon, splash and store artwork from brand/eerah-profile.svg (needs rsvg-convert + Pillow).
Brand: gold line-art profile on dark emerald marble with gold veins. Fonts: Cardo (wordmark), Montserrat (tagline); falls back to DejaVu."""
import io, math, random, re, subprocess
from PIL import Image
EMERALD_IN, EMERALD_OUT = '#12291F', '#020805'
GOLD = '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8C6A3C"/><stop offset=".35" stop-color="#E9CF98"/><stop offset=".55" stop-color="#8C6A3C"/><stop offset=".78" stop-color="#F3DFB0"/><stop offset="1" stop-color="#8C6A3C"/></linearGradient>'
BG = f'<radialGradient id="bg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="{EMERALD_IN}"/><stop offset="1" stop-color="{EMERALD_OUT}"/></radialGradient>'
PROFILE = re.search(r'<g id="profile".*?</g>', open('brand/eerah-profile.svg').read(), re.S).group(0)
TAG = "SHE READS SO YOU DON&#8217;T HAVE TO"


def marble(w, h, seed=7):
    """Dark emerald marble: soft cloudy noise, gold crack-like veins, darker centre so the mark and text stay readable."""
    r = random.Random(seed); k = max(w, h) / 1920; v = []
    def crack(x, y, a, n, sw, o, depth=0):
        pts = [(x, y)]
        for _ in range(n):
            a += r.uniform(-.35, .35); st = r.uniform(8, 18) * k
            x += math.cos(a) * st; y += math.sin(a) * st; pts.append((x, y))
            if depth < 2 and r.random() < .04:
                crack(x, y, a + r.choice([-1, 1]) * r.uniform(.5, 1.1), int(n * .4), sw * .6, o * .8, depth + 1)
        v.append('<polyline points="%s" fill="none" stroke="url(#gold)" stroke-width="%.2f" opacity="%.2f" stroke-linejoin="round"/>'
                 % (' '.join('%.1f,%.1f' % p for p in pts), sw * k, o))
    for _ in range(7):
        crack(r.uniform(-50 * k, w + 50 * k), r.uniform(-50 * k, h + 50 * k), r.uniform(0, 6.3), r.randint(70, 140), r.uniform(1.4, 3.4), r.uniform(.6, .95))
    return (f'<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="{.004 / k:.5f}" numOctaves="5" seed="{seed}"/>'
            '<feColorMatrix values="0 0 0 0 0.08  0 0 0 0 0.2  0 0 0 0 0.15  0 0 0 .55 0"/></filter>'
            '<radialGradient id="c" cx="48%" cy="47%" r="48%"><stop offset="0" stop-color="#06130D" stop-opacity=".97"/>'
            '<stop offset=".6" stop-color="#06130D" stop-opacity=".8"/><stop offset="1" stop-color="#06130D" stop-opacity="0"/></radialGradient>'
            f'<rect width="{w}" height="{h}" fill="url(#bg)"/><rect width="{w}" height="{h}" filter="url(#n)"/>' + ''.join(v)
            + f'<rect width="{w}" height="{h}" fill="url(#c)"/>')

def render(w, h, body, bg=True):
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{GOLD}{BG}</defs>' \
        + (marble(w, h) if bg else '') + body + '</svg>'
    png = subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h)], input=s.encode(), capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert('RGBA')

def mark(x, y, s, w=6):   # profile centred at (x, y); s=1 is about 340 units tall
    return f'<g transform="translate({x} {y + 10 * s}) scale({s})" stroke-width="{w}">{PROFILE.replace(chr(34)+"6"+chr(34), chr(34)+str(w)+chr(34))}</g>'

def text(x, y, t, font, size, fill, ls=0, weight='normal', anchor='middle'):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{font}, DejaVu Serif" font-weight="{weight}" font-size="{size}" letter-spacing="{ls}" fill="{fill}">{t}</text>'

def icon(n, scale=2.15):   # no text: the profile alone reads at home-screen size
    return render(n, n, mark(n / 2 + 0.02 * n, n / 2, scale * n / 1024, 6)).convert('RGB')

def splash(n):
    c = n / 2
    return render(n, n, mark(c, c - 0.12 * n, 0.95 * n / 1080, 5)
                  + text(c + 0.012 * n, c + 0.15 * n, 'EERAH', 'Cardo', 0.11 * n, 'url(#gold)', 0.025 * n)
                  + text(c, c + 0.22 * n, TAG, 'Montserrat', 0.022 * n, '#E3B576', 0.004 * n)).convert('RGB')

def feature():
    return render(1024, 500, mark(240, 250, 0.82, 5)
                  + text(470, 240, 'EERAH', 'Cardo', 104, 'url(#gold)', 22, anchor='start')
                  + text(474, 300, TAG, 'Montserrat', 21, '#E3B576', 4, anchor='start')
                  + text(474, 345, 'Big ideas from great books, one swipe at a time.', 'Montserrat', 19, '#9FB3A8', 0, anchor='start')).convert('RGB')

if __name__ == '__main__':
    icon(1024).save('assets/icon-only.png')
    render(1024, 1024, mark(522, 512, 1.35, 6), bg=False).save('assets/icon-foreground.png')   # Android adaptive: inside the safe circle
    render(1024, 1024, '').convert('RGB').save('assets/icon-background.png')   # marble behind the adaptive foreground
    splash(2732).save('assets/splash.png'); splash(2732).save('assets/splash-dark.png')
    icon(1024).save('store/app-store-icon-1024.png'); icon(512).save('store/play-icon-512.png')
    feature().save('store/play-feature-graphic-1024x500.png')
    icon(180).save('icons/apple-touch-icon.png'); icon(192).save('icons/icon-192.png'); icon(512).save('icons/icon-512.png')
    icon(512, 1.6).save('icons/maskable-512.png')
    print('artwork done')
