#!/usr/bin/env python3
"""把主文件（云间气球.html，音频走 CDN 直链的单文件版）转成仓库版 index.html。

用法：
    python3 tools/build.py ../云间气球.html

做三件事，全部是幂等的：
  1. 把 14 段音效与 5 首配乐的 CDN 直链换成 assets/audio/ 下的相对路径；
  2. 补一个内联 SVG favicon（原先会请求 /favicon.ico 得到 404）；
  3. 其余代码原样保留，保证仓库版与线上版只有音频来源不同。
"""
import os
import sys

MEDIA = 'https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/'

SFX = {
    'bird_fly': 'WwsTbb0eBorPpSxwxdScksAjnAh',
    'bump': 'IFCVbMgI7oE2bVx8ilecCQ5wnuc',
    'glass_shatter': 'ZFjrbjeStojqWHxiINfcW2MynHV',
    'glass_tap': 'NmzbbygVVo0yXkxCB0FctxT1nge',
    'ice_crack': 'Zg1FbzZkXo3V8txSQDvcc8pDnYg',
    'ice_shatter': 'Aks2btEVJoRdZ2xsuYacdkG7n1e',
    'ice_tap': 'SHQ5bDxJkoxMOGxQJLGc8soUnaf',
    'paper_tap': 'LFw8bTj6YoA66lxIEJqc66tEnLb',
    'pop': 'YqakbxYRto2SESx6qBccJePonyd',
    'power': 'PyHHbaFhUo5SS2x47JBcP9EVnTd',
    'rope_snap': 'BzoKbQ3E9o87HrxDSrjc4O4hnXf',
    'star': 'A4wmbVNPMoGuStxMwErcMZmenrN',
    'wood_break': 'WjxtbyfdtoaxuBx2tGGcJWYGnWg',
    'wood_tap': 'Eg9ZbsJRYovYqUxNkSvcibTMnfc',
}

BGM = {
    'GvOrbuFj5oJHRExlWyGcsaZvnze': 'sky_loop.mp3',
    'NlEgb7WXGoX28tx7OexcCpq7nFb': 'cn_loop.mp3',
    'DkwRbV7qCoIBXXxh9TZcVThOnof': 'jp_loop.mp3',
    'LH5Jb94QsoQ5iNxkB54caXFdnMb': 'eg_loop.mp3',
    'CQ1ubnqv4oFa4OxOwDAcjp3tntd': 'no_loop.mp3',
}

FAVICON = ('<link rel="icon" href="data:image/svg+xml,'
           "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
           "%3Ccircle cx='16' cy='13' r='9' fill='%23FF6A00'/%3E"
           "%3Cpath d='M13 21h6l-1 4h-4z' fill='%23FF6A00'/%3E%3C/svg%3E\">")


def build(src_path, out_path):
    html = open(src_path, encoding='utf-8').read()
    n_sfx = n_bgm = 0

    for name, token in SFX.items():
        url = MEDIA + token
        n_sfx += html.count(url)
        html = html.replace(url, 'assets/audio/sfx/%s.mp3' % name)

    for token, filename in BGM.items():
        url = MEDIA + token
        n_bgm += html.count(url)
        html = html.replace(url, 'assets/audio/bgm/%s' % filename)

    if 'rel="icon"' not in html:
        head = html.find('</title>')
        if head > 0:
            head += len('</title>')
            html = html[:head] + '\n' + FAVICON + html[head:]

    leftover = html.count('/all_by_mount_point/')
    open(out_path, 'w', encoding='utf-8').write(html)
    print('音效替换 %d 处，配乐替换 %d 处，残留直链 %d 处 -> %s'
          % (n_sfx, n_bgm, leftover, out_path))
    return leftover


if __name__ == '__main__':
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(base, '..', '云间气球.html')
    out = os.path.join(base, 'index.html')
    left = build(src, out)
    if left:
        print('注意：仍有 %d 条外部音频直链，需要补映射表' % left)
        sys.exit(1)
