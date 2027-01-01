#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
从任意中文字体提取字形轮廓，生成 splash.js 里 GLYPHS 需要的数据。

用法：
  python3 gen_glyphs.py --font /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc \
                        --index 2 --text 星特万创

  --font   字体文件（.ttf / .otf / .ttc）
  --index  .ttc 里的子字体序号（见 --list）；.ttf 不用填，默认 0
  --text   要提取的字，按顺序
  --list   只列出 .ttc 内各子字体，不提取

输出是一段可直接替换 splash.js 中 `var GLYPHS = [...]` 的 JS 代码。
依赖：pip install fonttools
"""
import argparse
import json
import re
import sys

try:
    from fontTools.ttLib import TTFont, TTCollection
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.boundsPen import BoundsPen
except ImportError:
    sys.exit('缺少 fontTools，请先执行：pip install fonttools')

SIZE = 1000.0  # 字形框边长，与 splash.css 的 --bfs-stroke 同一坐标系


def load_font(path, index):
    if path.lower().endswith('.ttc'):
        col = TTCollection(path)
        return col.fonts[index]
    return TTFont(path)


def list_faces(path):
    col = TTCollection(path)
    for i, f in enumerate(col.fonts):
        try:
            name = f['name'].getDebugName(4) or f['name'].getDebugName(1)
        except Exception:
            name = '(unknown)'
        print('%2d  %s' % (i, name))


def glyph_js(font, ch):
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    gname = cmap.get(ord(ch))
    if not gname:
        sys.exit('字体里没有这个字：%s' % ch)

    bp = BoundsPen(gs)
    gs[gname].draw(bp)
    if not bp.bounds:
        sys.exit('字形没有轮廓：%s' % ch)
    x0, y0, x1, y1 = bp.bounds

    sp = SVGPathPen(gs)
    # y 轴翻转 + 按字面外框居中到 SIZE×SIZE
    tp = TransformPen(sp, (1, 0, 0, -1, SIZE / 2 - (x0 + x1) / 2, SIZE / 2 + (y0 + y1) / 2))
    gs[gname].draw(tp)
    d = sp.getCommands()

    # 按墨迹子轮廓切开，再按 上→下、左→右 排序，逐段描边才自然
    subs = [p for p in re.split(r'(?=M)', d) if p.strip()]

    def key(p):
        m = re.match(r'M\s*(-?[\d.]+)[ ,](-?[\d.]+)', p)
        return (float(m.group(2)), float(m.group(1))) if m else (1e9, 1e9)

    subs.sort(key=key)
    return '    { c: %s, subs: [%s] }' % (
        json.dumps(ch, ensure_ascii=False),
        ', '.join(json.dumps(s) for s in subs),
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--font', required=False)
    ap.add_argument('--index', type=int, default=0)
    ap.add_argument('--text', default='星特万创')
    ap.add_argument('--list', action='store_true')
    a = ap.parse_args()

    if not a.font:
        ap.error('请用 --font 指定字体文件')
    if a.list:
        list_faces(a.font)
        return

    font = load_font(a.font, a.index)
    rows = [glyph_js(font, ch) for ch in a.text]
    print('  var GLYPHS = [')
    print(',\n'.join(rows))
    print('  ];')


if __name__ == '__main__':
    main()
