#!/usr/bin/env python3
"""Generates simplified SVG mockups of the Claude / ChatGPT MCP setup flow.

Run: python3 scripts/asystent_svgs.py
  -> writes public/asystent/{claude,chatgpt}/*.svg for the /asystent wizard
     and app/utils/assistantFocus.json: per picture, the area around its "click here" frames,
     which the wizard shows enlarged on narrow screens.
Set HIGHLIGHT = False to drop the orange "click here" frames (animated: marching dashes and a
pulse, off with prefers-reduced-motion).

Layout and colours were matched to the original screenshots (claude/*.png, chatgpt/*.png) in Chrome.
ChatGPT files ask for the Ubuntu font (used by the originals); without it text renders ~5% wider.
Claude files get extra word spacing (C_WORD_SP) because Claude's UI font has wider spaces.
"""
import json
from pathlib import Path
from xml.sax.saxutils import escape

HIGHLIGHT = True
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "asystent"
FOCUS_FILE = ROOT / "app" / "utils" / "assistantFocus.json"
# Pictures of the original flow that the wizard does not show.
UNUSED = {"claude/01_settings_plugins_connectors.svg", "claude/02_settings_filter_created_by_you.svg"}
FOCUS_PAD = 24          # around the frames
FOCUS_MIN_WIDTH = 0.45  # of the picture: enough context to recognise the screen
FOCUS_MIN_RATIO = 1.3   # width / height: not taller than a phone-friendly landscape crop
FOCUS_MAX_RATIO = 2.0   # width / height: not a thin strip either
HL_STYLE = (
    "<style>"
    ".hl{animation:hl-march 1s linear infinite,hl-pulse 1.6s ease-in-out infinite}"
    "@keyframes hl-march{to{stroke-dashoffset:-20}}"
    "@keyframes hl-pulse{50%{stroke-opacity:.35}}"
    "@media (prefers-reduced-motion:reduce){.hl{animation:none}}"
    "</style>"
)
FRAMES = []  # frames (x, y, w, h) of the picture being built, collected by hl()

FONT = "Inter, system-ui, 'Segoe UI', Roboto, Ubuntu, sans-serif"
SERIF = "Georgia, 'Times New Roman', serif"
GPT_FONT = "Ubuntu, " + FONT
MONO = "'DejaVu Sans Mono', Menlo, Consolas, monospace"
MCP_URL = "https://ai.subaro.pl/mcp/?key=lb1_683da2bc52f9…"

TXT, MUTED, LINK = "#ececec", "#9b9b9b", "#6aabf1"
GPT_LINK = "#339cff"
GREEN, ORANGE, HL = "#22c55e", "#e8a33d", "#ff7a1a"


# ---------- primitives ----------
def rect(x, y, w, h, fill="none", rx=0, stroke=None, sw=1, extra=""):
    s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"{s}{extra}/>'


def line(x1, y1, x2, y2, stroke="#333", sw=1):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}"/>'


def t(x, y, s, size=14, fill=TXT, weight=400, anchor="start", family=FONT, underline=False):
    """s: str, or list of (text, {attr overrides}) segments for mixed styling."""
    deco = ' text-decoration="underline"' if underline else ""
    nb = lambda v: escape(v).replace("  ", "\u00a0 ")   # SVG collapses runs of spaces
    if isinstance(s, str):
        body = nb(s)
    else:
        body = "".join(
            f'<tspan{"".join(f" {k}={chr(34)}{v}{chr(34)}" for k, v in a.items())}>{nb(p)}</tspan>'
            for p, a in s
        )
    return (f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" fill="{fill}" '
            f'font-weight="{weight}" text-anchor="{anchor}"{deco}>{body}</text>')


def text_w(s, size):
    """rough rendered width of a sans-serif string (used to place icons right after text)"""
    em = {**dict.fromkeys("ijl.,:;'|!", .25), **dict.fromkeys("frt-()", .34), " ": .26, "I": .28,
          **dict.fromkeys("mw", .8), **dict.fromkeys("MW", .86), "_": .45, "…": .8}
    return 1.12 * size * sum(em.get(ch, .64 if ch.isupper() else .56 if ch.isdigit() else .53) for ch in s)  # 1.12: calibrated against Chrome rendering


def svg(w, h, body, bg):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
            + (HL_STYLE + "\n" if HIGHLIGHT and FRAMES else "")
            + f'{rect(0, 0, w, h, bg)}\n' + "\n".join(body) + "\n</svg>\n")


def overlay(w, h, a=0.6):
    return rect(0, 0, w, h, f"rgba(0,0,0,{a})")


def hl(x, y, w, h, rx=8, pad=4):
    FRAMES.append((x - pad, y - pad, w + 2 * pad, h + 2 * pad))
    return rect(x - pad, y - pad, w + 2 * pad, h + 2 * pad, "none", rx + pad * 0.75, HL, 2 if pad < 4 else 2.5,
                ' stroke-dasharray="6 4" class="hl"') if HIGHLIGHT else ""


def focus(frames, width, height):
    """Area around all frames, padded, then widened or heightened to FOCUS_MIN_WIDTH and the ratio limits, inside the picture."""
    if not frames:
        return None
    x0 = min(f[0] for f in frames) - FOCUS_PAD
    y0 = min(f[1] for f in frames) - FOCUS_PAD
    x1 = max(f[0] + f[2] for f in frames) + FOCUS_PAD
    y1 = max(f[1] + f[3] for f in frames) + FOCUS_PAD

    def grow(lo, hi, size, limit):
        extra = max(0.0, size - (hi - lo)) / 2
        lo, hi = lo - extra, hi + extra
        if lo < 0:
            lo, hi = 0, hi - lo
        if hi > limit:
            lo, hi = max(0, lo - (hi - limit)), limit
        return lo, hi

    x0, x1 = grow(x0, x1, max(width * FOCUS_MIN_WIDTH, (y1 - y0) * FOCUS_MIN_RATIO), width)
    y0, y1 = grow(y0, y1, (x1 - x0) / FOCUS_MAX_RATIO, height)
    return {"x": round(x0), "y": round(y0), "w": round(x1 - x0), "h": round(y1 - y0), "width": width, "height": height}


# ---------- icons ----------
def i_search(x, y, c=MUTED):
    return (f'<circle cx="{x}" cy="{y}" r="5.5" fill="none" stroke="{c}" stroke-width="1.6"/>'
            + line(x + 4, y + 4, x + 8, y + 8, c, 1.6))


def i_close(x, y, c=TXT, s=6):
    return line(x - s, y - s, x + s, y + s, c, 1.6) + line(x - s, y + s, x + s, y - s, c, 1.6)


def i_chev_down(x, y, c=MUTED, s=4):
    return f'<polyline points="{x - s},{y - s / 2} {x},{y + s / 2} {x + s},{y - s / 2}" fill="none" stroke="{c}" stroke-width="1.5"/>'


def i_dots(x, y, c=MUTED):
    return "".join(f'<circle cx="{x + d}" cy="{y}" r="1.6" fill="{c}"/>' for d in (-6, 0, 6))


def i_check(x, y, c=TXT, s=5, sw=1.6):
    return f'<polyline points="{x - s},{y} {x - s / 3},{y + s * 0.7} {x + s},{y - s * 0.7}" fill="none" stroke="{c}" stroke-width="{sw}"/>'


