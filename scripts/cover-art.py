import math, random, subprocess, os

W, H = 1080, 1350
BERRY, BLUSH, CREAM, GOLD, PLUM = "#8c1d4f", "#f4cfc8", "#fbeeea", "#d9a441", "#4a0f2c"
SPROUT = open("/tmp/sprout.txt").read()
OUT = "/home/claude/flenjo-app/public/events/past"
os.makedirs(OUT, exist_ok=True)


def rings(cx, cy, n, gap, color, sw=6, op=1.0):
    return "".join(
        f'<circle cx="{cx}" cy="{cy}" r="{gap*(i+1)}" fill="none" stroke="{color}" stroke-width="{sw}" opacity="{op*(1-i/(n+2)):.2f}"/>'
        for i in range(n))


def sunburst(cx, cy, n, r, c1, c2):
    out = []
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = 2 * math.pi * (i + 0.5) / n
        out.append(f'<path d="M{cx} {cy} L{cx+r*math.cos(a0):.1f} {cy+r*math.sin(a0):.1f} L{cx+r*math.cos(a1):.1f} {cy+r*math.sin(a1):.1f}Z" fill="{c1 if i%2 else c2}"/>')
    return "".join(out)


def bars(x0, base, n, w, gap, maxh, color, seed):
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        h = maxh * (0.25 + 0.75 * abs(math.sin(i * 0.55 + 0.6)) * rnd.uniform(0.7, 1))
        out.append(f'<rect x="{x0+i*(w+gap)}" y="{base-h:.0f}" width="{w}" height="{h:.0f}" rx="{w/2}" fill="{color}"/>')
    return "".join(out)


def beams(cx, top, n, spread, color):
    out = []
    for i in range(n):
        x = cx + (i - (n - 1) / 2) * spread
        out.append(f'<path d="M{x-14} 0 L{x+14} 0 L{cx+240} {top} L{cx-240} {top}Z" fill="url(#beam)" opacity=".55" transform="rotate({(i-(n-1)/2)*7} {x} 0)"/>')
    return "".join(out)


def stars(n, seed, color, area):
    rnd = random.Random(seed)
    x0, y0, x1, y1 = area
    out, pts = [], []
    for _ in range(n):
        x, y, r = rnd.uniform(x0, x1), rnd.uniform(y0, y1), rnd.choice([2, 3, 3, 5])
        pts.append((x, y))
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{color}" opacity="{rnd.uniform(.4,1):.2f}"/>')
    return "".join(out)


def star(cx, cy, r, color):
    p = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.42
        p.append(f"{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(p)}" fill="{color}"/>'


def waves(y0, n, gap, amp, color, sw=7):
    out = []
    for i in range(n):
        y = y0 + i * gap
        d = f"M-20 {y}"
        for x in range(0, W + 80, 60):
            d += f" Q{x+30} {y + (amp if (x//60)%2 else -amp)} {x+60} {y}"
        out.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}" opacity="{0.9-i*0.07:.2f}"/>')
    return "".join(out)


def confetti(n, seed, colors, area):
    rnd = random.Random(seed)
    x0, y0, x1, y1 = area
    out = []
    for _ in range(n):
        x, y, c = rnd.uniform(x0, x1), rnd.uniform(y0, y1), rnd.choice(colors)
        k = rnd.random()
        if k < .4:
            out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.randint(5,12)}" fill="{c}"/>')
        elif k < .8:
            out.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{rnd.randint(10,26)}" height="8" rx="4" fill="{c}" transform="rotate({rnd.randint(0,180)} {x:.0f} {y:.0f})"/>')
        else:
            out.append(star(x, y, rnd.randint(10, 18), c))
    return "".join(out)


def cover(slug, bg1, bg2, ink, accent, art, title_lines, kicker, venue, date, title_size=118):
    ty = 1128 - title_size * (len(title_lines) - 1) * 0.98
    title = "".join(
        f'<tspan x="80" dy="{0 if i==0 else title_size*0.98:.0f}">{t}</tspan>' for i, t in enumerate(title_lines))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>
 <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="{bg1}"/><stop offset="1" stop-color="{bg2}"/></linearGradient>
 <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="{bg2}" stop-opacity="0"/><stop offset=".8" stop-color="{bg2}" stop-opacity=".92"/></linearGradient>
 <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{accent}" stop-opacity=".9"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></linearGradient>
