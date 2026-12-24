(() => {
  "use strict";
  // 每一道光的小圖，畫的是那個單元動手的東西（樣式沿用 geometry/geo.css 的 .figure）
  const line = (d, style = "") => '<path class="' + style + '" d="' + d + '"/>';
  const circle = (x, y, r, style = "") => '<circle class="' + style + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const points = (...xy) => xy.map(([x, y]) => circle(x, y, 1.85, "vertex")).join("");
  const figures = [
    // 一 遮住頂點以後：五邊形，頂點是空心（被遮住）
    [line("M52 8 92 36 77 72H27L12 36Z", "facet"), line("M52 8 92 36 77 72H27L12 36Z"),
     circle(52, 8, 3.4, "hollow"), circle(92, 36, 3.4, "hollow"), circle(77, 72, 3.4, "hollow"), circle(27, 72, 3.4, "hollow"), circle(12, 36, 3.4, "hollow")],
    // 二 同一塊面積，兩種算法：長方形切四塊，搬一條上去
    [line("M10 26H70V72H10Z", "facet"), line("M38 26V72M10 54H70", "construction"), line("M38 26H70V54H38Z", "wash"),
     line("M10 26H70V72H10Z"), line("M76 26H96V72H76Z", "guide"), points([10, 26], [70, 26], [10, 72], [70, 72], [38, 54])],
    // 三 換元：一團圈起來，變成一個字母
    [line("M8 28H56V54H8Z", "facet"), points([18, 41], [32, 41], [46, 41]), line("M60 41H74", "construction"), line("M70 36 76 41 70 46", "construction"), circle(88, 41, 10, "facet"), circle(88, 41, 10)],
    // 四 聯立：兩條線交在一點
    [line("M6 70 98 14", ""), line("M8 18 96 66", "construction"), line("M4 74H100", "guide"), points([52, 42])],
    // 五 二次方程的根：兩個根靠近、合在一起
    [line("M4 58H100", "guide"), line("M12 14Q34 102 56 14", "construction"), line("M48 14Q70 86 92 14", "facet"), line("M48 14Q70 86 92 14"), points([25, 58], [43, 58], [70, 58])],
    // 六 係數計數：巴斯卡三角
    [line("M52 10 16 70H88Z", "facet"), points([52, 12], [43, 27], [61, 27], [34, 42], [52, 42], [70, 42], [25, 57], [43, 57], [61, 57], [79, 57])],
    // 七 圖形規律：一格外面包兩圈
    [line("M17 5H87V75H17Z", "facet"), line("M17 5H87V75H17Z"), line("M31 19H73V61H31Z", "construction"), line("M45 33H59V47H45Z", "wash"), line("M45 33H59V47H45Z")],
    // 八 運算順序：兩張卡對調
    [line("M12 24H42V58H12Z", "facet"), line("M12 24H42V58H12Z"), line("M62 24H92V58H62Z", "wash"), line("M62 24H92V58H62Z"), line("M22 41H32M27 36V46"), line("M73 37 81 45M81 37 73 45"),
     line("M27 17Q52 2 77 17M72 12 77 17 70 19", "construction"), line("M77 65Q52 80 27 65M32 70 27 65 34 63", "construction")],
    // 九 絕對值：從一點往兩邊走一樣遠
    [line("M4 58H100", "guide"), line("M18 58Q35 22 52 58", "construction"), line("M52 58Q69 22 86 58", "construction"), line("M52 70V46"), points([18, 58], [86, 58]), circle(52, 58, 3.4, "hollow")],
    // 十 兩張帳單：兩排點換邊
    [line("M10 6V72H98", "guide"), line("M12 68 92 10", "construction"), line("M12 46 92 24", "construction"), points([12, 68], [28, 56], [44, 45], [76, 22], [92, 10]),
     circle(12, 46, 2.4, "hollow"), circle(28, 42, 2.4, "hollow"), circle(44, 37, 2.4, "hollow"), circle(76, 28, 2.4, "hollow"), circle(92, 24, 2.4, "hollow")],
  ];
  window.algebraFigure = (n) => '<svg class="figure" viewBox="0 0 104 80" aria-hidden="true" focusable="false">' + figures[n - 1].join("") + "</svg>";
})();