def i_verified(x, y):
    return f'<circle cx="{x}" cy="{y}" r="6" fill="none" stroke="{MUTED}" stroke-width="1.2"/>' + i_check(x, y, MUTED, 3, 1.2)


def i_plus(x, y, c=TXT, s=7, sw=1.5):
    return line(x - s, y, x + s, y, c, sw) + line(x, y - s, x, y + s, c, sw)


def i_arrow(x, y, c=TXT, left=False):
    d = -1 if left else 1
    return line(x - 6 * d, y, x + 6 * d, y, c, 1.5) + \
        f'<polyline points="{x + 2 * d},{y - 4} {x + 6 * d},{y} {x + 2 * d},{y + 4}" fill="none" stroke="{c}" stroke-width="1.5"/>'


def i_filter(x, y, c=MUTED):
    return line(x - 7, y - 5, x + 7, y - 5, c, 1.4) + line(x - 4.5, y, x + 4.5, y, c, 1.4) + line(x - 2, y + 5, x + 2, y + 5, c, 1.4)


def i_info(x, y, c=MUTED):
    return f'<circle cx="{x}" cy="{y}" r="6.5" fill="none" stroke="{c}" stroke-width="1.3"/>' + line(x, y - 1, x, y + 3.5, c, 1.4) + f'<circle cx="{x}" cy="{y - 3.5}" r="0.9" fill="{c}"/>'


def i_claude_nav(name, x, y, c=TXT):
    """Claude settings sidebar icons (simplified line art, ~16px)"""
    st = f'fill="none" stroke="{c}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"'
    d = {
        "Account": f'<circle cx="{x}" cy="{y - 3.5}" r="3" {st}/>'
                   f'<path d="M{x - 5.5},{y + 6.5} v-1.5 a3,3 0 0 1 3,-3 h5 a3,3 0 0 1 3,3 v1.5 z" {st}/>',
        "Billing": f'<rect x="{x - 7}" y="{y - 5.5}" width="14" height="11" rx="2" {st}/>'
                   f'<path d="M{x - 7},{y - 1.5} h14 M{x - 4},{y + 2.5} h3" {st}/>',
        "Appearance": f'<path d="M{x},{y - 6.5} a6.5,6.5 0 1 0 0,13 c1.2,0 1.6,-1 1,-2 c-0.6,-1 0,-2 1.2,-2 h1.8 '
                      f'a2.5,2.5 0 0 0 2.5,-2.5 a6.5,6.5 0 0 0 -6.5,-6.5 z" {st}/>'
                      + "".join(f'<circle cx="{x + dx}" cy="{y + dy}" r="0.9" fill="{c}"/>' for dx, dy in ((-3, -0.5), (-1, -3.5), (2.5, -3))),
        "Your Claude": f'<path d="M{x - 5.5},{y + 3.5} a5.5,5.5 0 0 1 11,0 M{x - 7},{y + 6} h14 M{x},{y - 2} v-2.5 M{x - 1.5},{y - 4.5} h3" {st}/>',
        "Capabilities": f'<rect x="{x - 7}" y="{y - 3}" width="14" height="10" rx="2" {st}/>'
                        f'<path d="M{x - 3},{y - 3} v-2 a1,1 0 0 1 1,-1 h4 a1,1 0 0 1 1,1 v2" {st}/>',
        "Notifications": f'<path d="M{x - 5},{y + 3} v-3 a5,5 0 0 1 10,0 v3 l1.5,1.5 h-13 z M{x - 2},{y + 6} a2,2 0 0 0 4,0" {st}/>',
        "Privacy": f'<path d="M{x},{y - 7} l6,2.2 v4 c0,4 -2.7,6.3 -6,7.8 c-3.3,-1.5 -6,-3.8 -6,-7.8 v-4 z" {st}/>'
                   f'<rect x="{x - 2.2}" y="{y - 0.3}" width="4.4" height="3.6" rx="0.7" {st}/>'
                   f'<path d="M{x - 1.3},{y - 0.3} v-1.2 a1.3,1.3 0 0 1 2.6,0 v1.2" {st}/>',
        "Wellbeing": f'<path d="M{x},{y + 6} C{x - 8},{y + 1} {x - 7},{y - 6.5} {x - 3.2},{y - 6} C{x - 1.6},{y - 5.8} {x - 0.5},{y - 4.6} {x},{y - 3.6} '
                     f'C{x + 0.5},{y - 4.6} {x + 1.6},{y - 5.8} {x + 3.2},{y - 6} C{x + 7},{y - 6.5} {x + 8},{y + 1} {x},{y + 6} z" {st}/>',
        "Plugins": f'<g transform="translate({x},{y}) rotate(45)"><rect x="-4" y="-3" width="8" height="6" rx="2.5" {st}/>'
                   f'<path d="M-2,-3 v-3.5 M2,-3 v-3.5 M0,3 v4.5" {st}/></g>',
        "Code": f'<path d="M{x - 3.5},{y - 4} L{x - 7},{y} L{x - 3.5},{y + 4} M{x + 3.5},{y - 4} L{x + 7},{y} L{x + 3.5},{y + 4} M{x + 1.2},{y - 5.5} L{x - 1.2},{y + 5.5}" {st}/>',
    }
    return d[name]


def _st(c):
    return f'fill="none" stroke="{c}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"'


def i_claude_menu(name, x, y, c=TXT):
    """Claude 'Add' dropdown icons"""
    st = _st(c)
    d = {
        "Upload plugin": f'<path d="M{x - 6},{y + 6} h12 M{x},{y + 3} v-9 M{x - 3.5},{y - 2.5} L{x},{y - 6} L{x + 3.5},{y - 2.5}" {st}/>',
        "Add custom connector": f'<g transform="translate({x},{y}) rotate(-45)"><rect x="-7.5" y="-2.8" width="8.5" height="5.6" rx="2.8" {st}/>'
                                f'<rect x="-1" y="-2.8" width="8.5" height="5.6" rx="2.8" {st}/></g>',
        "Create a plugin": f'<g transform="translate({x},{y}) rotate(45)"><path d="M-2,-7 h4 v11 l-2,3 l-2,-3 z" {st}/></g>',
        "Create with Claude": f'<path d="M{x - 4},{y + 5.6} A6.5,6.5 0 1 0 {x - 5.6},{y + 3.3} L{x - 6.5},{y + 6.5} z" {st}/>',
        "Add marketplace": f'<circle cx="{x}" cy="{y}" r="7" {st}/><ellipse cx="{x}" cy="{y}" rx="3" ry="7" {st}/><path d="M{x - 7},{y} h14" {st}/>',
    }
    return d[name]