</defs>
<rect width="{W}" height="{H}" fill="url(#bg)"/>
{art}
<rect width="{W}" height="{H}" fill="url(#fade)"/>
<rect x="80" y="80" width="{24+len(kicker)*15.5:.0f}" height="50" rx="25" fill="none" stroke="{ink}" stroke-width="2" opacity=".85"/>
<text x="{92+len(kicker)*7.75:.0f}" y="113" text-anchor="middle" font-family="Manrope" font-weight="800" font-size="20" letter-spacing="3" fill="{ink}">{kicker}</text>
<text x="80" y="{ty:.0f}" font-family="Fraunces" font-style="italic" font-weight="700" font-size="{title_size}" fill="{ink}" letter-spacing="-2">{title}</text>
<text x="82" y="{1350-150}" font-family="Manrope" font-weight="700" font-size="30" fill="{accent}">{venue}</text>
<text x="82" y="{1350-104}" font-family="Manrope" font-weight="500" font-size="28" fill="{ink}" opacity=".8">{date}</text>
<line x1="80" x2="1000" y1="{1350-72}" y2="{1350-72}" stroke="{ink}" stroke-opacity=".18" stroke-width="2"/>
<circle cx="952" cy="1180" r="44" fill="{BERRY}"/><g transform="translate(952,1180) scale(.62)">{SPROUT}</g>
<text x="1000" y="1318" text-anchor="end" font-family="Fraunces" font-style="italic" font-weight="700" font-size="30" fill="{ink}" opacity=".9">flenjo</text>
<text x="80" y="1318" font-family="Manrope" font-weight="700" font-size="18" letter-spacing="2.5" fill="{ink}" opacity=".55">PAST EVENT · ARTWORK BY FLENJO</text>
</svg>'''
    p = f"/tmp/{slug}.svg"
    open(p, "w").write(svg)
    png = f"/tmp/{slug}.png"
    subprocess.run(["rsvg-convert", "-w", str(W), "-h", str(H), p, "-o", png], check=True)
    subprocess.run(["convert", png, "-quality", "86", f"{OUT}/{slug}.jpg"], check=True)
    print(slug)


cover("live-out-loud-abuja", PLUM, "#1f0613", CREAM, GOLD,
      rings(540, 470, 9, 58, GOLD, 7) + rings(540, 470, 4, 20, BLUSH, 4) + f'<circle cx="540" cy="470" r="34" fill="{GOLD}"/>',
      ["Live Out", "Loud"], "ABUJA · AFROBEATS", "Eagle Square, Abuja", "Sunday, 13 December 2026")

cover("retro-december-2026", "#f6dcc9", BLUSH, PLUM, BERRY,
      f'<g opacity=".95">{sunburst(540, 560, 28, 900, "#efc7b9", "#f9e6dc")}</g>'
      + f'<circle cx="540" cy="560" r="230" fill="{GOLD}"/>'
      + "".join(f'<rect x="300" y="{560+40+i*40}" width="480" height="{14-i*2}" fill="#f6dcc9"/>' for i in range(5)),
      ["Retro", "December"], "LAGOS · THROWBACK PARTY", "Lagos Polo Club, Ikoyi", "Friday, 11 December 2026")

cover("dave-tour-finale-lagos", "#2b0a1b", PLUM, CREAM, BLUSH,
      bars(110, 760, 24, 22, 14, 560, BERRY, 7) + bars(110, 760, 24, 22, 14, 300, BLUSH, 3),
      ["The Tour", "Finale"], "LAGOS · LIVE RAP", "Wole Soyinka Centre, Lagos", "Friday, 16 October 2026")

cover("2baba-experience", BERRY, "#3d0b24", CREAM, GOLD,
      beams(540, 900, 5, 190, GOLD) + f'<ellipse cx="540" cy="880" rx="330" ry="46" fill="{GOLD}" opacity=".35"/>',
      ["The 2Baba", "Experience"], "LAGOS · LEGEND NIGHT", "Eko Hotel &amp; Suites, Lagos", "Sunday, 29 March 2026", 112)

cover("goat-experience-lagos", "#16040d", PLUM, CREAM, GOLD,
      stars(140, 11, CREAM, (0, 0, W, 860)) + star(540, 430, 170, GOLD) + rings(540, 430, 3, 120, GOLD, 3, .6),
      ["The GOAT", "Experience"], "LAGOS · DETTY DECEMBER", "Tafawa Balewa Square, Lagos", "Sunday, 28 December 2025", 112)

cover("fuji-lagos", CREAM, BLUSH, PLUM, BERRY,
      waves(150, 11, 62, 22, BERRY, 8),
      ["FUJI", "Live in Lagos"], "LAGOS · HIGHLIFE POP", "Lagos", "Friday, 26 December 2025", 116)

cover("light-up-lagos", PLUM, "#24071a", CREAM, GOLD,
      confetti(170, 5, [GOLD, BLUSH, CREAM, "#c2457c"], (0, 40, W, 880)),
      ["Ms DFS", "&amp; Friends"], "LIGHT UP · LAGOS", "Lagos", "Sunday, 7 December 2025")
