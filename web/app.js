"use strict";
const { companies, selection } = JSON.parse(
  document.querySelector("#catalog").textContent,
);
const main = document.querySelector("main");
const num = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });
const dirs = Object.assign(
  Object.create(null),
  Object.fromEntries(companies.map((c) => [c.id, c])),
);
const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const esc = escapeHtml;
const money = (value) =>
  value >= 1000
    ? num.format(value / 1000) + " 万亿美元"
    : num.format(value * 10) + " 亿美元";
const amount = (v) => (v == null ? "—" : num.format(v));
const ratio = (r) =>
  r && r.profit != null && r.revenue > 0 ? (100 * r.profit) / r.revenue : null;
const percentage = (v) => (v == null ? "—" : num.format(v) + "%");
const link = (label, url) =>
  '<a class="source" href="' +
  esc(url) +
  '" target="_blank" rel="noopener noreferrer">' +
  esc(label) +
  " ↗</a>";
const companyURL = (c, part = "") =>
  "#/company/" + c.id + (part ? "/" + part : "");
const tile = (label, body) =>
  '<section class="tile"><h3>' +
  esc(label) +
  "</h3><p>" +
  esc(body) +
  "</p></section>";
const rank = (c) => companies.indexOf(c) + 1;
const options = (arr, selected) =>
  arr
    .map(
      ([v, s]) =>
        '<option value="' +
        esc(v) +
        '" ' +
        (v === selected ? "selected" : "") +
        ">" +
        esc(s) +
        "</option>",
    )
    .join("");