def i_gpt_nav(name, x, y, c=TXT):
    """ChatGPT settings sidebar icons (simplified line art)"""
    st = _st(c)
    user_in_circle = (f'<circle cx="{x}" cy="{y}" r="7" {st}/><circle cx="{x}" cy="{y - 1.5}" r="2.4" {st}/>'
                      f'<path d="M{x - 4.3},{y + 5} a4.5,4.5 0 0 1 8.6,0" {st}/>')
    shield = f'<path d="M{x},{y - 7} l6,2.2 v4 c0,4 -2.7,6.3 -6,7.8 c-3.3,-1.5 -6,-3.8 -6,-7.8 v-4 z" {st}/>'
    rays = "".join(f'<path d="M{x + 5 * cs:.2f},{y + 5 * sn:.2f} L{x + 7 * cs:.2f},{y + 7 * sn:.2f}" {st}/>'
                   for cs, sn in ((1, 0), (.707, .707), (0, 1), (-.707, .707), (-1, 0), (-.707, -.707), (0, -1), (.707, -.707)))
    d = {
        "Security and login": f'<circle cx="{x - 2}" cy="{y - 3}" r="2.8" {st}/><path d="M{x - 7},{y + 6.5} a5,5 0 0 1 10,0" {st}/>'
                              f'<path d="M{x + 2.5},{y - 5.5} a2.6,2.6 0 1 1 1,5 M{x + 4.5},{y + 1.5} a4,4 0 0 1 3,5" {st}/>',
        "Account": user_in_circle, "Parental controls": user_in_circle, "Trusted contact": user_in_circle,
        "Safety & wellbeing": shield, "Data controls": shield,
        "Usage": f'<path d="M{x - 5.5},{y + 5} A7,7 0 1 1 {x + 5.5},{y + 5}" {st}/><path d="M{x - 0.5},{y + 2} L{x + 2.5},{y - 2}" {st}/>',
        "Billing": f'<rect x="{x - 7}" y="{y - 5.5}" width="14" height="11" rx="2" {st}/><path d="M{x - 7},{y - 1.5} h14 M{x + 1},{y + 2.5} h3" {st}/>',
        "General": f'<circle cx="{x}" cy="{y}" r="5" {st}/><circle cx="{x}" cy="{y}" r="2" {st}/>' + rays,
        "Appearance": f'<circle cx="{x}" cy="{y}" r="3" {st}/>' + rays,
        "Notifications": f'<path d="M{x - 5},{y + 3} v-3 a5,5 0 0 1 10,0 v3 l1.5,1.5 h-13 z M{x - 2},{y + 6} a2,2 0 0 0 4,0" {st}/>',
        "Voice": f'<rect x="{x - 2.5}" y="{y - 7}" width="5" height="9" rx="2.5" {st}/><path d="M{x - 5},{y - 1} a5,5 0 0 0 10,0 M{x},{y + 4} v3" {st}/>',
        "Personalization": f'<circle cx="{x}" cy="{y}" r="7" {st}/><path d="M{x - 3},{y + 1} a3,3 0 1 0 3,-3" {st}/>',
        "Pets": f'<path d="M{x - 5.5},{y + 7} v-6 a5.5,5.5 0 0 1 11,0 v6 z" {st}/><circle cx="{x - 2}" cy="{y}" r="0.9" fill="{c}"/><circle cx="{x + 2}" cy="{y}" r="0.9" fill="{c}"/>',
        "Keyboard": f'<rect x="{x - 6.5}" y="{y - 6.5}" width="13" height="13" rx="3" {st}/><path d="M{x + 1},{y - 4} L{x - 2},{y + 0.5} h4 L{x - 1},{y + 4}" {st}/>',
        "Archived chats": f'<rect x="{x - 7}" y="{y - 6}" width="14" height="4" rx="1" {st}/><path d="M{x - 6},{y - 2} v7 a1,1 0 0 0 1,1 h10 a1,1 0 0 0 1,-1 v-7 M{x - 2},{y + 1.5} h4" {st}/>',
        "ChatGPT storage": f'<path d="M{x - 7},{y - 5} h5 l2,2 h7 v9 h-14 z M{x - 7},{y - 1} h14" {st}/>',
        "Plugins": f'<circle cx="{x}" cy="{y}" r="2.6" {st}/><path d="M{x + 2.6},{y} v1.5 a2,2 0 0 0 4,0 v-1.5 A6.6,6.6 0 1 0 {x + 3.5},{y + 5.8}" {st}/>',
        "Passwords": f'<circle cx="{x - 2}" cy="{y - 3}" r="2.8" {st}/><path d="M{x - 7},{y + 6.5} a5,5 0 0 1 7,-4.5" {st}/>'
                     f'<rect x="{x + 1.5}" y="{y + 2}" width="5.5" height="4.5" rx="1" {st}/><path d="M{x + 2.8},{y + 2} v-1.2 a1.45,1.45 0 0 1 2.9,0 v1.2" {st}/>',
    }
    return d[name]


def i_gpt_menu(name, x, y, c=MUTED):
    """ChatGPT 'Add' dropdown icons"""
    st = _st(c)
    d = {
        "Create plugin": f'<circle cx="{x}" cy="{y}" r="2.4" {st}/><path d="M{x + 2.4},{y} v1.3 a1.9,1.9 0 0 0 3.8,0 v-1.3 A6.2,6.2 0 1 0 {x + 3.3},{y + 5.4}" {st}/>',
        "Upload plugin archive": f'<path d="M{x + 1},{y + 6.5} h-5 a1.5,1.5 0 0 1 -1.5,-1.5 v-10 a1.5,1.5 0 0 1 1.5,-1.5 h5 l4,4 v3 M{x + 1},{y - 6.5} v4 h4" {st}/>'
                                 f'<path d="M{x + 4},{y + 2.5} v5 M{x + 1.5},{y + 5} h5" {st}/>',
        "Add custom MCP server": f'<path d="M{x - 6},{y - 1} L{x - 0.5},{y - 6.5} a2.1,2.1 0 0 1 3,3 L{x - 3},{y + 2} '
                                 f'M{x - 3.5},{y + 1.5} L{x + 1.5},{y - 3.5} a2.1,2.1 0 0 1 3,3 L{x - 0.5},{y + 4.5} a1.4,1.4 0 0 0 0,2 l1,1 '
                                 f'M{x - 1},{y - 1} L{x - 5.5},{y + 3.5} a1.4,1.4 0 0 0 0,2 l1,1" {st}/>',
    }
    return d[name]


def i_arrow_ne(x, y, c=MUTED, s=5):
    return line(x - s, y + s, x + s, y - s, c, 1.4) + f'<polyline points="{x - s * 0.2},{y - s} {x + s},{y - s} {x + s},{y + s * 0.2}" fill="none" stroke="{c}" stroke-width="1.4"/>'


def toggle(x, y, on):
    fill = "#257de0" if on else "#4c4c4c"
    cx = x + 24 if on else x + 10
    return rect(x, y, 34, 20, fill, 10) + f'<circle cx="{cx}" cy="{y + 10}" r="7.5" fill="#fff"/>'


def app_icon(x, y, color, letter, size=28, fg="#fff", rx=7, border=None):
    return (rect(x, y, size, size, color, rx, border, 1)
            + t(x + size / 2, y + size * 0.68, letter, size * 0.5, fg, 700, "middle"))


def legal_logo(x, y, size=44, bg="#171717", border="#333"):
    """pl_legal_base server icon (simplified green mountain mark)"""
    s = size
    p = (f"M{x + s * .22},{y + s * .66} L{x + s * .40},{y + s * .36} L{x + s * .56},{y + s * .62} "
         f"L{x + s * .66},{y + s * .46} L{x + s * .80},{y + s * .66} Z")
    return rect(x, y, s, s, bg, s * 0.22, border, 1) + f'<path d="{p}" fill="none" stroke="{GREEN}" stroke-width="{s * 0.06}" stroke-linejoin="round"/>'


def btn(x, y, w, h, label, fill="#3a3a3a", fg=TXT, rx=7, size=14, stroke=None, weight=500):
    return rect(x, y, w, h, fill, rx, stroke) + t(x + w / 2, y + h / 2 + size * 0.36, label, size, fg, weight, "middle")


