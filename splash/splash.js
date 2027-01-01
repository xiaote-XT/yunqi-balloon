/* ============================================================
   星特万创 · 描边开屏组件（BF Splash）
   无依赖、不加载网络字体：字形是内置的矢量轮廓。
   用法：<div id="splash"></div> + <link splash.css> + <script splash.js>
   详见 README.md
   ============================================================ */
(function (root, doc) {
  'use strict';

  /* ---------------- 可调参数 ---------------- */
  var CFG = {
    host: 'splash',          /* 容器 id */
    minMs: 4200,             /* 最短展示时长（毫秒） */
    holdMs: 1500,            /* 动画播完后额外静止停留时长 */
    firstMs: 5000,           /* 兼容旧参数：不再区分第几次，仅保留字段 */
    nextMs: 5000,            /* 兼容旧参数：不再区分第几次，仅保留字段 */
    storageKey: 'bf_splash_v1',
    sync: true,              /* 四个字同步描画：同时起笔、同时收笔 */
    drawMs: 1600,            /* 同步模式下每个字的总描画时长（各段均分） */
    partMs: 320,             /* 非同步模式：每一段轮廓画完耗时 */
    charGap: 130,            /* 非同步模式：字与字之间的起始延迟 */
    fillDelay: 0,            /* 描完立刻开始填充：描边不许先退场，实心要跟着线一起出现 */
    fillMs: 620,             /* 实心字渐显时长 */
    strokeOut: 620,          /* 等实心填满之后再收线（此时线已被实心盖住，收线本身看不见） */
    strokeOutMs: 200,        /* 收线时长 */
    fadeMs: 760,             /* 点击跳过/到时淡出时长 */
    accentIndex: 1           /* 高亮字下标（0 起），-1 表示不高亮 */
  };

  /* ---------------- 字形数据 ----------------
     units：字形框 1000×1000（已按字面居中、y 轴翻转成 SVG 坐标）
     subs ：墨迹子轮廓，按"上→下、左→右"排序，用于逐段描边
     换字请用 gen_glyphs.py 重新生成这一段
  ------------------------------------------- */
  var GLYPHS = [
    { c: "星", subs: ["M166.0 61.0V434.0H213.0C176.0 512.0 113.0 589.0 46.0 639.0C75.0 655.0 124.0 692.0 147.0 713.0C177.0 686.0 209.0 651.0 239.0 613.0H452.0V674.0H193.0V768.0H452.0V836.0H69.0V939.0H954.0V836.0H576.0V768.0H845.0V674.0H576.0V613.0H890.0V513.0H576.0V452.0H452.0V513.0H306.0C317.0 495.0 326.0 476.0 335.0 458.0L252.0 434.0H852.0V61.0Z","M284.0 152.0H728.0V204.0H284.0Z","M284.0 289.0H728.0V343.0H284.0Z"] },
    { c: "特", subs: ["M79.0 109.0C72.0 231.0 55.0 362.0 28.0 442.0C52.0 452.0 96.0 473.0 116.0 487.0C128.0 447.0 139.0 396.0 148.0 340.0H203.0V553.0C142.0 569.0 87.0 583.0 43.0 593.0L68.0 715.0L203.0 674.0V970.0H317.0V639.0L404.0 612.0L395.0 501.0L317.0 522.0V340.0H394.0V225.0H317.0V31.0H203.0V225.0H164.0L173.0 127.0Z","M460.0 679.0C502.0 727.0 551.0 794.0 571.0 837.0L662.0 775.0C640.0 732.0 589.0 670.0 547.0 625.0H750.0V834.0C750.0 847.0 745.0 850.0 729.0 851.0C714.0 851.0 660.0 851.0 612.0 849.0C628.0 882.0 643.0 934.0 647.0 968.0C720.0 968.0 776.0 966.0 814.0 948.0C853.0 929.0 864.0 896.0 864.0 836.0V625.0H962.0V515.0H864.0V424.0H972.0V313.0H750.0V228.0H929.0V119.0H750.0V30.0H636.0V119.0H462.0V228.0H636.0V313.0H405.0V424.0H750.0V515.0H424.0V625.0H544.0Z"] },
    { c: "万", subs: ["M78.5 65.5V182.5H312.5C305.5 425.5 297.5 692.5 38.5 837.5C70.5 860.5 107.5 902.5 125.5 934.5C312.5 821.5 385.5 648.5 415.5 462.5H749.5C738.5 676.5 723.5 776.5 696.5 800.5C683.5 811.5 671.5 813.5 649.5 813.5C619.5 813.5 551.5 813.5 481.5 807.5C504.5 840.5 521.5 891.5 524.5 925.5C590.5 928.5 659.5 929.5 699.5 924.5C744.5 919.5 776.5 909.5 806.5 874.5C845.5 829.5 863.5 708.5 878.5 399.5C879.5 383.5 880.5 346.5 880.5 346.5H430.5C434.5 291.5 437.5 236.5 438.5 182.5H961.5V65.5Z"] },
    { c: "创", subs: ["M324.5 30.0C271.5 158.0 166.5 293.0 44.5 375.0C70.5 395.0 111.5 438.0 130.5 464.0L161.5 439.0V806.0C161.5 923.0 197.5 955.0 315.5 955.0C340.5 955.0 449.5 955.0 476.5 955.0C579.5 955.0 610.5 913.0 623.5 771.0C592.5 764.0 545.5 746.0 520.5 727.0C514.5 833.0 507.5 853.0 466.5 853.0C440.5 853.0 351.5 853.0 330.5 853.0C284.5 853.0 277.5 847.0 277.5 806.0V499.0H436.5C430.5 585.0 423.5 622.0 414.5 634.0C406.5 642.0 398.5 644.0 385.5 644.0C370.5 644.0 341.5 644.0 308.5 640.0C324.5 668.0 335.5 710.0 337.5 741.0C380.5 742.0 421.5 741.0 445.5 738.0C472.5 734.0 493.5 726.0 512.5 704.0C535.5 676.0 546.5 603.0 553.5 437.0V433.0L630.5 361.0C585.5 293.0 491.5 189.0 415.5 108.0L434.5 65.0Z","M836.5 52.0V831.0C836.5 850.0 828.5 856.0 808.5 857.0C788.5 857.0 721.5 857.0 657.5 854.0C674.5 886.0 692.5 937.0 698.5 970.0C792.5 970.0 857.5 967.0 899.5 948.0C940.5 930.0 955.5 899.0 955.5 831.0V52.0Z","M644.5 147.0V715.0H759.5V147.0Z","M213.5 396.0H209.5C266.5 341.0 317.5 277.0 360.5 207.0C414.5 269.0 471.5 338.0 511.5 396.0Z"] }
  ];

  var NS = 'http://www.w3.org/2000/svg';
  var buildCount = 0;
  var host = null, timers = [];

  function mk(name, cls) {
    var e = doc.createElementNS(NS, name);
    if (cls) e.setAttribute('class', cls);
    return e;
  }
  function store() {
    try { return root.BF_SPLASH_DEMO ? root.sessionStorage : root.localStorage; } catch (e) { return null; }
  }
  function seen() {
    var s = store();
    try { return !!(s && s.getItem(CFG.storageKey)); } catch (e) { return false; }
  }
  function mark() {
    var s = store();
    try { if (s) s.setItem(CFG.storageKey, '1'); } catch (e) {}
  }

  /* 生成 N 个字：每字一个 svg，内含若干描边 path + 一个填充组 */
  function build() {
    host = doc.getElementById(CFG.host);
    if (!host) return false;
    host.innerHTML = '';
    var lock = doc.createElement('div');
    lock.className = 'lock';

    var runId = 'bfc' + (++buildCount);
    for (var i = 0; i < GLYPHS.length; i++) {
      var g = GLYPHS[i];
      var svg = mk('svg', 'g' + (i === CFG.accentIndex ? ' now' : ''));
      svg.setAttribute('viewBox', '0 0 1000 1000');
      svg.setAttribute('aria-label', g.c);
      /* 描边：每个子轮廓单独一条 path，才能一段一段画 */
      var fillD = '';
      var strokes = mk('g', 's');
      for (var k = 0; k < g.subs.length; k++) {
        var o = mk('path', 'o');
        o.setAttribute('d', g.subs[k]);
        strokes.appendChild(o);
        fillD += (fillD ? ' ' : '') + g.subs[k];
      }
      /* 填充：全部子轮廓合成一条 path 并用 nonzero。
         分成多条 path 各自填充会把「日、口」这类内孔一起填死，字就糊成一块 */
      var fill = mk('g', 'f');
      var fp = mk('path');
      fp.setAttribute('d', fillD);
      fp.setAttribute('fill-rule', 'nonzero');
      fill.appendChild(fp);

      /* 内描边：用字形本身当裁剪区，描边只允许长在字里面。
         这样线再粗也不会把字撑胖一圈，粗细纯粹只是线本身好看不好看 */
      var cid = runId + '_' + i;
      var defs = mk('defs');
      var cp = mk('clipPath');
      cp.setAttribute('id', cid);
      var cpp = mk('path');
      cpp.setAttribute('d', fillD);
      cpp.setAttribute('clip-rule', 'nonzero');
      cp.appendChild(cpp);
      defs.appendChild(cp);
      svg.appendChild(defs);
      strokes.setAttribute('clip-path', 'url(#' + cid + ')');

      svg.appendChild(strokes);
      svg.appendChild(fill);
      lock.appendChild(svg);
    }
    host.appendChild(lock);
    return true;
  }

  /* 动画总时长：最后一笔描边退场结束的那一刻（每次现算，不写死） */
  var animEnd = 0;

  /* 逐笔描边 → 线还没退、实心就跟着长出来 → 实心铺满后线才悄悄收掉（看不见） */
  function animate() {
    animEnd = 0;
    var gs = [].slice.call(host.querySelectorAll('.g'));
    gs.forEach(function (g, gi) {
      var parts = [].slice.call(g.querySelectorAll('.o'));
      var n = parts.length || 1;
      /* 同步模式：每个字的全部笔画平分同一个时间窗，四个字同时收笔 */
      var partDur = CFG.sync ? (CFG.drawMs / n) : CFG.partMs;
      var base = CFG.sync ? 0 : gi * CFG.charGap;
      var total = CFG.sync ? CFG.drawMs : n * CFG.partMs;

      parts.forEach(function (p, k) {
        var L = 1;
        try { L = p.getTotalLength() || 1; } catch (e) {}
        p.style.strokeDasharray = L + ' ' + L;
        p.style.strokeDashoffset = L;
        p.animate(
          [{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
          { duration: partDur, delay: base + k * partDur,
            easing: 'cubic-bezier(.4,.05,.25,1)', fill: 'forwards' }
        );
        p.animate(
          [{ strokeOpacity: 1 }, { strokeOpacity: 0 }],
          { duration: CFG.strokeOutMs, delay: base + total + CFG.strokeOut,
            easing: 'ease', fill: 'forwards' }
        );
      });

      var fillEnd = base + total + CFG.fillDelay + (CFG.fillMs || 620);
      var lineEnd = base + total + CFG.strokeOut + CFG.strokeOutMs;
      if (fillEnd > animEnd) animEnd = fillEnd;
      if (lineEnd > animEnd) animEnd = lineEnd;

      var f = g.querySelector('.f');
      if (f) f.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: CFG.fillMs || 620, delay: base + total + CFG.fillDelay, easing: 'ease', fill: 'forwards' }
      );
    });
  }

  function hide(dur) {
    var t0 = performance.now();
    (function step() {
      var k = Math.min(1, (performance.now() - t0) / dur);
      host.style.opacity = String(1 - k);
      if (k < 1) requestAnimationFrame(step);
      else host.style.display = 'none';
    })();
    /* 兜底：低帧率或页面切到后台时 rAF 可能停摆，防止透明层挡住点击 */
    timers.push(setTimeout(function () { host.style.display = 'none'; }, dur + 120));
  }

  function run() {
    if (!build()) return;
    host.style.display = '';
    host.style.opacity = '1';
    animate();

    /* 不分首次/之后：四个字必须全部描完、填满、描边退场，再停留一会儿才隐藏 */
    var DUR = Math.max(CFG.minMs || 0, animEnd + (CFG.holdMs || 0));
    var done = false, t0 = performance.now();
    function close() {
      if (done) return;
      done = true;
      mark();
      hide(CFG.fadeMs);
    }
    function tap(e) {
      if (e && e.cancelable) e.preventDefault();
      close();
    }
    host.addEventListener('pointerdown', tap, { passive: false });
    host.addEventListener('click', tap);
    host.addEventListener('touchstart', tap, { passive: false });
    (function wait() {
      if (done) return;
      if (performance.now() - t0 >= DUR) { close(); return; }
      requestAnimationFrame(wait);
    })();
    timers.push(setTimeout(close, DUR + 400));
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', run);
  else run();

  /* 对外接口：手动重播一次（不写 storage，不会影响真实时长判定） */
  root.BFSplash = {
    config: CFG,
    glyphs: GLYPHS,
    replay: function () {
      timers.forEach(function (t) { clearTimeout(t); });
      timers = [];
      run();
    }
  };
})(window, document);