const latest = (c) => c.financials.annual.at(-1);
const filters = { search: "", sector: "", status: "" };
let featureYear = "2025";
function feature() {
  const rows = ["visa", "apple", "amazon"]
    .map((id) => {
      const c = dirs[id],
        r = c.financials.annual.find((r) => r.end.startsWith(featureYear)),
        pct = ratio(r);
      return (
        '<a class="barrow" href="' +
        companyURL(c, "financials") +
        '"><span>' +
        esc(c.name) +
        '</span><span class="track"><span style="width:' +
        pct +
        '%"></span></span><b>' +
        percentage(pct) +
        "</b></a>"
      );
    })
    .join("");
  return (
    '<div class="eyebrow">财报对照 / ' +
    featureYear +
    ' 财年</div><h2>每 100 元营收，留下多少净利润？</h2><div class="smallbars">' +
    rows +
    '</div><div class="featurefoot"><span>净利润 ÷ 营收 · 同一财年标签</span><button id="feature-year">切换至 ' +
    (featureYear === "2025" ? "2020" : "2025") +
    " 年 ⇄</button></div>"
  );
}
function bindFeature() {
  document.querySelector("#feature-year").onclick = () => {
    featureYear = featureYear === "2025" ? "2020" : "2025";
    document.querySelector(".feature").innerHTML = feature();
    bindFeature();
    document.querySelector("#feature-year").focus();
  };
}
function directory() {
  const q = filters.search.trim().toLocaleLowerCase();
  const selected = companies.filter(
    (c) =>
      (!q ||
        [c.name, c.en, c.ticker, c.id, c.sector, c.model, c.market]
          .join(" ")
          .toLocaleLowerCase()
          .includes(q)) &&
      (!filters.sector || c.sector === filters.sector) &&
      (!filters.status ||
        (c.private ? "private" : "public") === filters.status),
  );
  document.querySelector("#result-count").textContent =
    selected.length + " / " + companies.length + " 家";
  document.querySelector("#rows").innerHTML =
    selected
      .map(
        (c) =>
          '<a class="catalogrow" href="' +
          companyURL(c) +
          '"><span class="num">' +
          String(rank(c)).padStart(2, "0") +
          "</span><span><strong>" +
          esc(c.name) +
          "</strong><small>" +
          esc(c.ticker === "未上市" ? c.en + " · 未上市" : c.ticker) +
          '</small></span><span class="model">' +
          esc(c.model) +
          '</span><span class="place">' +
          esc(c.region) +
          '</span><span class="money ' +
          (c.private ? "private" : "") +
          '">' +
          (c.private ? "≈ " : "") +
          money(c.valuation.value) +
          '</span><span class="arrow" aria-hidden="true">↗</span></a>',
      )
      .join("") ||
    '<div class="empty">没有匹配的企业。<button class="plainbtn" id="reset">重置筛选</button></div>';
  const reset = document.querySelector("#reset");
  if (reset)
    reset.onclick = () => {
      Object.assign(filters, { search: "", sector: "", status: "" });
      home();
      document.querySelector("#search").focus();
    };
}
function home() {
  main.innerHTML =
    '<section class="cover"><div class="lead"><div class="eyebrow">全球企业研究 / ' +
    esc(selection.edition) +
    '</div><h1>全球企业<span>三十强</span></h1><p>沿着时间看一家企业怎样赚钱、怎样守住利润，以及什么证据会改变我们对它未来的判断。</p><a class="entry" href="#/method">这 30 家是怎么选的？ ↗</a></div><aside class="feature" aria-label="净利率对照">' +
    feature() +
    "</aside></section>" +
    '<section><div class="sections"><h2>企业目录</h2><span id="result-count" class="count" aria-live="polite"></span></div><div class="filters"><input id="search" type="search" aria-label="搜索企业、代码或商业模式" placeholder="搜索企业、代码或商业模式" value="' +
    esc(filters.search) +
    '"><select id="sector" aria-label="行业">' +
    options(
      [
        ["", "全部行业"],
        ...Array.from(new Set(companies.map((c) => c.sector))).map((s) => [
          s,
          s,
        ]),
      ],
      filters.sector,
    ) +
    '</select><select id="status" aria-label="上市状态">' +
    options(
      [
        ["", "全部上市状态"],
        ["public", "已上市"],
        ["private", "未上市"],
      ],
      filters.status,
    ) +
    '</select></div><div class="catalog"><div class="cataloghead"><span>序号</span><span>企业 / 代码</span><span class="model">主要商业模式</span><span class="place">总部地区</span><span class="money">股权价值</span><span></span></div><div id="rows"></div></div><p class="note homeend">上市市值截至 ' +
    selection.marketDate +
    "。≈ 表示非上市股权估值，交易日期和依据见档案。序号按去重后的样本排列。</p></section>";
  bindFeature();
  directory();
  for (const id of ["search", "sector", "status"]) {
    const el = document.getElementById(id);
    el.addEventListener(id === "search" ? "input" : "change", () => {
      filters[id] = el.value;
      directory();
    });
  }
}
function evidence(c) {
  return (
    '<details class="refsblock"><summary>业务与估值来源</summary><div class="refs">' +
    [
      ...c.sources,
      {
        label: c.valuation.date + " · " + c.valuation.kind,
        url: c.valuation.url,
      },
    ]
      .map((s) => link(s.label, s.url))
      .join("") +
    "</div></details>"
  );
}
function timeline(c) {
  return (
    '<div class="stages">' +
    c.history
      .map(
        (h) =>
          '<article class="stage"><div class="eyebrow">' +
          esc(h.period) +
          "</div><h3>" +
          esc(h.title) +
          "</h3><p>" +
          esc(h.text) +
          "</p></article>",
      )
      .join("") +
    "</div>"
  );
}
function operatingEvidence(c) {
  const e = c.evidence;
  return e
    ? '<aside class="thesisbox"><div class="eyebrow">经营数字</div><h3>' +
        esc(e.title) +
        "</h3><p>" +
        esc(e.text) +
        "</p>" +
        link("数字来源", e.url) +
        "</aside>"
    : "";
}
function outlook(c) {
  return (
    '<div class="eyebrow">研究判断 · 写于 ' +
    selection.edition +
    " / 观察至 " +
    selection.reviewBy +
    '</div><div class="thesisbox"><h3>未来两年，我会押注什么</h3><p>' +
    esc(c.thesis) +
    "</p></div>" +
    tile("哪些证据会改变判断", c.test)
  );
}
function chart(f) {
  const rows = f.annual.filter((r) => ratio(r) != null);
  if (rows.length < 2) return "";
  const values = rows.map((r) => ratio(r)),
    low = Math.min(0, ...values),
    high = Math.max(0, ...values),
    range = high - low || 1;
  const zero = (-100 * low) / range;
  return (
    '<div class="finchart"><h3>' +
    esc(f.measure) +
    "占" +
    esc(f.revenueLabel) +
    '比例</h3><div class="finrows">' +
    rows
      .map((r) => {
        const v = ratio(r),
          width = (100 * Math.abs(v)) / range;
        return (
          '<div class="finrow"><span>' +
          r.end.slice(0, 7) +
          '</span><span class="plot"><span class="axis" style="left:' +
          zero +
          '%"></span><span class="ink ' +
          (v < 0 ? "neg" : "") +
          '" style="left:' +
          (v < 0 ? zero - width : zero) +
          "%;width:" +
          width +
          '%"></span></span><b>' +
          percentage(v) +
          "</b></div>"
        );
      })
      .join("") +
    "</div></div>"
  );
}
function financial(c) {
  const f = c.financials,
    a = latest(c);
  const rows = [
    ...(f.recent ? [{ row: f.recent, tag: "期内" }] : []),
    ...f.annual
      .slice()
      .reverse()
      .map((row) => ({ row, tag: "全年" })),
  ];
  const financialTable =
    '<div class="tablebox"><table><thead><tr><th>会计期间</th><th class="right">' +
    esc(f.revenueLabel) +
    '</th><th class="right">' +
    esc(f.measure) +
    '</th><th class="right">占比</th><th>依据</th></tr></thead><tbody>' +
    rows
      .map(
        ({ row: r, tag }) =>
          "<tr><td>" +
          esc(r.start) +
          " – " +
          esc(r.end) +
          " <small>" +
          tag +
          '</small></td><td class="right">' +
          amount(r.revenue) +
          '</td><td class="right">' +
          amount(r.profit) +
          '</td><td class="right">' +
          percentage(ratio(r)) +
          "</td><td>" +
          r.sources
            .map((u, i) =>
              link(r.sources.length === 1 ? "原文" : "原文 " + (i + 1), u),
            )
            .join(" ") +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>";
  return (
    '<p class="note">金额单位为十亿 ' +
    f.unit +
    '。全年数据与较短期间分别列示。— 表示缺少同口径披露。</p><div class="metricline"><div><small>' +
    a.end +
    " 财年 · " +
    f.revenueLabel +
    "</small><strong>" +
    amount(a.revenue) +
    "</strong></div><div><small>" +
    f.measure +
    "</small><strong>" +
    amount(a.profit) +
    "</strong></div><div><small>" +
    f.measure +
    "占比</small><strong>" +
    percentage(ratio(a)) +
    "</strong></div></div><p>" +
    esc(c.economics) +
    "</p>" +
    (f.note ? '<p class="note">' + esc(f.note) + "</p>" : "") +
    chart(f) +
    financialTable
  );
}
const tabs = [
  ["overview", "生意与护城河"],
  ["history", "演变时间线"],
  ["financials", "盈利记录"],
  ["outlook", "未来判断"],
];
function detail(c, part) {
  if (!tabs.some(([v]) => v === part)) part = "overview";
  const prev = companies[rank(c) - 2],
    next = companies[rank(c)];
  const tabLinks = tabs
    .map(
      ([v, s]) =>
        '<button class="' +
        (v === part ? "active" : "") +
        '" data-part="' +
        v +
        '" aria-pressed="' +
        (v === part) +
        '">' +
        s +
        "</button>",
    )
    .join("");
  const blocks = {
    overview: () =>
      '<h2 class="question">' +
      esc(c.question) +
      '</h2><div class="grid2">' +
      tile("谁付钱，怎样收费", c.business) +
      tile("护城河怎样形成", c.moat) +
      tile("市场与竞争对手", c.market) +
      tile("怎样读它的利润", c.economics) +
      "</div>" +
      operatingEvidence(c),
    history: () =>
      '<h2 class="headline">商业模式的三次定格</h2><p class="muted">沿着付款人、收费方式和成本承担者的变化阅读。</p>' +
      timeline(c) +
      operatingEvidence(c),
    financials: () => '<h2 class="headline">盈利记录</h2>' + financial(c),
    outlook: () => outlook(c),
  };
  main.innerHTML =
    '<div class="breadcrumb"><a class="back" href="#/">← 企业目录</a></div><div class="pageintro profiletop"><div><div class="eyebrow">企业档案 / ' +
    String(rank(c)).padStart(2, "0") +
    " · " +
    esc(c.en) +
    '</div><h1 class="title">' +
    esc(c.name) +
    '</h1><div class="metas"><span class="pill">' +
    esc(c.model) +
    "</span><span>" +
    esc(c.region) +
    " · " +
    esc(c.ticker) +
    '</span></div></div><div class="datebox"><span class="dated">' +
    c.valuation.date +
    " · " +
    esc(c.valuation.kind) +
    "</span><strong>" +
    (c.private ? "≈ " : "") +
    money(c.valuation.value) +
    '</strong></div></div><nav class="subnav" aria-label="档案栏目">' +
    tabLinks +
    '</nav><div class="content">' +
    blocks[part]() +
    "</div>" +
    evidence(c) +
    '<div class="next"><a class="plainbtn" href="#/compare/' +
    c.id +
    "/" +
    (c.id === "apple" ? "microsoft" : "apple") +
    '">与其他企业比较 →</a>' +
    (prev
      ? '<a class="plainbtn" href="' +
        companyURL(prev) +
        '">← ' +
        esc(prev.name) +
        "</a>"
      : "") +
    (next
      ? '<a class="plainbtn" href="' +
        companyURL(next) +
        '">' +
        esc(next.name) +
        " →</a>"
      : "") +
    "</div>";
  document.querySelectorAll("[data-part]").forEach(
    (el) =>
      (el.onclick = () => {
        location.hash = companyURL(c, el.dataset.part);
      }),
  );
}
function compare(a, b, year) {
  const years = (c) => c.financials.annual.map((r) => r.end.slice(0, 4));
  const common = [...new Set(years(a).filter((y) => years(b).includes(y)))]
    .sort()
    .reverse();
  if (!common.includes(year)) year = common[0];
  const col = (c, side, other) => {
    const r = c.financials.annual.findLast((r) => r.end.startsWith(year)),
      f = c.financials;
    return (
      '<article class="cmpcol"><label for="cmp-' +
      side +
      '" class="eyebrow">' +
      (side === "a" ? "左侧企业" : "右侧企业") +
      '</label><select id="cmp-' +
      side +
      '">' +
      options(
        companies.filter((p) => p !== other).map((p) => [p.id, p.name]),
        c.id,
      ) +
      '</select><div class="comparehead"><div class="eyebrow">' +
      esc(c.ticker) +
      '</div><h2><a href="' +
      companyURL(c) +
      '">' +
      esc(c.name) +
      " ↗</a></h2><div>" +
      esc(c.model) +
      "</div></div>" +
      tile("付款人与收入", c.business) +
      tile("护城河", c.moat) +
      tile("竞争市场", c.market) +
      '<section class="tile"><h3>' +
      esc(year || "") +
      " 财年</h3>" +
      (r
        ? "<p>截至 " +
          r.end +
          "<br>" +
          esc(f.revenueLabel) +
          " " +
          amount(r.revenue) +
          " 十亿 " +
          f.unit +
          "<br>" +
          esc(f.measure) +
          " " +
          amount(r.profit) +
          " 十亿 " +
          f.unit +
          "<br>" +
          esc(f.measure) +
          "占比 " +
          percentage(ratio(r)) +
          "</p>" +
          link("财报依据", r.sources[0])
        : "<p>无共同财年记录</p>") +
      "</section>" +
      '<section class="tile"><h3>商业模式变迁</h3>' +
      c.history
        .map(
          (h) =>
            "<p><b>" +
            esc(h.period) +
            " · " +
            esc(h.title) +
            "</b><br>" +
            esc(h.text) +
            "</p>",
        )
        .join("") +
      "</section>" +
      tile("未来两年", c.thesis) +
      tile("修正判断的证据", c.test) +
      "</article>"
    );
  };
  main.innerHTML =
    '<div class="pageintro"><div class="eyebrow">企业对照 / ' +
    selection.edition +
    '</div><h1 class="title">并排比较</h1><p class="intro">用同一组问题读两家公司。金额沿用各自原币。按财年截止年份对齐，同一年有两个截止日时取较晚者。</p></div><div class="filters"><label>财年截止年份 <select id="cmp-year">' +
    options(
      common.map((y) => [y, y]),
      year,
    ) +
    '</select></label></div><div class="cmp">' +
    col(a, "a", b) +
    col(b, "b", a) +
    "</div>";
  const go = () => {
    location.hash =
      "#/compare/" +
      document.querySelector("#cmp-a").value +
      "/" +
      document.querySelector("#cmp-b").value +
      "/" +
      (document.querySelector("#cmp-year").value || "");
  };
  document
    .querySelectorAll(".cmp select,#cmp-year")
    .forEach((el) => (el.onchange = go));
}
function method() {
  main.innerHTML =
    '<article class="read"><div class="pageintro"><div class="eyebrow">样本说明 / ' +
    selection.edition +
    '</div><h1 class="title">谁能进入三十强？</h1><p class="intro">样本同时考虑上市和未上市企业。规模决定从哪里开始看，商业模式决定是否需要单独留一个位置。</p></div><h2>先确定价值口径</h2><p>' +
    esc(selection.rule) +
    '</p><div class="refs">' +
    link("全球上市公司历史快照", selection.marketSource) +
    link("非上市公司候选池", selection.privateScreen) +
    link("新上市企业交叉核对", dirs.anthropic.valuation.url) +
    "</div><p>" +
    esc(selection.selection) +
    '</p><div class="lab"><h3>换一笔交易，名次如何变化？</h3><p class="note">固定其他企业数值，只替换下列两家报价。展示本样本内的位置。历史报价之间的跨度不代表统计置信区间。</p>' +
    companies
      .filter((c) => c.private)
      .map(
        (c) =>
          "<label>" +
          esc(c.name) +
          '<select id="q-' +
          c.id +
          '">' +
          options(
            [c.valuation, c.valuation.alternative].map((v, i) => [
              String(i),
              v.date + " · " + money(v.value) + " · " + v.kind,
            ]),
            "0",
          ) +
          "</select></label>",
      )
      .join("") +
    '<div class="stats" id="calc" aria-live="polite"></div></div><h2>哪些公司共用一个位置</h2><div class="tablebox"><table><thead><tr><th>代表</th><th>同组样本</th><th>归组理由</th></tr></thead><tbody>' +
    selection.groups
      .map(
        (g) =>
          "<tr>" + g.map((x) => "<td>" + esc(x) + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div><h2>哪些近邻仍然分开</h2>" +
    selection.separate.map((x) => tile(x[0], x[1])).join("") +
    "<h2>哪些候选可能改变边界</h2><p>" +
    esc(selection.boundary) +
    "</p>" +
    selection.watch
      .map(
        (w) =>
          '<section class="tile"><h3>' +
          esc(w.name) +
          "</h3><b>" +
          esc(w.value) +
          "</b><p>" +
          esc(w.reason) +
          "</p>" +
          link("估算依据", w.source) +
          "</section>",
      )
      .join("") +
    "<h2>如何核对与更新</h2><p>档案中的时间线描述已经发生的变化，财务表逐行链接原始依据。护城河和未来两年的判断属于编辑分析。下期应保存本期判断，再对照反证条件记录兑现、落空或证据不足。相邻快照和数据修订可通过 Git 版本追溯。</p></article>";
  const priv = companies.filter((c) => c.private);
  const update = () => {
    const chosen = Object.fromEntries(
      priv.map((c) => [
        c.id,
        document.querySelector("#q-" + c.id).value === "0"
          ? c.valuation
          : c.valuation.alternative,
      ]),
    );
    const order = companies
      .slice()
      .sort(
        (a, b) =>
          (chosen[b.id] || b.valuation).value -
          (chosen[a.id] || a.valuation).value,
      );
    document.querySelector("#calc").innerHTML = priv
      .map(
        (c) =>
          "<p><strong>" +
          esc(c.name) +
          " · 第 " +
          (order.indexOf(c) + 1) +
          " 位</strong>　" +
          link("该笔报价", chosen[c.id].url) +
          "</p>",
      )
      .join("");
  };
  priv.forEach((c) => (document.querySelector("#q-" + c.id).onchange = update));
  update();
}
let previous = "";
document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
function render() {
  const path = location.hash.replace(/^#\/?/, "").split("/");
  const page = path[0],
    c = dirs[path[1]];
  let area = "home",
    title = "企业目录";
  if (page === "company" && c) {
    area = "home";
    title = c.name;
    detail(c, path[2]);
  } else if (page === "compare") {
    const a = dirs[path[1]] || dirs.walmart;
    const b =
      dirs[path[2]] && dirs[path[2]] !== a
        ? dirs[path[2]]
        : a === dirs.costco
          ? dirs.walmart
          : dirs.costco;
    area = "compare";
    title = "并排比较";
    compare(a, b, path[3]);
  } else if (page === "method") {
    area = "method";
    title = "入选口径";
    method();
  } else if (page === "company") {
    main.innerHTML =
      '<div class="pageintro"><h1>未找到这家企业</h1><a class="entry" href="#/">返回企业目录 →</a></div>';
  } else home();
  document.querySelectorAll("[data-nav]").forEach((el) => {
    if (el.dataset.nav === area) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  document.title = title + " · 企业演变图谱";
  const key = page === "company" ? page + "/" + path[1] : page;
  if (previous !== key) window.scrollTo(0, 0);
  previous = key;
}
window.addEventListener("hashchange", render);
render();