def kbd(x, y, label, c=MUTED, border="#666", w=None):
    w = w or 7 * len(label) + 8
    return rect(x, y, w, 16, "none", 3, border) + t(x + w / 2, y + 12, label, 11, c, 400, "middle"), w


def wrap(x, y, lines, size=13, fill=MUTED, lh=20, **kw):
    return "".join(t(x, y + i * lh, ln, size, fill, **kw) for i, ln in enumerate(lines))


# =====================================================================
# CLAUDE
# =====================================================================
C_WORD_SP = 0.8
C_BG_PAGE, C_MODAL, C_SEL, C_LINE = "#0c0c0c", "#1f1f1f", "#3b3b3b", "#3a3a3a"
C_NAV = [("Account", 148), ("Billing", 181), None, ("Appearance", 238), ("Your Claude", 271),
         ("Capabilities", 304), ("Notifications", 337), ("Privacy", 370), ("Wellbeing", 403),
         None, ("Plugins", 460), ("Code", 493)]


def claude_settings(active, content):
    W, H = 1082, 886
    b = [rect(25, 33, 1022, 797, "#191919", 14),            # sidebar colour = modal frame
         rect(244, 76, 770, 754, C_MODAL), rect(1000, 76, 47, 754, C_MODAL, 14),
         rect(25, 33, 1022, 43, C_MODAL, 14), rect(25, 60, 1022, 16, C_MODAL),
         t(41, 60, "Settings", 15, TXT, 500), i_close(1024, 54),
         line(25, 76, 1047, 76, C_LINE), line(244, 76, 244, 830, C_LINE),
         rect(41, 93, 187, 28, "#252525", 7), i_search(59, 106), t(81, 112, "Search", 14, MUTED)]
    seps = iter((210, 432))
    for item in C_NAV:
        if item is None:
            y = next(seps)
            b.append(line(53, y, 216, y, C_LINE))
            continue
        name, y = item
        if name == active:
            b.append(rect(41, y - 15, 187, 32, C_SEL, 7))
        b += [i_claude_nav(name, 59, y + 1), t(81, y + 6, name, 14, TXT)]
    b += [t(45, 814, "API keys", 12, MUTED), i_arrow_ne(216, 809, MUTED)]
    return svg(W, H, b + content, C_BG_PAGE)


def claude_connectors_tab(filter_open=False):
    c = [rect(265, 93, 515, 28, "#252525", 7), i_search(285, 106), t(301, 112, "Filter your plugins", 14, MUTED),
         rect(788, 93, 203, 28, "#252525", 7), t(809, 112, "All", 14, TXT, 400, "middle"),
         rect(829, 93, 104, 28, "#555555", 7), t(881, 112, "Connectors", 14, TXT, 400, "middle"),
         t(961, 112, "Skills", 14, TXT, 400, "middle"),
         t(265, 156, "Not active", 15, TXT, 500)]
    if filter_open:
        c += [rect(999, 93, 28, 28, "#303030", 7),
              rect(853, 127, 174, 40, "#303030", 10, "#383838"), rect(859, 133, 162, 28, "#4f4f4f", 6),
              t(869, 152, "Created by you", 14, TXT), hl(859, 133, 162, 28, 6, 1)]
    c.append(i_filter(1013, 107, TXT if filter_open else MUTED))
    rows = [("Gmail", "#ea4335", "M"), ("Google Calendar", "#4285f4", "31"), ("Google Drive", "#34a853", "D")]
    for i, (name, col, letter) in enumerate(rows):
        y = 186 + i * 61
        c += [app_icon(268, y - 1, col, letter, 20, rx=5), t(309, y + 5, name, 14, TXT),
              i_verified(309 + text_w(name, 14) + 13, y),
              t(309, y + 25, "Connector  ·  By Google", 13, MUTED),
              btn(916, y - 5, 75, 28, "Connect", "#404040"), i_dots(1013, y + 9)]
        if i < 2:
            c.append(line(265, y + 39, 1027, y + 39, C_LINE))
    c.append(t(265, 379, "Browse plugins", 14, LINK, underline=True))
    return c


C_PLUG_BG = "#191919"
C_GRID = [
    [("Microsoft 365", "#f25022", "M", "Connect your Outlook mail, calendar, and files to Claude", "Connector  ·  By Anthropic"),
     ("Google Sheets", "#0f9d58", "S", "Read, analyze, and update your spreadsheets", "Connector  ·  By Google")],
    [("Canva", "#7d2ae8", "C", "Search, create, autofill, and export Canva designs", "Connector  ·  By Canva"),
     ("Slack", "#4a154b", "S", "Send messages, create canvases, and fetch Slack data", "Connector  ·  By Slack")],
    [("Notion", "#ffffff", "N", "Connect your Notion workspace to search, update, and…", "Connector  ·  By Notion"),
     ("Google Docs", "#4285f4", "D", "Edit, comment on, and summarize your documents", "Connector  ·  By Google")],
    [("Atlassian", "#0052cc", "A", "Search, read and update Jira, Confluence, Bitbucket, Loo…", "Connector  ·  By Atlassian"),
     ("Figma", "#a259ff", "F", "Generate diagrams and better code from Figma context", "Connector  ·  By Figma")],
    [("Superpowers", "#2a2a2a", "<>", "Core skills library for Claude Code: TDD, debugging,…", "Hook & skills  ·  obra/superpowers"),
     ("Google Slides", "#f4b400", "S", "Read, edit, and add slides to your presentations", "Connector  ·  By Google")],
    [("Supabase", "#1c1c1c", "S", "Manage databases, authentication, and storage", ""),
     ("Shopify", "#95bf47", "S", "Build, manage, and analyze your Shopify store", "")],
]


def claude_plugins_page(add_open=False):
    W, H = 1137, 769
    b = [t(105, 45, "Plugins", 26, TXT, 400, family=SERIF),
         i_dots(1051, 36),
         rect(105, 76, 643, 28, "#252525", 7), i_search(125, 89), t(141, 95, "Search", 14, MUTED),
         rect(756, 76, 202, 28, "#252525", 7), rect(756, 76, 43, 28, "#515151", 7),
         t(777, 95, "All", 14, TXT, 400, "middle"), t(849, 95, "Connectors", 14, TXT, 400, "middle"),
         t(928, 95, "Skills", 14, TXT, 400, "middle"), i_filter(981, 90),
         rect(1003, 76, 62, 28, "#f0f0f0", 7), t(1026, 95, "Add", 14, "#111", 500, "middle"), i_chev_down(1050, 90, "#111"),
         t(105, 159, "Your plugins", 15, TXT, 500), t(1042, 159, "Show all", 14, TXT, 400, "end"), i_arrow(1056, 154),
         t(105, 194, "Included: google-workspace, import-memory, morning and 1 more", 13, MUTED),
         t(105, 257, "Most used", 15, TXT, 500), t(1042, 257, "Show all", 14, TXT, 400, "end"), i_arrow(1056, 251)]
    for r, row in enumerate(C_GRID):
        y = 289 + r * 88
        for c, (name, col, letter, desc, meta) in enumerate(row):
            x = 105 + c * 500
            fg = "#111" if col == "#ffffff" else "#fff"
            b += [app_icon(x, y - 7, col, letter, 28, fg), t(x + 42, y + 4, name, 14, TXT), i_verified(x + 42 + text_w(name, 14) + 13, y - 1),
                  t(x + 42, y + 26, desc, 13, MUTED), t(x + 42, y + 46, meta, 13, MUTED)]
            if r < len(C_GRID) - 1:
                b.append(line(x, y + 64, x + 460, y + 64, C_LINE))
    if add_open:
        items = [("Upload plugin", 135), ("Add custom connector", 163), None, ("Create a plugin", 200),
                 ("Create with Claude", 228), None, ("Add marketplace", 265)]
        b += [rect(855, 110, 210, 170, "#303030", 12, "#383838"), rect(861, 144, 198, 28, "#4f4f4f", 6)]
        seps = iter((177, 241))
        for it in items:
            if it is None:
                y = next(seps)
                b.append(line(869, y, 1051, y, "#454545"))
                continue
            name, y = it
            b += [i_claude_menu(name, 879, y - 5), t(897, y, name, 14, TXT)]
        b.append(hl(861, 144, 198, 28, 6, 1))
    return W, H, b


def claude_modal(y, h, title, body):
    return [rect(81, y, 720, h, "#303030", 16, "#3a3a3a"), t(106, y + 40, title, 20, TXT, 500),
            i_close(768, y + 33), line(81, y + 65, 801, y + 65, "#444")] + body


def claude_add_url():
    W, H, b = claude_plugins_page()
    b.append(overlay(W, H))
    b += claude_modal(363, 333, "Add custom connector", [
        t(106, 451, "Connect Claude to a tool that isn’t in the directory, like your company’s own software or a server", 14, "#c8c8c8"),
        t(106, 471, [("you’re building. ", {}), ("Learn more", {"fill": LINK, "text-decoration": "underline"})], 14, "#c8c8c8"),
        t(106, 523, "Server URL", 14, TXT),
        rect(249, 503, 527, 30, "#3b3b3b", 7, "#257de0", 1.5), t(262, 523, MCP_URL, 14, TXT),
        hl(249, 503, 527, 30, 7),
        wrap(106, 574, ["Only use connectors from developers you trust. Anthropic does not control which tools developers make",
                        "available and cannot verify that they will work as intended or that they won’t change."], 13, MUTED, 17),
        t(106, 616, [("Building an MCP server? ", {}), ("Report issues and get updates on GitHub", {"fill": LINK, "text-decoration": "underline"})], 13, MUTED),
        btn(621, 643, 64, 28, "Cancel", "#4f4f4f"), btn(697, 643, 79, 28, "Continue", "#f0f0f0", "#111"),
        hl(697, 643, 79, 28, 7),
    ])
    return svg(W, H, b, C_PLUG_BG)


def claude_add_name():
    W, H, b = claude_plugins_page()
    b.append(overlay(W, H))
    b += claude_modal(343, 348, "Add custom connector", [
        t(106, 430, "Server URL", 14, TXT), t(250, 426, MCP_URL, 13, MUTED, family=MONO),
        t(106, 472, "Name", 14, TXT),
        rect(249, 453, 321, 30, "#3b3b3b", 7, "#257de0", 1.5), t(262, 473, "pl_legal_base", 14, TXT),
        hl(249, 453, 321, 30, 7),
        t(106, 528, "Sign-in method", 14, TXT),
        rect(249, 510, 321, 28, "#3a3a3a", 7), t(258, 529, "No sign-in", 14, TXT),
        rect(334, 515, 70, 18, "#4a4a4a", 9), t(369, 528, "Detected", 12, MUTED, 400, "middle"),
        i_chev_down(551, 524), i_info(586, 524),
        t(106, 584, "Other options", 14, TXT),
        rect(249, 566, 149, 48, "#4a4a4a", 7), i_plus(263, 590, TXT, 5),
        t(275, 585, "Add extra", 14, TXT), t(275, 605, "header", 14, TXT), i_info(415, 590),
        btn(672, 637, 50, 28, "Back", "#4f4f4f"), btn(731, 637, 45, 28, "Add", "#f0f0f0", "#111"),
        hl(731, 637, 45, 28, 7),
    ])
    return svg(W, H, b, C_PLUG_BG)


def claude_connector_details():
    W, H = 1137, 769
    tools = ["find_judgments, get_act_markdown, get_act_metadata,",
             "get_article, get_judgment, get_provision_by_id,",
             "list_case_law, list_provisions, resolve_citation,…"]
    b = [i_arrow(111, 34, TXT, left=True), t(125, 39, "Plugins", 14, TXT),
         legal_logo(105, 64, 44), t(165, 82, "pl_legal_base", 22, TXT, 500),
         t(165, 106, "Custom connector  ·  ai.subaro.pl", 14, MUTED),
         rect(913, 76, 72, 20, "#252525", 10), i_check(926, 86, MUTED, 4), t(938, 91, "Added", 12, MUTED),
         line(1005, 82, 1011, 76, MUTED, 1.4), line(1017, 82, 1011, 76, MUTED, 1.4), line(1011, 76, 1011, 88, MUTED, 1.4),
         f'<polyline points="1004,86 1004,93 1018,93 1018,86" fill="none" stroke="{MUTED}" stroke-width="1.4"/>',
         i_dots(1051, 86),
         t(148, 157, "Overview", 14, TXT, 400, "middle"), line(105, 166, 192, 166, TXT, 2),
         t(206, 157, "Permissions", 14, TXT), line(192, 166, 1064, 166, "#2c2c2c"),
         t(105, 211, "Connectors", 15, TXT, 500),
         rect(105, 227, 632, 192, "#202020", 12),
         legal_logo(119, 239, 22, "none", "none"), t(153, 254, "pl_legal_base", 14, TXT),
         i_check(581, 249, MUTED, 5), t(597, 254, "Connected", 13, MUTED), i_dots(687, 249), i_chev_down(713, 249),
         hl(568, 238, 102, 22, 6),
         t(153, 294, "Connector URL", 13, MUTED), t(321, 294, MCP_URL, 14, TXT),
         t(153, 334, "Tools", 13, MUTED), wrap(321, 334, tools, 14, TXT, 20),
         t(321, 402, "Show all 12", 13, TXT),
         t(777, 213, "Developer tier", 13, MUTED), rect(777, 221, 60, 20, "#333", 6), t(807, 236, "Custom", 12, MUTED, 400, "middle"),
         i_info(851, 231),
         t(777, 280, "Safety and access", 13, MUTED), t(777, 301, "Can send data to ai.subaro.pl", 14, TXT),
         t(777, 345, "Authorization", 13, MUTED), t(777, 366, "No sign-in required", 14, TXT)]
    return svg(W, H, b, C_PLUG_BG)


def claude_your_claude():
    c = [t(265, 156, "Instructions", 15, TXT, 500),
         t(265, 190, "Claude will keep these in mind for this and any of your associated accounts across chats and Cowork", 13.5, MUTED),
         t(265, 210, [("within ", {}), ("Anthropic’s guidelines", {"text-decoration": "underline"}), (". ", {}),
                      ("Learn more", {"text-decoration": "underline"})], 13.5, MUTED),
         rect(265, 228, 762, 88, "#2a2a2a", 8), t(277, 252, "e.g. keep explanations brief and to the point", 14, MUTED),
         hl(265, 228, 762, 88, 8),
         t(265, 383, "Memory", 15, TXT, 500)]
    rows = [("Generate memory from chats", [[("Allow Claude to generate memory from your chats. ", {}), ("Learn more", {"text-decoration": "underline"})]], ("toggle", True)),
            ("Include sensitive topics in memory", ["Allow Claude to save details about sensitive topics like health conditions or",
                                                    [("religious beliefs to memory. ", {}), ("Learn more", {"text-decoration": "underline"})]], ("toggle", False)),
            ("Claude’s memory", ["View, add to, edit, or delete what’s in memory."], ("btn", "Open")),
            ("Import memory from other AI providers", ["Bring relevant context and data from another AI provider to Claude. We’ll",
                                                      "provide a prompt you can use to fetch the memory from your other account."], ("btn", "Import")),
            ("Export memory", ["Download your memory as a .zip of Markdown files."], ("btn", "Export"))]
    y = 418
    for i, (title, desc, (kind, val)) in enumerate(rows):
        c += [t(265, y, title, 14, TXT), wrap(265, y + 23, desc, 13.5, MUTED, 20)]
        mid = y + 5 + 10 * (len(desc) - 1)
        if kind == "toggle":
            c.append(toggle(993, mid, val))
        else:
            w = 8 * len(val) + 16
            c.append(btn(1027 - w, mid - 4, w, 28, val, "#404040", TXT, 7, 13.5))
        y += 50 + 20 * len(desc)
        if i < len(rows) - 1:
            c.append(line(265, y - 22, 1027, y - 22, C_LINE))
    return claude_settings("Your Claude", ['<g transform="translate(0,-42)">'] + c + ["</g>"])


def claude_chat_approval():
    W, H = 1326, 781
    b = [t(8, 27, "Sprawdzanie możliwości pl_legal_base", 14, TXT), i_dots(280, 22),
         rect(686, 9, 178, 26, "#2a2a2a", 7), t(694, 27, [("Free plan · ", {"fill": MUTED}),
                                                          ("Upgrade", {"fill": LINK, "text-decoration": "underline"})], 14),
         i_close(848, 22, MUTED, 5), line(0, 44, W, 44, "#2c2c2c"),
         rect(770, 81, 372, 45, "#252525", 12), t(785, 109, "pl_legal_base - sprawdz co może dla mnie zrobić?", 14.5, TXT),
         f'<circle cx="420" cy="174" r="6.5" fill="none" stroke="{ORANGE}" stroke-width="1.5"/><circle cx="420" cy="174" r="4" fill="{ORANGE}"/>',
         rect(434, 164, 115, 21, "#2b2519", 10), t(491, 179, "Needs your input", 12.5, ORANGE, 400, "middle"), i_chev_down(559, 174),
         rect(442, 196, 700, 463, "none", 12, "#2a2a2a")]
    steps = ["Sprawdzanie, czy w pliku SAOS są orzeczenia", "Searched available tools", "Sprawdzanie wyszukiwania przepisów budowlanych"]
    for i, s in enumerate(steps):
        y = 219 + i * 37
        b += [t(454, y, [(s, {}), ("›", {"dx": "6", "font-size": "16"})], 14, MUTED), line(443, y + 13, 1141, y + 13, "#262626")]
    b += [t(454, 330, [("Resolve Citation  ", {"fill": MUTED}), ("Needs approval", {"fill": ORANGE})], 14),
          i_chev_down(454 + text_w("Resolve Citation  Needs approval", 14) + 3 * C_WORD_SP - 3, 325, ORANGE),
          rect(464, 347, 360, 291, "#1f1f1f", 12, "#2e2e2e"),
          legal_logo(620, 371, 48),
          t(644, 457, [("Claude wants to use ", {}), ("Resolve", {"font-weight": 600})], 14, TXT, 400, "middle"),
          t(644, 477, [("Citation", {"font-weight": 600}), (" from ", {}), ("pl_legal_base", {"font-weight": 600})], 14, TXT, 400, "middle"),
          btn(488, 507, 312, 28, "", "#404040"), btn(488, 547, 312, 28, "", "#404040"), btn(488, 587, 312, 28, "", "#efefef")]
    for y, label, keys, fg in [(507, "Deny", ["Esc"], TXT), (547, "Always allow", ["Ctrl", "Shift", "⏎"], TXT),
                               (587, "Allow once", ["Ctrl", "⏎"], "#111")]:
        kw = sum(6.3 * len(k) + 8 + 3 for k in keys) - 3
        lw = text_w(label, 14) / 1.12 * 1.05 + label.count(" ") * C_WORD_SP
        x0 = 644 - (lw + 6 + kw) / 2
        b.append(t(x0, y + 19, label, 14, fg))
        kx = x0 + lw + 6
        for k in keys:
            s, w = kbd(kx, y + 6, k, *(("#444", "#888") if fg == "#111" else ()), w=6.3 * len(k) + 8)
            b.append(s)
            kx += w + 3
    b.append(hl(488, 547, 312, 28, 7))
    return svg(W, H, b, "#191919")


# =====================================================================
# CHATGPT
# =====================================================================
G_BG = "#000000"
G_ROWS = [
    ("Popular", 152, [
        (("Gmail", "#ea4335", "M", "Read and manage Gmail"), ("Google Drive", "#34a853", "D", "Drive, Docs, Sheets or Slides")),
        (("Google Calendar", "#4285f4", "31", "Manage Google Calendar events"), ("Outlook Email", "#0078d4", "O", "Triage Outlook inboxes")),
        (("GitHub", "#ffffff", "GH", "Triage PRs, issues, CI, and publish flows"), ("Health", "#e0201b", "♥", "Explore your health data")),
    ]),
    ("New & Noteworthy", 446, [
        (("Shop", "#5a31f4", "S", "Shop millions of stores"), ("Booking.com", "#003580", "B.", "Find all best stays and more.")),
        (("iCloud Mail", "#1e90ff", "@", "Read and manage iCloud email"), ("iCloud Calendar", "#ffffff", "1", "Read and manage iCloud events")),
        (("ElevenLabs", "#111111", "II", "Voice agents and media"), ("Tripsy", "#f5a623", "T", "Plan and organize your trips")),
    ]),
    ("Small Business", 740, [
        (("Dropbox", "#0061ff", "D", "Store and share files"), ("HubSpot", "#ff7a59", "H", "Insights to action in HubSpot")),
        (("Stripe", "#635bff", "S", "Accept payments, grow revenue."), ("Canva", "#00c4cc", "C", "Create, review, edit designs")),
        (("Gusto", "#f45d48", "g", "People and payroll, made easy"), ("Ads Manager", "#333333", "A", "Manage ads and performance")),
    ]),
]


def gpt_plugins_page(H=781, add_open=False):
    W = 1326
    b = [t(324, 50, "Plugins", 23, TXT),
         rect(760, 23, 240, 36, "none", 18, "#444"), i_search(782, 40, TXT), t(800, 46, "Search plugins", 14, MUTED),
         rect(1012, 23, 80, 36, "#efefef", 18), t(1040, 46, "Add", 14, "#111", 500, "middle"), i_chev_down(1067, 41, "#111"),
         rect(324, 79, 80, 36, "#222", 18), t(364, 102, "Plugins", 14, TXT, 400, "middle"), t(441, 102, "Skills", 14, TXT, 400, "middle"),
         t(984, 102, "Manage", 14, MUTED, 400, "middle"), i_arrow_ne(1021, 97, MUTED, 3.5), line(1049, 88, 1049, 106, "#444"), i_filter(1074, 97)]
    for title, ty, rows in G_ROWS:
        if ty > H:
            break
        b.append(t(324, ty, [(title, {}), ("›", {"dx": "8", "fill": MUTED, "font-size": "20"})], 18, TXT))
        for r, row in enumerate(rows):
            y = ty + 51 + r * 72.5
            if y - 20 > H:
                break
            for c, (name, col, letter, desc) in enumerate(row):
                x = 324 + c * 404
                fg = "#111" if col == "#ffffff" else "#fff"
                b += [app_icon(x, y - 5, col, letter, 36, fg, 8, "#333"), t(x + 47, y + 6, name, 16, TXT),
                      t(x + 47, y + 30, desc, 14, MUTED),
                      i_info(x + 346, y + 13) if name == "Health" else i_plus(x + 346, y + 13, TXT, 7)]
    if add_open:
        b += [rect(875, 65, 215, 127, "#2a2a2a", 14, "#3a3a3a"), rect(885, 146, 196, 36, "#3d3d3d", 10)]
        for name, y in [("Create plugin", 92), ("Upload plugin archive", 128), ("Add custom MCP server", 164)]:
            b += [i_gpt_menu(name, 905, y - 1), t(921, y + 4, name, 14, TXT)]
        b.append(hl(885, 146, 196, 36, 10, 1))
    return W, H, b


def gpt_add_mcp():
    W, H, b = gpt_plugins_page(968)
    b.append(overlay(W, H, 0.65))
    inp = lambda y, h, s, fill=TXT: rect(257, y, 560, h, "#303030", 8, "#595959") + t(268, y + h / 2 + 5, s, 14, fill)
    b += [rect(237, 156, 600, 667, "#2c2c2c", 24),
          t(257, 197, "Add custom MCP server", 19, TXT, 500), i_close(809, 185, MUTED, 4),
          rect(257, 217, 40, 40, "#303030", 8, "#595959"), i_plus(277, 237, TXT, 7),
          t(309, 231, "Icon (optional)", 14, TXT), t(309, 253, "PNG only. Best results at 256 × 256 px or larger. Max file size: 10 KB", 12, MUTED),
          t(257, 287, "Name", 14, TXT), inp(297, 36, "pl_legal_base"), hl(257, 297, 560, 36, 8),
          t(257, 363, "Description (optional)", 14, TXT), inp(373, 38, "Explain what it does in a few words", MUTED),
          t(257, 445, "Connection", 14, TXT, 500),
          rect(679, 427, 138, 28, "#0d0d0d", 9), rect(682, 430, 76, 22, "#000", 7),
          t(720, 445, "Server URL", 11.5, TXT, 400, "middle"), t(788, 445, "Tunnel", 11.5, MUTED, 400, "middle"),
          inp(463, 36, MCP_URL), hl(257, 463, 560, 36, 8),
          t(257, 529, "Authentication", 14, TXT), inp(539, 36, "No authentication"),
          rect(257, 591, 560, 46, "#0c0502", 8, "#441a02"),
          f'<path d="M282,606.5 L289.5,619.5 L274.5,619.5 Z" fill="none" stroke="#c54a06" stroke-width="1.5" stroke-linejoin="round"/>'
          f'<path d="M282,611 v4" stroke="#c54a06" stroke-width="1.5" stroke-linecap="round"/><circle cx="282" cy="617.4" r="0.9" fill="#c54a06"/>',
          t(302, 618, [("Custom MCP servers introduce risk. ", {}), ("Learn more", {"text-decoration": "underline"})], 14, TXT),
          rect(257, 649, 560, 106, "#030303", 14, "#1a1a1a"),
          rect(274, 694, 16, 16, "#303030", 3, "#595959"), i_check(282, 702, "#fff", 4.5, 1.8),
          t(302, 680, "I understand and want to continue", 14, TXT, 500),
          wrap(302, 702, ["Only connect to MCP servers you trust. An untrusted server may access or steal information",
                          "shared through app use, or trick ChatGPT into using tools in unintended ways, including",
                          "changing or deleting data."], 12, MUTED, 16),
          hl(274, 694, 16, 16, 3),
          t(257, 790, "Read the guide", 16, TXT, underline=True),
          btn(580, 767, 76, 36, "Cancel", "#303030", TXT, 18, 14, "#595959", 400),
          btn(669, 767, 148, 36, "Create as a plugin", "#efefef", "#111", 18, 14, None, 400),
          hl(669, 767, 148, 36, 18)]
    return svg(W, H, b, G_BG)


def gpt_connect_confirm():
    W, H, b = gpt_plugins_page(968)
    b.append(overlay(W, H, 0.55))
    para = [
        [[("ChatGPT may share relevant memories (if enabled)", {})], [("and chats with this app to support interactions with", {})],
         [("it. pl_legal_base's use of this data is subject to their", {})], [("terms and privacy policy.", {})]],
        [[("If you have ", {}), ("Suggested prompts", {"font-weight": 700}), (" enabled, data from", {})],
         [("this app may be used to proactively provide helpful", {})], [("information or suggestions.", {})]],
        [[("Information from this app may be used to improve", {})], [("our models if it is used to inform your conversations", {})],
         [("with ChatGPT and you have ", {}), ("Improve the model for", {"font-weight": 700})],
         [("everyone", {"font-weight": 700}), (" enabled. You can disconnect pl_legal_base", {})],
         [("in settings to stop new access, or delete your", {})], [("conversations that include data from pl_legal_base.", {})],
         [("Learn more", {"font-weight": 700})]],
    ]
    b += [rect(361, 237, 353, 599, "#2b2b2b", 24),
          rect(505, 270, 64, 64, "#111", 14), f'<circle cx="537" cy="302" r="26" fill="{GREEN}"/>', i_check(537, 302, "#fff", 11, 4),
          f'<circle cx="671" cy="280" r="18" fill="#1a1a1a"/>', i_close(671, 280, TXT, 5),
          t(537, 369, "pl_legal_base", 18, TXT, 500, "middle"), t(537, 394, "Learn more", 13, MUTED, 400, "middle", underline=True)]
    y = 436
    for p in para:
        for ln in p:
            b.append(t(393, y, ln, 12, MUTED))
            y += 16
        y += 16
    b += [btn(393, 704, 288, 44, "Connect pl_legal_base", "#efefef", "#111", 22, 14, None, 400),
          btn(393, 760, 288, 44, "Cancel", "#efefef", "#111", 22, 14, None, 400),
          hl(393, 704, 288, 44, 22)]
    return svg(W, H, b, G_BG)


G_SIDEBAR = [("Account", 200, ["Security and login", "Account", "Parental controls", "Trusted contact", "Safety & wellbeing", "Usage", "Billing"]),
             ("App", 508, ["General", "Appearance", "Notifications", "Voice", "Personalization", "Pets", "Keyboard"]),
             ("Data & Privacy", 816, ["Archived chats", "ChatGPT storage", "Data controls"]),
             ("Integrations", 980, ["Plugins", "Passwords"])]


def gpt_settings(content, active="Personalization"):
    W, H = 1557, 1073
    b = [line(340, 0, 340, H, "#222"),
         i_arrow(26, 16, TXT, left=True), t(42, 21, "Back to app", 14, TXT),
         rect(7, 50, 327, 36, "none", 18, "#444"), i_search(28, 67, TXT), t(47, 73, "Search", 14, MUTED),
         t(16, 113, "Profile", 14, MUTED),
         f'<circle cx="26" cy="147" r="10" fill="#8e5bd6"/>', t(26, 151, "U", 10, "#fff", 700, "middle"),
         t(42, 152, "User", 14, TXT), i_arrow_ne(318, 147, MUTED)]
    for sec, y0, items in G_SIDEBAR:
        b.append(t(16, y0 + 5, sec, 14, MUTED))
        for i, it in enumerate(items):
            y = y0 + 39 + i * 36
            if it == active:
                b.append(rect(7, y - 17, 327, 35, "#2a2a2a", 8))
            b += [i_gpt_nav(it, 26, y), t(42, y + 5, it, 14, TXT)]
    return svg(W, H, b + content, G_BG)


def gpt_toggle(x, y, on):
    """ChatGPT switch: 32x20 track, 16px knob (colors sampled from the original screenshot)"""
    return rect(x, y, 32, 20, "#0285ff" if on else "#181818", 10) + f'<circle cx="{x + 22.5 if on else x + 9.5}" cy="{y + 10}" r="8" fill="#fff"/>'


def gpt_personalization():
    sep = "#262626"
    c = [line(714, 16, 1482, 16, sep)]
    for y, title, desc in [(40, "Visual answers", "Choose between standard replies and replies with more visual or interactive content"),
                           (112, "Headers and lists", "Choose how often replies use headings and lists")]:
        c += [t(714, y + 5, title, 14, TXT, 500), t(714, y + 29, desc, 14, MUTED),
              rect(1388, y - 5, 94, 36, "#303030", 18, "#444"), t(1401, y + 18, "Default", 14, TXT), i_chev_down(1462, y + 13)]
        if y == 40:
            c.append(line(714, 88, 1482, 88, sep))
    c += [t(714, 229, "Custom instructions", 16, TXT, 500), line(714, 252, 1482, 252, sep),
          t(714, 281, "ChatGPT", 14, TXT, 500),
          t(714, 305, [("Give ChatGPT extra instructions and context for all chats. ", {}), ("Learn more", {"fill": GPT_LINK})], 14, MUTED),
          btn(1431, 271, 51, 34, "Edit", "#0c0c0c", TXT, 17, 14, None, 400), hl(1431, 271, 51, 34, 17),
          line(714, 324, 1482, 324, sep),
          t(714, 353, "Codex", 14, TXT, 500), t(714, 377, "Applies to Codex Cloud chats on desktop and web", 14, MUTED),
          btn(1431, 343, 51, 34, "Edit", "#0c0c0c", TXT, 17, 14, None, 400),
          t(714, 465, "Additional ChatGPT settings", 16, TXT, 500), line(714, 488, 1482, 488, sep)]
    rows = [("Fast answers", ["ChatGPT can sometimes use its general knowledge to give fast, in-depth answers. These",
                              "aren’t personalized and don’t use your memory."], True, False),
            ("Personalized suggestions", ["Let ChatGPT personalize suggestions across devices using chats, Pages, files, and connected",
                                          "apps you can access"], True, False),
            ("Reference record history", ["Let ChatGPT reference all previous recording transcripts and notes when responding."], False, True),
            ("Web search", ["Let ChatGPT automatically search the web for answers"], True, False),
            ("ChatGPT Voice", ["Enable Voice in ChatGPT"], True, False),
            ("Space search", ["Allow ChatGPT to automatically search Space files for answers"], True, False),
            ("Connector search", ["Let ChatGPT automatically search connected sources for answers"], True, False)]
    y = 517
    for title, desc, on, learn_more in rows:
        n = len(desc) + learn_more
        c += [t(714, y, title, 14, TXT, 500), wrap(714, y + 24, desc, 14, MUTED, 20)]
        if learn_more:
            c.append(t(714, y + 24 + 20 * len(desc), "Learn more", 14, GPT_LINK))
        c.append(gpt_toggle(1450, y - 2 + 10 * (n - 1), on))   # switch centered on the text block
        y += 52 + 20 * n
        if y < 1060:
            c.append(line(714, y - 29, 1482, y - 29, sep))
    return gpt_settings(c)


def gpt_custom_instructions():
    c = [i_arrow(381, 16, TXT, left=True), t(395, 21, "Back", 14, TXT),
         t(714, 84, "ChatGPT custom instructions", 24, TXT),
         t(714, 111, [("Give ChatGPT extra instructions and context for all chats. ", {}), ("Learn more", {"fill": GPT_LINK})], 14, MUTED),
         rect(714, 149, 768, 278, "#303030", 4, "#3b82f6", 1.5), t(726, 172, "e.g., Keep answers brief", 14, MUTED),
         hl(714, 149, 768, 278, 4)]
    for y, label, ph in [(484, "Nickname", "What should ChatGPT call you?"), (570, "Occupation", "What do you do?"),
                         (656, "More about you", "Interests, values, or preferences to keep in mind")]:
        c += [t(714, y, label, 14, TXT, 500), rect(714, y + 13, 768, 38, "none", 6, "#444"), t(727, y + 37, ph, 14, MUTED)]
    return gpt_settings(c)


# =====================================================================
FILES = {
    "claude/01_settings_plugins_connectors.svg": lambda: claude_settings("Plugins", claude_connectors_tab()),
    "claude/02_settings_filter_created_by_you.svg": lambda: claude_settings("Plugins", claude_connectors_tab(True)),
    "claude/03_plugins_page.svg": lambda: svg(*claude_plugins_page(), C_PLUG_BG),
    "claude/04_add_menu_custom_connector.svg": lambda: svg(*claude_plugins_page(True), C_PLUG_BG),
    "claude/05_add_connector_server_url.svg": claude_add_url,
    "claude/06_add_connector_name.svg": claude_add_name,
    "claude/07_connector_added_details.svg": claude_connector_details,
    "claude/08_settings_your_claude_instructions.svg": claude_your_claude,
    "claude/09_chat_tool_approval.svg": claude_chat_approval,
    "chatgpt/01_plugins_page.svg": lambda: svg(*gpt_plugins_page(), G_BG),
    "chatgpt/02_add_menu_custom_mcp_server.svg": lambda: svg(*gpt_plugins_page(add_open=True), G_BG),
    "chatgpt/03_add_custom_mcp_server_form.svg": gpt_add_mcp,
    "chatgpt/04_connect_confirmation.svg": gpt_connect_confirm,
    "chatgpt/05_settings_personalization.svg": gpt_personalization,
    "chatgpt/06_custom_instructions_edit.svg": gpt_custom_instructions,
}

if __name__ == "__main__":
    focus_areas = {}
    for name, fn in FILES.items():
        if name in UNUSED:
            continue
        p = OUT / name
        p.parent.mkdir(parents=True, exist_ok=True)
        FRAMES.clear()
        out = fn()
        size = out.split('viewBox="0 0 ', 1)[1].split('"', 1)[0].split()
        area = focus(FRAMES, float(size[0]), float(size[1]))
        if area:
            focus_areas[name] = area
        if name.startswith("claude/"):   # Claude's UI font has wider spaces than the fallback sans-serif
            out = out.replace("<svg ", f'<svg word-spacing="{C_WORD_SP}" ', 1)
        else:                            # ChatGPT screenshots were rendered with Ubuntu on this machine
            out = out.replace(f'font-family="{FONT}"', f'font-family="{GPT_FONT}"')
        p.write_text(out, encoding="utf-8")
        print("wrote", p.relative_to(ROOT))
    FOCUS_FILE.write_text(json.dumps(focus_areas, indent=2) + "\n", encoding="utf-8")
    print("wrote", FOCUS_FILE.relative_to(ROOT))
