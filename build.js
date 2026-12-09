const pptxgen = require("pptxgenjs");
const JSZip = require("jszip");
const fs = require("fs");
const path = require("path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");

const OUT = path.join(__dirname, process.env.OUTNAME || "SONiC-orchagent-Training.pptx");
const IMG = (n) => path.join(__dirname, "img", n);

const C = {
  bgDark: "0A1020", navy: "13213A", navy2: "1E3054", light: "F3F6FA",
  teal: "14B8A6", tealD: "0F766E", tealL: "5EEAD4", tealBg: "CCFBF1",
  ink: "0F172A", body: "334155", muted: "64748B", line: "CBD5E1",
  white: "FFFFFF", ice: "CADCFC", code: "0B1220", codeTxt: "E2E8F0", codeCmt: "A3B8CC",
};
const H = "Georgia", B = "Calibri", M = "Consolas";
const FOOT = "SONiC orchagent  —  Training";

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author = "mingheh";
pres.title = "SONiC orchagent Training";
if (process.env.ONLY) {
  const keep = new Set(process.env.ONLY.split(",").map(Number));
  const junk = new pptxgen();
  const orig = pres.addSlide.bind(pres);
  let n = 0;
  pres.addSlide = (...a) => (keep.has(++n) ? orig(...a) : junk.addSlide(...a));
}

const shadow = () => ({ type: "outer", color: "000000", blur: 6, offset: 2, angle: 90, opacity: 0.12 });

const iconCache = {};
async function icon(name, color = "#FFFFFF") {
  const key = name + color;
  if (iconCache[key]) return iconCache[key];
  const Comp = lu[name];
  if (!Comp) throw new Error("missing icon " + name);
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color, size: "256" }));
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return (iconCache[key] = "image/png;base64," + png.toString("base64"));
}

let pageNo = 0;

function footer(s, dark = false) {
  s.addText(FOOT, { x: 0.55, y: 5.25, w: 5, h: 0.25, fontFace: B, fontSize: 8, color: dark ? "94A3B8" : C.muted, margin: 0 });
  s.addText(String(pageNo).padStart(2, "0"), { x: 8.95, y: 5.25, w: 0.5, h: 0.25, fontFace: B, fontSize: 8, bold: true, color: dark ? C.tealL : C.tealD, align: "right", margin: 0 });
}

function contentSlide(eyebrowText, title) {
  pageNo++;
  const s = pres.addSlide();
  s.background = { color: C.light };
  s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y: 0.47, w: 0.12, h: 0.12, fill: { color: C.teal }, line: { type: "none" } });
  s.addText(eyebrowText, { x: 0.76, y: 0.41, w: 8.5, h: 0.24, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 3, margin: 0 });
  s.addText(title, { x: 0.55, y: 0.7, w: 8.9, h: 0.6, fontFace: H, fontSize: 25, bold: true, color: C.ink, margin: 0, valign: "top" });
  footer(s);
  return s;
}

function divider(img, label, title, sub) {
  pageNo++;
  const s = pres.addSlide();
  s.background = { path: IMG(img) };
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 3.0, w: 10, h: 1.85, fill: { color: C.bgDark, transparency: 30 }, line: { type: "none" } });
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.teal }, line: { type: "none" } });
  s.addText(label, { x: 0.65, y: 3.18, w: 8, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
  s.addText(title, { x: 0.65, y: 3.5, w: 8.8, h: 0.75, fontFace: H, fontSize: 38, bold: true, color: C.white, margin: 0 });
  s.addText(sub, { x: 0.65, y: 4.28, w: 8.8, h: 0.35, fontFace: B, fontSize: 13, italic: true, color: "CBD5E1", margin: 0 });
  return s;
}

async function card(s, { x, y, w, h, ic, title, body, bodySize = 10.5, titleSize = 14, titleFont = H }) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
  let tx = x + 0.2;
  if (ic) {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.2, y: y + 0.22, w: 0.44, h: 0.44, fill: { color: C.teal }, line: { type: "none" }, rectRadius: 0.08 });
    s.addImage({ data: await icon(ic), x: x + 0.29, y: y + 0.31, w: 0.26, h: 0.26 });
    tx = x + 0.78;
  }
  s.addText(title, { x: tx, y: y + 0.2, w: x + w - tx - 0.15, h: 0.48, fontFace: titleFont, fontSize: titleSize, bold: true, color: C.ink, valign: "middle", margin: 0 });
  if (body) {
    if (h - 0.88 < 0.2) throw new Error("card too short for body: " + title);
    s.addText(body, { x: x + 0.2, y: y + 0.78, w: w - 0.4, h: h - 0.88, fontFace: B, fontSize: bodySize, color: C.body, valign: "top", margin: 0, paraSpaceAfter: 3 });
  }
}

function punch(s, { x, y, w, h, label = "PUNCHLINE", text, size = 14, labelW = 0.9, italic = true }) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.navy }, line: { type: "none" }, shadow: shadow() });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.07, h, fill: { color: C.teal }, line: { type: "none" } });
  const font = italic ? H : B;
  if (h < 0.95) {
    s.addText(label, { x: x + 0.25, y, w: labelW, h, fontFace: B, fontSize: 8.5, bold: true, color: C.tealL, charSpacing: 3, valign: "middle", margin: 0 });
    s.addText(text, { x: x + 0.25 + labelW, y, w: w - labelW - 0.4, h, fontFace: font, fontSize: size, italic, color: C.white, valign: "middle", margin: 0 });
    return;
  }
  s.addText(label, { x: x + 0.25, y: y + 0.18, w: w - 0.4, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.tealL, charSpacing: 3, margin: 0 });
  s.addText(text, { x: x + 0.25, y: y + 0.45, w: w - 0.45, h: h - 0.55, fontFace: font, fontSize: size, italic, color: C.white, valign: "top", margin: 0 });
}

function strip(s, { x, y, w, h, label, text, size = 11, stack = false }) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.07, h, fill: { color: C.teal }, line: { type: "none" } });
  const runs = [];
  if (label) runs.push({ text: label + (stack ? "" : "   "), options: { bold: true, color: C.tealD, fontSize: 8.5, charSpacing: 2, breakLine: stack } });
  if (Array.isArray(text)) runs.push(...text); else runs.push({ text, options: {} });
  s.addText(runs, { x: x + 0.25, y, w: w - 0.4, h, fontFace: B, fontSize: size, color: C.ink, valign: "middle", margin: 0 });
}

function codeRuns(src, size) {
  const runs = [];
  const lines = src.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  lines.forEach((line, i) => {
    let main = line, cmt = "";
    const ci = line.indexOf("//");
    const hi = line.trimStart().startsWith("#") ? line.indexOf("#") : -1;
    if (ci >= 0) { main = line.slice(0, ci); cmt = line.slice(ci); }
    else if (hi >= 0) { main = line.slice(0, hi); cmt = line.slice(hi); }
    const parts = main.split(/(\[\[.*?\]\])/);
    parts.forEach((p) => {
      if (!p) return;
      if (p.startsWith("[[")) runs.push({ text: p.slice(2, -2), options: { color: C.tealL, bold: true } });
      else runs.push({ text: p, options: { color: C.codeTxt } });
    });
    if (cmt) runs.push({ text: cmt, options: { color: C.codeCmt, italic: true } });
    if (!runs.length || i < lines.length - 1) {
      if (runs.length && !main && !cmt) runs.push({ text: " ", options: {} });
      runs[runs.length - 1].options.breakLine = true;
    }
  });
  return runs;
}

function code(s, { x, y, w, h, src, size = 8.5, file }) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.code }, line: { type: "none" }, shadow: shadow() });
  let ty = y + 0.12;
  if (file) {
    ["F87171", "FBBF24", "34D399"].forEach((c, i) => s.addShape(pres.shapes.OVAL, { x: x + 0.15 + i * 0.16, y: y + 0.12, w: 0.09, h: 0.09, fill: { color: c }, line: { type: "none" } }));
    s.addText(file, { x: x + 0.7, y: y + 0.06, w: w - 0.85, h: 0.2, fontFace: M, fontSize: 7.5, color: C.codeCmt, margin: 0 });
    ty = y + 0.34;
  }
  s.addText(codeRuns(src, size), { x: x + 0.15, y: ty, w: w - 0.3, h: y + h - ty - 0.08, fontFace: M, fontSize: size, valign: "top", margin: 0, lineSpacingMultiple: 1.05 });
}

function box(s, { x, y, w, h, text, fill = C.white, color = C.ink, font = B, size = 10, bold = false, line = "E2E8F0", align = "center", radius = 0.06, sh = false }) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: line ? { color: line, width: 0.75 } : { type: "none" }, rectRadius: radius, shadow: sh ? shadow() : undefined });
  if (text !== undefined) s.addText(text, { x: x + 0.06, y, w: w - 0.12, h, fontFace: font, fontSize: size, bold, color, align, valign: "middle", margin: 0 });
}

function arrow(s, x1, y1, x2, y2, color = C.teal, width = 1.5, dash) {
  s.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color, width, endArrowType: "triangle", dashType: dash },
  });
}
function line(s, x1, y1, x2, y2, color = C.teal, width = 1.5, dash) {
  s.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipH: x2 < x1, flipV: y2 < y1, line: { color, width, dashType: dash },
  });
}

function numCircle(s, x, y, n, d = 0.36, fill = C.teal) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: C.light, width: 2 } });
  s.addText(String(n), { x, y, w: d, h: d, fontFace: H, fontSize: d * 34, bold: true, color: C.white, align: "center", valign: "middle", margin: 0 });
}

const br = (text, opts = {}) => ({ text, options: { ...opts, breakLine: true } });
const t = (text, opts = {}) => ({ text, options: opts });
const mono = (text, opts = {}) => ({ text, options: { fontFace: M, ...opts } });

async function build() {
  // 1 COVER
  {
    pageNo++;
    const s = pres.addSlide();
    s.background = { path: IMG("cover.jpg") };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.teal }, line: { type: "none" } });
    s.addText("SONiC TRAINING  ·  SWSS", { x: 0.65, y: 1.0, w: 6, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("SONiC orchagent", { x: 0.65, y: 1.4, w: 6.5, h: 0.85, fontFace: H, fontSize: 42, bold: true, color: C.white, margin: 0 });
    s.addText("Orch / Executor 框架深入浅出", { x: 0.65, y: 2.25, w: 6.5, h: 0.5, fontFace: H, fontSize: 22, bold: true, color: C.ice, margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 3.05, w: 4.85, h: 0.95, fill: { color: C.navy, transparency: 15 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 3.05, w: 0.07, h: 0.95, fill: { color: C.teal }, line: { type: "none" } });
    s.addText([
      br("orchagent 是 SONiC 的「翻译官」：", { italic: true }),
      t("把 Redis 里的", { italic: true }),
      t("意图", { italic: true, bold: true, color: C.tealL }),
      t("翻译成芯片上的 ", { italic: true }),
      t("SAI 对象", { italic: true, bold: true, color: C.tealL }),
    ], { x: 0.92, y: 3.05, w: 4.45, h: 0.95, fontFace: H, fontSize: 14, color: C.white, valign: "middle", margin: 0 });
    s.addText("Architecture  ·  Core Abstractions  ·  Event Loop  ·  Retry & Ring  ·  Hands-on", { x: 0.65, y: 4.85, w: 7, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: "CBD5E1", margin: 0 });
    s.addText("基于 sonic-swss master（e1aa62a5）· orchagent/orch.h · orch.cpp · orchdaemon.cpp", { x: 0.65, y: 5.12, w: 7, h: 0.22, fontFace: B, fontSize: 8, color: "B4C0CE", margin: 0 });
  }

  // 2 AGENDA
  {
    const s = contentSlide("AGENDA", "今天的路线图");
    const parts = [
      ["A", "全局视角", "SWSS、Redis DB 与 orchagent 在 SONiC 中的位置", "P4 – P6", "LuNetwork"],
      ["B", "核心抽象", "Orch · Executor · Consumer · Selectable 以及它们的关系", "P8 – P12", "LuBoxes"],
      ["C", "主循环与任务", "OrchDaemon 主循环、m_toSync 合并、doTask 写法", "P14 – P17", "LuRefreshCw"],
      ["D", "进阶机制", "RetryCache · RingBuffer · Orch2 · 对象引用 · Warm boot", "P19 – P23", "LuLayers"],
      ["E", "动手 & 调试", "新增一个 Orch 的完整步骤、调试工具箱", "P25 – P27", "LuTerminal"],
    ];
    const w = 1.66, g = 0.15;
    for (let i = 0; i < parts.length; i++) {
      const [L, ttl, d, pg, ic] = parts[i];
      const x = 0.55 + i * (w + g), y = 1.55;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 3.0, fill: { color: i === 2 ? C.navy : C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
      const dark = i === 2;
      s.addText(L, { x: x + 0.18, y: y + 0.2, w: 0.8, h: 0.65, fontFace: H, fontSize: 36, bold: true, color: dark ? C.tealL : C.teal, margin: 0 });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + w - 0.6, y: y + 0.32, w: 0.4, h: 0.4, fill: { color: dark ? C.teal : C.tealBg }, line: { type: "none" }, rectRadius: 0.08 });
      s.addImage({ data: await icon(ic, dark ? "#FFFFFF" : "#0F766E"), x: x + w - 0.52, y: y + 0.4, w: 0.24, h: 0.24 });
      s.addText(ttl, { x: x + 0.18, y: y + 1.0, w: w - 0.3, h: 0.55, fontFace: B, fontSize: 13, bold: true, color: dark ? C.white : C.ink, valign: "top", margin: 0 });
      s.addText(d, { x: x + 0.18, y: y + 1.6, w: w - 0.3, h: 1.0, fontFace: B, fontSize: 9.5, color: dark ? "CBD5E1" : C.body, valign: "top", margin: 0 });
      s.addText(pg, { x: x + 0.18, y: y + 2.62, w: w - 0.3, h: 0.25, fontFace: B, fontSize: 8.5, bold: true, color: dark ? C.tealL : C.tealD, margin: 0 });
    }
    s.addText("前置知识：C++ 基础 + 交换机转发的基本概念即可，不需要 SONiC 经验。Part C 是全场最重要的一节。", { x: 0.55, y: 4.72, w: 8.9, h: 0.3, fontFace: B, fontSize: 10, italic: true, color: C.muted, margin: 0 });
  }

  // 3 DIVIDER A
  divider("div_arch.jpg", "PART A  ·  BIG PICTURE", "全局视角", "orchagent 在 SONiC 里站在哪里？一条配置如何从数据库走到芯片？");

  // 4 ARCHITECTURE
  {
    const s = contentSlide("PART A  ·  01  ·  ARCHITECTURE", "SONiC 分层架构：orchagent 居中翻译");
    const rows = [
      ["应用 / 协议", ["CLI", "gNMI", "FRR (BGP)", "LLDP", "teamd"], "chip"],
      ["适配层 *mgrd / *syncd", ["portmgrd", "intfmgrd", "vlanmgrd", "fpmsyncd", "neighsyncd"], "chip"],
      ["Redis 数据库", ["CONFIG_DB", "APPL_DB", "STATE_DB", "ASIC_DB"], "db"],
      ["swss 容器", ["orchagent  ·  30+ Orch  ·  libsairedis"], "orch"],
      ["syncd 容器", ["syncd  ·  vendor SAI  ·  SDK"], "plain"],
      ["硬件", ["ASIC 交换芯片"], "hw"],
    ];
    const x0 = 2.05, wAll = 4.45, rh = 0.46, g = 0.1;
    rows.forEach(([lab, items, kind], i) => {
      const y = 1.5 + i * (rh + g);
      s.addText(lab, { x: 0.55, y, w: 1.4, h: rh, fontFace: B, fontSize: 9, bold: true, color: C.muted, align: "right", valign: "middle", margin: 0 });
      const n = items.length, gg = 0.08, iw = (wAll - gg * (n - 1)) / n;
      items.forEach((it, j) => {
        const x = x0 + j * (iw + gg);
        if (kind === "chip") box(s, { x, y, w: iw, h: rh, text: it, size: 9, fill: C.white });
        if (kind === "db") box(s, { x, y, w: iw, h: rh, text: it, size: 9, font: M, bold: true, fill: C.teal, color: C.white, line: null });
        if (kind === "orch") box(s, { x, y, w: iw, h: rh, text: it, size: 11, bold: true, fill: C.navy, color: C.white, line: C.teal, sh: true });
        if (kind === "plain") box(s, { x, y, w: iw, h: rh, text: it, size: 10, fill: "E2E8F0", color: C.ink, line: null });
        if (kind === "hw") box(s, { x, y, w: iw, h: rh, text: it, size: 10, bold: true, fill: "334155", color: C.white, line: null });
      });
    });
    punch(s, { x: 6.75, y: 1.5, w: 2.7, h: 3.26, label: "今天的主角", text: "SWSS = Switch State Service\n\norchagent 是唯一把「应用意图」翻译成 SAI 对象的进程，再交给 syncd 写进芯片", size: 13 });
  }

  // 5 JOURNEY
  {
    const s = contentSlide("PART A  ·  02  ·  DATA FLOW", "一条路由的旅程：从 BGP 到芯片");
    const steps = [
      ["FRR / zebra", "BGP 学到 10.0.0.0/24 后经 FPM 推送给 fpmsyncd"],
      ["fpmsyncd", "写入 APPL_DB 的 ROUTE_TABLE，字段 nexthop / ifname"],
      ["Select 唤醒", "orchagent 中 RouteOrch 的 Consumer fd 就绪 → execute()"],
      ["RouteOrch", "解析下一跳后调用 SAI：create_route_entry()"],
      ["libsairedis", "SAI 调用被序列化写入 ASIC_DB，同时记录 sairedis.rec"],
      ["syncd", "读取 ASIC_DB，调用厂商 SAI / SDK 编程芯片"],
    ];
    const w = 1.38, g = 0.124, y = 1.55;
    line(s, 0.55 + w / 2, y + 0.18, 0.55 + 5 * (w + g) + w / 2, y + 0.18, C.teal, 1.5);
    steps.forEach(([ttl, d], i) => {
      const x = 0.55 + i * (w + g);
      const hot = i === 2 || i === 3;
      s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.45, w, h: 1.8, fill: { color: hot ? C.navy : C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      numCircle(s, x + w / 2 - 0.18, y, i + 1);
      s.addText(ttl, { x: x + 0.1, y: y + 0.58, w: w - 0.2, h: 0.4, fontFace: B, fontSize: 11.5, bold: true, color: hot ? C.tealL : C.ink, margin: 0, valign: "top" });
      s.addText(d, { x: x + 0.1, y: y + 1.0, w: w - 0.2, h: 1.18, fontFace: B, fontSize: 9.5, color: hot ? "E2E8F0" : C.body, margin: 0, valign: "top" });
    });
    s.addText("orchagent 负责 ③ ④", { x: 0.55 + 2 * (w + g), y: y + 2.38, w: 2 * w + g, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, align: "center", margin: 0 });
    strip(s, { x: 0.55, y: 4.38, w: 8.9, h: 0.68, label: "关键认知", size: 10.5, text: "orchagent 只和「SAI 抽象」打交道，不直接碰硬件；芯片差异由 syncd + 厂商 SAI 吸收。处理结果还会经 ResponsePublisher 回写 APPL_STATE_DB。" });
  }

  // 6 REDIS DBs
  {
    const s = contentSlide("PART A  ·  03  ·  REDIS DATABASES", "Redis 数据库分工：谁写、谁读");
    const hdr = (x) => ({ text: x, options: { bold: true, color: C.white, fill: { color: C.navy }, fontFace: B } });
    const r = (cells, alt) => cells.map((c, i) => ({ text: c, options: { fontFace: i === 0 || i === 4 ? M : B, fill: { color: alt ? "F8FAFC" : C.white }, color: i === 0 ? C.tealD : C.ink, bold: i === 0 } }));
    const rows = [
      [hdr("数据库"), hdr("编号"), hdr("谁写"), hdr("谁读"), hdr("Key 示例")],
      r(["CONFIG_DB", "4", "CLI / config_db.json", "*mgrd、部分 Orch", "PORT|Ethernet0"], false),
      r(["APPL_DB", "0", "*mgrd、*syncd", "orchagent", "ROUTE_TABLE:10.0.0.0/24"], true),
      r(["STATE_DB", "6", "各守护进程", "其它守护进程 / Orch", "PORT_TABLE|Ethernet0"], false),
      r(["ASIC_DB", "1", "orchagent（libsairedis）", "syncd", "ASIC_STATE:SAI_OBJECT_TYPE_…"], true),
      r(["COUNTERS_DB", "2", "syncd（flex counter）", "CLI / telemetry", "COUNTERS:oid:0x1000…"], false),
      r(["APPL_STATE_DB", "14", "orchagent（ResponsePublisher）", "fpmsyncd 等", "ROUTE_TABLE:10.0.0.0/24"], true),
    ];
    s.addTable(rows, { x: 0.55, y: 1.5, w: 8.9, colW: [1.45, 0.6, 2.05, 1.85, 2.95], rowH: 0.36, fontSize: 9.5, border: { type: "solid", pt: 0.5, color: "E2E8F0" }, valign: "middle" });
    strip(s, { x: 0.55, y: 4.3, w: 8.9, h: 0.75, label: "KEY 分隔符", size: 10, text: [
      t("CONFIG_DB / STATE_DB 用 "), mono("'|'", { bold: true, color: C.tealD }), t("（PORT|Ethernet0），APPL_DB 用 "), mono("':'", { bold: true, color: C.tealD }),
      t("（PORT_TABLE:Ethernet0）。orch.h 中的 config_db_key_delimiter / delimiter 就是这两个常量。"),
    ] });
  }

  // 7 DIVIDER B
  divider("div_core.jpg", "PART B  ·  CORE ABSTRACTIONS", "核心抽象", "Orch  ·  Executor  ·  Consumer  ·  Selectable");

  // 8 CLASS DIAGRAM
  {
    const s = contentSlide("PART B  ·  04  ·  CLASS MAP", "一张图看懂类关系");
    const node = (x, y, w, h, name, sub, dark = false) => {
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: dark ? C.navy : C.white }, line: { color: dark ? C.teal : C.line, width: 1 }, shadow: shadow() });
      s.addText([br(name, { bold: true, fontFace: M, fontSize: 11, color: dark ? C.tealL : C.ink }), t(sub, { fontSize: 8.5, color: dark ? "CBD5E1" : C.muted })],
        { x: x + 0.1, y, w: w - 0.2, h, fontFace: B, align: "center", valign: "middle", margin: 0 });
    };
    node(0.55, 1.5, 5.2, 0.58, "swss::Selectable", "getFd() · readData() · hasCachedData() —— 可被 Select (epoll) 等待的东西");
    node(0.55, 2.42, 5.2, 0.66, "Executor", "m_selectable（拥有）· m_orch（回指）· execute() · drain()", true);
    node(0.55, 3.5, 1.75, 0.7, "ConsumerBase", "m_toSync · RetryCache");
    node(2.42, 3.5, 1.65, 0.7, "ExecutableTimer", "包 SelectableTimer");
    node(4.19, 3.5, 1.56, 0.7, "Notifier", "包 NotificationConsumer");
    node(0.55, 4.48, 1.75, 0.58, "Consumer", "execute() · drain()");
    arrow(s, 3.15, 2.42, 3.15, 2.08, C.ink, 1.25);
    s.addText("is-a + has-a（装饰器）", { x: 3.25, y: 2.12, w: 2.2, h: 0.25, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    [1.425, 3.245, 4.97].forEach((cx) => arrow(s, cx, 3.5, cx, 3.08, C.ink, 1.25));
    arrow(s, 1.425, 4.48, 1.425, 4.2, C.ink, 1.25);

    node(6.2, 2.3, 3.25, 0.9, "Orch", "m_consumerMap：name → shared_ptr<Executor>\ndoTask() · doTask(Consumer&)", true);
    node(6.2, 3.5, 3.25, 0.62, "Orch2", "+ Request 解析器 · addOperation / delOperation");
    node(6.2, 4.42, 3.25, 0.64, "PortsOrch · RouteOrch · AclOrch …", "具体业务 Orch（继承 Orch 或 Orch2）");
    arrow(s, 7.825, 3.5, 7.825, 3.2, C.ink, 1.25);
    arrow(s, 7.825, 4.42, 7.825, 4.12, C.ink, 1.25);
    line(s, 5.75, 2.75, 6.2, 2.75, C.teal, 2, "dash");
    s.addText("1 : N", { x: 5.72, y: 2.47, w: 0.5, h: 0.24, fontFace: B, fontSize: 9, bold: true, color: C.tealD, align: "center", margin: 0 });
    s.addText([t("箭头 = 继承；", { bold: true }), t("虚线 = Orch 拥有多个 Executor，每个 Executor 通过 m_orch 回指唯一的 Orch")],
      { x: 6.2, y: 1.5, w: 3.25, h: 0.6, fontFace: B, fontSize: 9, color: C.muted, margin: 0, valign: "top" });
  }

  // 9 ORCH
  {
    const s = contentSlide("PART B  ·  05  ·  ORCH", "Orch：一个功能领域，一个 Orch");
    s.addText("m_orchList（节选，共 30+）", { x: 0.55, y: 1.45, w: 4, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 1, margin: 0 });
    const orchs = ["SwitchOrch", "PortsOrch", "IntfsOrch", "NeighOrch", "RouteOrch", "NhgOrch", "AclOrch", "BufferOrch", "QosOrch", "VRFOrch", "FdbOrch", "MirrorOrch"];
    orchs.forEach((o, i) => {
      const c = i % 4, r = Math.floor(i / 4);
      box(s, { x: 0.55 + c * 0.99, y: 1.78 + r * 0.5, w: 0.92, h: 0.4, text: o, font: M, size: 8, bold: o === "RouteOrch", fill: o === "RouteOrch" ? C.navy : C.white, color: o === "RouteOrch" ? C.tealL : C.ink });
    });
    await card(s, { x: 0.55, y: 3.4, w: 3.89, h: 1.65, title: "Orch 的三件事", titleSize: 12, body: [
      br("① 订阅表：构造函数传入 db + 表名"), br("② 处理：doTask() 里写业务逻辑"), t("③ 下发：调 SAI，维护本地状态与对象引用"),
    ], bodySize: 9.5 });
    code(s, { x: 4.7, y: 1.45, w: 4.75, h: 2.4, size: 7.5, file: "orch.cpp（简化）", src: `
void Orch::addConsumer(DBConnector *db, string tableName, int pri)
{
    auto id = db->getDbId();
    if (id == CONFIG_DB || id == STATE_DB || id == CHASSIS_APP_DB)
        addExecutor(new Consumer(
            new [[SubscriberStateTable]](db, tableName, ...),
            this, tableName));
    else
        addExecutor(new Consumer(
            new [[ConsumerStateTable]](db, tableName, gBatchSize, pri),
            this, tableName));
}` });
    strip(s, { x: 4.7, y: 3.98, w: 4.75, h: 1.07, size: 9.5, text: [
      br("构造 Orch = 为每张表 new 一个 Consumer。", { bold: true }),
      t("表名就是 Executor 名字（m_consumerMap 的 key，重复直接 throw）。CONFIG / STATE DB 用 keyspace 订阅，APPL_DB 用带批量 pop 的 ConsumerStateTable。"),
    ] });
  }

  // 10 EXECUTOR
  {
    const s = contentSlide("PART B  ·  06  ·  EXECUTOR", "Executor：装饰器 + 所有权");
    code(s, { x: 0.55, y: 1.45, w: 4.75, h: 3.6, size: 8, file: "orch.h", src: `
class Executor : public swss::Selectable
{
public:
    Executor(swss::Selectable *selectable, Orch *orch,
             const std::string &name);
    virtual ~Executor() { [[delete m_selectable;]] }

    // Decorating Selectable：全部转发给被装饰对象
    int getFd() override { return m_selectable->getFd(); }
    uint64_t readData() override { ... }

    Executor(const Executor&) = [[delete]];   // 禁止拷贝

    virtual void [[execute]]() { }   // fd 就绪时调用
    virtual void [[drain]]() { }     // 处理积压任务
    Orch *getOrch() const { return m_orch; }

protected:
    swss::Selectable *m_selectable; // 拥有
    Orch *m_orch;                   // 不拥有，只回指
    std::string m_name;             // 通常 = 表名
};` });
    const items = [
      ["一个 Orch 可以有多个 Executor", "多张表、定时器、SAI 通知，各对应一个 Executor，都放在 m_consumerMap 里。"],
      ["一个 Executor 只属于一个 Orch", "m_orch 指明「事件来了交给谁」，Consumer::drain() 直接调 m_orch->doTask(*this)。"],
      ["Executor 拥有 new 出来的 Selectable", "析构函数 (dtor) 里 delete；因此禁止拷贝，否则两个对象 delete 同一指针 → double free。"],
    ];
    items.forEach(([h1, d], i) => {
      const y = 1.45 + i * 0.97;
      s.addShape(pres.shapes.RECTANGLE, { x: 5.5, y, w: 3.95, h: 0.87, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      s.addText(String(i + 1), { x: 5.6, y, w: 0.45, h: 0.87, fontFace: H, fontSize: 26, bold: true, color: C.teal, align: "center", valign: "middle", margin: 0 });
      s.addText([br(h1, { bold: true, fontSize: 10.5, color: C.ink }), t(d, { fontSize: 9, color: C.body })], { x: 6.1, y: y + 0.06, w: 3.25, h: 0.75, fontFace: B, valign: "middle", margin: 0 });
    });
    punch(s, { x: 5.5, y: 4.4, w: 3.95, h: 0.65, label: "一句话", labelW: 0.7, text: "Select 只认 Selectable；Executor 伪装成它，又多知道了「交给谁处理」", size: 10 });
  }

  // 11 SELECTABLE TYPES
  {
    const s = contentSlide("PART B  ·  07  ·  EVENT SOURCES", "Executor 能包装哪些事件源");
    const cards = [
      ["LuDatabase", "ConsumerStateTable", [br("APPL_DB 的生产者 / 消费者通道：Redis 通知 + 批量 pops，批大小由 -b 参数控制（默认 128）。"), mono("→ Consumer → doTask(Consumer&)", { color: C.tealD, bold: true, fontSize: 9 })]],
      ["LuRadio", "SubscriberStateTable", [br("CONFIG_DB / STATE_DB 的 keyspace 订阅，任何进程直接写表都能收到。"), mono("→ Consumer → doTask(Consumer&)", { color: C.tealD, bold: true, fontSize: 9 })]],
      ["LuTimer", "SelectableTimer", [br("周期性任务，例如计数器轮询、老化、状态检查。"), mono("→ ExecutableTimer → doTask(SelectableTimer&)", { color: C.tealD, bold: true, fontSize: 9 })]],
      ["LuBell", "NotificationConsumer", [br("来自 syncd 的 SAI 通知：端口状态变化、FDB 学习事件等。"), mono("→ Notifier → doTask(NotificationConsumer&)", { color: C.tealD, bold: true, fontSize: 9 })]],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, ttl, body] = cards[i];
      await card(s, { x: 0.55 + (i % 2) * 4.55, y: 1.45 + Math.floor(i / 2) * 1.68, w: 4.35, h: 1.53, ic, title: ttl, titleFont: M, titleSize: 13, body, bodySize: 9.5 });
    }
    s.addText("另外还有 ZmqConsumerStateTable（ZMQ 高性能通道）、SelectableEvent 等；Orch 基类为每种类型提供了对应的 doTask 重载。", { x: 0.55, y: 4.86, w: 8.9, h: 0.28, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0 });
  }

  // 12 m_toSync
  {
    const s = contentSlide("PART B  ·  08  ·  TASK DATA", "Consumer 的待办清单：m_toSync");
    s.addText("KeyOpFieldsValuesTuple —— 一条任务长这样", { x: 0.55, y: 1.42, w: 6, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 1, margin: 0 });
    box(s, { x: 0.55, y: 1.72, w: 2.1, h: 0.55, text: "10.0.0.0/24", font: M, size: 11, bold: true, fill: C.navy, color: C.white, line: null });
    box(s, { x: 2.75, y: 1.72, w: 1.0, h: 0.55, text: "SET", font: M, size: 11, bold: true, fill: C.teal, color: C.white, line: null });
    box(s, { x: 3.85, y: 1.72, w: 5.6, h: 0.55, text: "[ (nexthop, 10.0.0.1), (ifname, Ethernet0) ]", font: M, size: 11, fill: C.white, color: C.ink });
    [["kfvKey(t)", 0.55, 2.1], ["kfvOp(t)", 2.75, 1.0], ["kfvFieldsValues(t)", 3.85, 5.6]].forEach(([l, x, w]) =>
      s.addText(l, { x, y: 2.3, w, h: 0.22, fontFace: M, fontSize: 8.5, color: C.muted, align: "center", margin: 0 }));
    await card(s, { x: 0.55, y: 2.75, w: 2.95, h: 2.3, ic: "LuListOrdered", title: "SyncMap m_toSync", titleFont: M, titleSize: 11, bodySize: 9.5, body: [
      br("std::multimap<key, tuple>"), br("同一 key 最多两条：DEL 在前、SET 在后"), t("遍历顺序按 key 排序，不是到达顺序"),
    ] });
    await card(s, { x: 3.65, y: 2.75, w: 2.95, h: 2.3, ic: "LuInbox", title: "m_toSyncQueue（可选）", titleFont: M, titleSize: 11, bodySize: 9.5, body: [
      br("setOrderedQueue(true) 后改用 deque"), br("严格保持到达顺序，同 key 合并由业务自己处理"), t("Orch2 暂不支持"),
    ] });
    punch(s, { x: 6.75, y: 2.75, w: 2.7, h: 2.3, text: "m_toSync 存的是每个 key 最新的「目标状态」(golden status)，不是事件流水账。", size: 13 });
  }

  // 13 DIVIDER C
  divider("div_loop.jpg", "PART C  ·  EVENT LOOP & TASK PIPELINE", "事件循环与任务处理", "select → execute → addToSync → doTask：全部逻辑都挂在这条链上");

  // 14 MAIN LOOP
  {
    const s = contentSlide("PART C  ·  09  ·  ORCHDAEMON", "OrchDaemon::start()：单线程主循环");
    box(s, { x: 0.75, y: 1.45, w: 5.1, h: 0.42, text: "启动 ring_thread；把所有 Orch 的 Selectables 加入 m_select", size: 9.5, fill: C.white });
    box(s, { x: 0.75, y: 2.07, w: 5.1, h: 0.48, text: "m_select->select(&s, SELECT_TIMEOUT = 1000 ms)", font: M, size: 10, bold: true, fill: C.navy, color: C.tealL, line: null, sh: true });
    const br3 = [
      [0.75, 1.62, "TIMEOUT", "flush() sairedis 管道\n所有 Orch doTask()"],
      [2.5, 1.7, "READY", "c = (Executor*)s\nc->execute()\n所有 Orch doTask()"],
      [4.33, 1.52, "ERROR", "收到关机信号 → 退出\n否则 continue"],
    ];
    br3.forEach(([x, w, k, d], i) => {
      s.addShape(pres.shapes.RECTANGLE, { x, y: 2.85, w, h: 1.2, fill: { color: i === 1 ? C.tealBg : C.white }, line: { color: i === 1 ? C.teal : "E2E8F0", width: 1 }, shadow: shadow() });
      s.addText([br(k, { bold: true, fontSize: 9, color: C.tealD, charSpacing: 2 }), t(d, { fontSize: 9, color: C.ink, fontFace: i === 1 ? M : B })], { x: x + 0.1, y: 2.9, w: w - 0.2, h: 1.1, fontFace: B, valign: "top", margin: 0 });
      arrow(s, 3.3, 2.55, x + w / 2, 2.85, C.teal, 1.25);
      arrow(s, x + w / 2, 4.05, x + w / 2, 4.3, C.teal, 1.25);
    });
    arrow(s, 3.3, 1.87, 3.3, 2.07, C.teal, 1.25);
    box(s, { x: 0.75, y: 4.3, w: 5.1, h: 0.42, text: "heartBeat · 每 ≥ 1 s 强制 flush · warm restart 就绪检查", size: 9.5, fill: C.white });
    line(s, 0.75, 4.51, 0.55, 4.51, C.tealD, 1.5);
    line(s, 0.55, 4.51, 0.55, 2.31, C.tealD, 1.5);
    arrow(s, 0.55, 2.31, 0.75, 2.31, C.tealD, 1.5);
    code(s, { x: 6.1, y: 1.45, w: 3.35, h: 2.75, size: 8, file: "orchdaemon.cpp（简化）", src: `
while (true) {
  ret = m_select->select(&s, SELECT_TIMEOUT);
  if (ret == Select::TIMEOUT) {
    flush();
    for (Orch *o : m_orchList)
      o->doTask();      // 扫积压
    continue;
  }
  auto *c = (Executor *)s;
  c->[[execute]]();
  for (Orch *o : m_orchList)
    o->[[doTask]]();
}` });
    punch(s, { x: 6.1, y: 4.32, w: 3.35, h: 0.73, label: "注意", labelW: 0.6, text: "所有 Orch 共用一个 epoll 线程，doTask 里千万别阻塞", size: 10 });
  }

  // 15 CALL CHAIN
  {
    const s = contentSlide("PART C  ·  10  ·  CALL CHAIN", "一次事件的完整调用链");
    const steps = [
      ["Consumer::execute()", "调用 pops() 从 Redis 批量取出任务"],
      ["processAnyTask()", "包成 lambda 后当场执行，或交给 RingBuffer"],
      ["addToSync()", "按规则合并进 m_toSync 并写 swss.rec"],
      ["drain()", "m_toSync 非空就调 m_orch->doTask(*this)，异常统一 catch"],
      ["XxxOrch::doTask()", "遍历 m_toSync 调 SAI：成功即 erase，需重试则保留"],
    ];
    const w = 1.68, g = 0.125, y = 1.5;
    line(s, 0.55 + w / 2, y + 0.18, 0.55 + 4 * (w + g) + w / 2, y + 0.18, C.teal, 1.5);
    steps.forEach(([ttl, d], i) => {
      const x = 0.55 + i * (w + g);
      const hot = i === 4;
      s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.45, w, h: 1.5, fill: { color: hot ? C.navy : C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      numCircle(s, x + w / 2 - 0.18, y, i + 1);
      s.addText(ttl, { x: x + 0.1, y: y + 0.56, w: w - 0.2, h: 0.36, fontFace: M, fontSize: 9, bold: true, color: hot ? C.tealL : C.tealD, margin: 0, valign: "top" });
      s.addText(d, { x: x + 0.1, y: y + 0.95, w: w - 0.2, h: 0.95, fontFace: B, fontSize: 9.5, color: hot ? "E2E8F0" : C.body, margin: 0, valign: "top" });
    });
    code(s, { x: 0.55, y: 3.75, w: 5.5, h: 1.3, size: 8.5, src: `
void Consumer::execute() {
    auto entries = make_shared<deque<KeyOpFieldsValuesTuple>>();
    getConsumerTable()->pops(*entries);
    processAnyTask([=]() { [[addToSync(entries); drain();]] });
}` });
    punch(s, { x: 6.2, y: 3.75, w: 3.25, h: 1.3, label: "隐式重试", text: "没处理完的任务留在 m_toSync，主循环每轮 Orch::doTask() 再 drain 一次", size: 10.5 });
  }

  // 16 MERGE RULES
  {
    const s = contentSlide("PART C  ·  11  ·  MERGE RULES", "addToSync 合并规则：只留最终意图");
    const cols = [["m_toSync 现状", 0.55, 2.2], ["新到任务", 2.95, 1.6], ["合并结果", 4.75, 2.45], ["说明", 7.4, 2.05]];
    cols.forEach(([l, x, w]) => s.addText(l, { x, y: 1.42, w, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 1, margin: 0 }));
    const chip = (x, y, txt, w) => {
      if (txt === "（空）") return s.addText(txt, { x, y, w, h: 0.38, fontFace: B, fontSize: 9.5, italic: true, color: C.muted, margin: 0, valign: "middle" });
      const del = txt === "DEL";
      box(s, { x, y, w, h: 0.38, text: txt, font: M, size: 9, bold: true, fill: del ? C.navy : C.tealBg, color: del ? C.white : C.tealD, line: null });
    };
    const rows = [
      [["（空）"], ["SET{a=1}"], ["SET{a=1}"], "新 key：直接插入"],
      [["SET{a=1,b=2}"], ["SET{b=3}"], ["SET{a=1,b=3}"], "字段级合并，同名字段新值覆盖"],
      [["SET{a=1}"], ["DEL"], ["DEL"], "DEL 覆盖该 key 的全部旧任务"],
      [["DEL"], ["SET{a=1}"], ["DEL", "SET{a=1}"], "保留 DEL 再追加 SET（同 key ≤ 2 条）"],
    ];
    rows.forEach(([cur, nw, res, note], i) => {
      const y = 1.72 + i * 0.68;
      s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y, w: 8.9, h: 0.58, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 } });
      const cy = y + 0.1;
      chip(0.7, cy, cur[0], 1.5);
      s.addText("+", { x: 2.5, y: cy, w: 0.3, h: 0.38, fontFace: H, fontSize: 16, bold: true, color: C.teal, align: "center", valign: "middle", margin: 0 });
      chip(2.95, cy, nw[0], 1.3);
      s.addText("=", { x: 4.35, y: cy, w: 0.3, h: 0.38, fontFace: H, fontSize: 16, bold: true, color: C.teal, align: "center", valign: "middle", margin: 0 });
      if (res.length === 1) chip(4.75, cy, res[0], 1.5);
      else { chip(4.75, cy, res[0], 0.75); chip(5.6, cy, res[1], 1.3); }
      s.addText(note, { x: 7.3, y, w: 2.1, h: 0.58, fontFace: B, fontSize: 9.5, color: C.body, valign: "middle", margin: 0 });
    });
    punch(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.58, label: "所以", labelW: 0.65, text: "doTask 看到的永远是压缩后的最终意图 → 业务逻辑必须幂等、可重入", size: 12 });
  }

  // 17 doTask + status
  {
    const s = contentSlide("PART C  ·  12  ·  DOTASK", "doTask 的标准写法与返回状态");
    code(s, { x: 0.55, y: 1.45, w: 5.05, h: 3.6, size: 8, file: "xxxorch.cpp", src: `
void XxxOrch::doTask(Consumer &consumer)
{
    if (!gPortsOrch->allPortsReady())
        return;                        // 依赖未就绪：整批先不处理

    auto it = consumer.m_toSync.begin();
    while (it != consumer.m_toSync.end())
    {
        KeyOpFieldsValuesTuple t = it->second;
        string key = kfvKey(t);
        string op  = kfvOp(t);

        task_process_status st = (op == SET_COMMAND)
                               ? doSet(key, kfvFieldsValues(t))
                               : doDel(key);

        if (st == [[task_need_retry]]) { ++it; continue; } // 留到下轮
        it = consumer.m_toSync.[[erase]](it);               // 其余出队
    }
}` });
    const hd = (x) => ({ text: x, options: { bold: true, color: C.white, fill: { color: C.navy } } });
    const rw = (a, b, c, hot) => [
      { text: a, options: { fontFace: M, bold: true, color: hot ? C.white : C.tealD, fill: { color: hot ? C.teal : C.white } } },
      { text: b, options: { fill: { color: hot ? C.tealBg : C.white } } },
      { text: c, options: { fill: { color: hot ? C.tealBg : C.white }, bold: hot } },
    ];
    s.addTable([
      [hd("task_process_status"), hd("含义"), hd("惯常处理")],
      rw("task_success", "处理成功", "erase"),
      rw("task_invalid_entry", "配置非法", "erase + 报错"),
      rw("task_failed", "SAI 等失败", "erase"),
      rw("task_need_retry", "依赖 / 资源未就绪", "保留重试", true),
      rw("task_ignore", "无需处理", "erase"),
      rw("task_duplicated", "重复任务", "erase"),
    ], { x: 5.8, y: 1.45, w: 3.65, colW: [1.55, 1.15, 0.95], rowH: 0.38, fontFace: B, fontSize: 8.5, color: C.ink, border: { type: "solid", pt: 0.5, color: "E2E8F0" }, valign: "middle" });
    strip(s, { x: 5.8, y: 4.25, w: 3.65, h: 0.8, size: 9, text: "SAI 返回值交给 handleSaiCreate / Set / RemoveStatus()，映射成 task_*；严重错误会进入 handleSaiFailure。" });
  }

  // 18 DIVIDER D
  divider("div_adv.jpg", "PART D  ·  ADVANCED", "进阶机制", "RetryCache  ·  RingBuffer  ·  Orch2  ·  对象引用  ·  Warm boot");

  // 19 RETRYCACHE
  {
    const s = contentSlide("PART D  ·  13  ·  RETRYCACHE", "RetryCache：按依赖精准唤醒，告别空转");
    s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y: 1.45, w: 4.35, h: 1.05, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.75, y: 1.67, w: 0.44, h: 0.44, fill: { color: C.teal }, line: { type: "none" }, rectRadius: 0.08 });
    s.addImage({ data: await icon("LuTriangleAlert"), x: 0.84, y: 1.76, w: 0.26, h: 0.26 });
    s.addText([br("问题", { bold: true, fontSize: 12, color: C.ink, fontFace: H }), t("task_need_retry 的任务每轮主循环都被重新遍历；几十万条路由等同一个依赖时，CPU 在空转。", { fontSize: 9.5, color: C.body })],
      { x: 1.33, y: 1.5, w: 3.45, h: 0.95, fontFace: B, valign: "middle", margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 5.1, y: 1.45, w: 4.35, h: 1.05, fill: { color: C.navy }, line: { type: "none" }, shadow: shadow() });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.3, y: 1.67, w: 0.44, h: 0.44, fill: { color: C.teal }, line: { type: "none" }, rectRadius: 0.08 });
    s.addImage({ data: await icon("LuCircleCheck"), x: 5.39, y: 1.76, w: 0.26, h: 0.26 });
    s.addText([br("解法", { bold: true, fontSize: 12, color: C.tealL, fontFace: H }), t("把任务连同它在等的 Constraint 一起停放；依赖满足时只唤醒相关任务。", { fontSize: 9.5, color: "E2E8F0" })],
      { x: 5.88, y: 1.5, w: 3.45, h: 0.95, fontFace: B, valign: "middle", margin: 0 });
    const steps = [
      ["addToRetry(task, cst)", "任务移出 m_toSync，按 Constraint 分组存进 RetryCache"],
      ["notifyRetry(orch, exec, cst)", "依赖方处理完成后通知：mark_resolved(cst)"],
      ["retryToSync(exec, 30000)", "按配额把已解决约束的任务搬回 m_toSync，防止饿死新任务"],
    ];
    steps.forEach(([ttl, d], i) => {
      const x = 0.55 + i * 3.075, w = 2.75;
      s.addShape(pres.shapes.RECTANGLE, { x, y: 2.75, w, h: 1.15, fill: { color: C.white }, line: { color: C.teal, width: 1 }, shadow: shadow() });
      numCircle(s, x + 0.12, 2.87, i + 1, 0.32);
      s.addText(ttl, { x: x + 0.52, y: 2.84, w: w - 0.6, h: 0.36, fontFace: M, fontSize: 8.5, bold: true, color: C.tealD, valign: "middle", margin: 0 });
      s.addText(d, { x: x + 0.15, y: 3.25, w: w - 0.3, h: 0.6, fontFace: B, fontSize: 9.5, color: C.body, valign: "top", margin: 0 });
      if (i < 2) arrow(s, x + w + 0.03, 3.32, x + w + 0.3, 3.32, C.teal, 1.75);
    });
    s.addText("Constraint = (ConstraintType, data)", { x: 0.55, y: 4.08, w: 5.5, h: 0.24, fontFace: M, fontSize: 9, bold: true, color: C.ink, margin: 0 });
    const cs = ["RETRY_CST_PIC", "RETRY_CST_PIC_REF", "RETRY_CST_MYSID_VRF", "RETRY_CST_MYSID_NEXTHOP", "RETRY_CST_SAI_RESOURCE"];
    const cw = [1.12, 1.32, 1.5, 1.82, 1.72];
    let cx = 0.55;
    cs.forEach((c, i) => { const yy = i < 3 ? 4.38 : 4.75; if (i === 3) cx = 0.55; box(s, { x: cx, y: yy, w: cw[i], h: 0.3, text: c, font: M, size: 7.5, fill: C.tealBg, color: C.tealD, line: null, bold: true }); cx += cw[i] + 0.08; });
    punch(s, { x: 6.2, y: 4.05, w: 3.25, h: 1.0, label: "谁在用", text: "RouteOrch · Srv6Orch · AclOrch\n进出记录在 retry.rec", size: 10 });
  }

  // 20 RINGBUFFER
  {
    const s = contentSlide("PART D  ·  14  ·  RINGBUFFER", "RingBuffer：把路由处理挪到独立线程");
    s.addText("Executor::processAnyTask(task) 的三条路", { x: 0.55, y: 1.42, w: 5.5, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 1, margin: 0 });
    const ways = [
      ["gRingBuffer 为空，或 ring 线程未启动", "当场执行 task()：默认行为，未加 -R 时就走这条"],
      ["当前 Executor 不归 Ring 管", "等 Ring 空且空闲 (IsEmpty && IsIdle)，再在主线程执行，避免并发"],
      ["当前 Executor 归 Ring 管（目前只有 ROUTE_TABLE）", "push 进 RingBuffer 并 notify，由 ring 线程执行"],
    ];
    ways.forEach(([c, a], i) => {
      const y = 1.75 + i * 0.8, hot = i === 2;
      s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y, w: 5.45, h: 0.7, fill: { color: hot ? C.navy : C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      s.addText(String(i + 1), { x: 0.62, y, w: 0.42, h: 0.7, fontFace: H, fontSize: 22, bold: true, color: hot ? C.tealL : C.teal, align: "center", valign: "middle", margin: 0 });
      s.addText([br(c, { bold: true, fontSize: 9.5, color: hot ? C.white : C.ink }), t(a, { fontSize: 9, color: hot ? "CBD5E1" : C.body })], { x: 1.1, y, w: 4.8, h: 0.7, fontFace: B, valign: "middle", margin: 0 });
    });
    const cx = 7.75, cy = 2.55, R = 0.95;
    s.addShape(pres.shapes.OVAL, { x: cx - R - 0.12, y: cy - R - 0.12, w: 2 * R + 0.24, h: 2 * R + 0.24, fill: { color: C.light }, line: { color: C.line, width: 1, dashType: "dash" } });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * Math.PI - Math.PI / 2;
      const filled = k < 5;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx + R * Math.cos(a) - 0.14, y: cy + R * Math.sin(a) - 0.14, w: 0.28, h: 0.28, rectRadius: 0.05, fill: { color: filled ? C.teal : C.white }, line: { color: C.teal, width: 1 } });
    }
    s.addText([br("RingBuffer", { bold: true, fontFace: M, fontSize: 10, color: C.ink }), t("RING_SIZE = 30", { fontFace: M, fontSize: 8, color: C.muted })], { x: cx - 0.7, y: cy - 0.3, w: 1.4, h: 0.6, align: "center", valign: "middle", margin: 0 });
    s.addText([br("ring_thread：popRingBuffer()", { bold: true, fontFace: M, fontSize: 8.5, color: C.ink }), t("pauseThread() 等待 → pop → func() → setIdle(true)", { fontSize: 8.5, color: C.body })],
      { x: 6.3, y: 3.72, w: 3.15, h: 0.5, fontFace: B, align: "center", valign: "middle", margin: 0 });
    punch(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, label: "开启方式", text: "orchagent -R。主线程只管从 Redis pop，RouteOrch 的重活交给 ring 线程 → 大规模路由收敛更快；Ring 忙时主循环跳过 Orch::doTask()", size: 10 });
  }

  // 21 ORCH2
  {
    const s = contentSlide("PART D  ·  15  ·  ORCH2", "Orch2 + Request：声明式解析，少写样板");
    code(s, { x: 0.55, y: 1.45, w: 4.55, h: 2.55, size: 8.5, file: "vrforch.h（节选）", src: `
const request_description_t request_description = {
    { REQ_T_STRING },                   // key 的类型
    {                                   // 字段 → 类型
        { "v4",         REQ_T_BOOL },
        { "src_mac",    REQ_T_MAC_ADDRESS },
        { "ttl_action", REQ_T_PACKET_ACTION },
        { "vni",        REQ_T_UINT },
    },
    { }                                 // 必选字段
};
class VRFRequest : public [[Request]] {
public:
    VRFRequest() : Request(request_description, ':') { }
};` });
    strip(s, { x: 0.55, y: 4.2, w: 4.55, h: 0.85, label: "谁在用", stack: true, size: 9.5, text: "VRFOrch · VxlanTunnelOrch · VNetOrch · MuxOrch · NvgreTunnelOrch · DashEniFwdOrch" });
    const fx = 5.4, fw = 4.05;
    box(s, { x: fx, y: 1.45, w: fw, h: 0.48, text: "Orch2::doTask(Consumer &consumer)", font: M, size: 9.5, bold: true, fill: C.navy, color: C.tealL, line: null, sh: true });
    box(s, { x: fx, y: 2.18, w: fw, h: 0.62, text: "request_.parse(tuple)\n按描述做类型校验 + 转换，失败抛异常", size: 9.5, fill: C.white, sh: true });
    box(s, { x: fx, y: 3.08, w: 1.95, h: 0.55, text: "SET → addOperation()", font: M, size: 8.5, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    box(s, { x: fx + 2.1, y: 3.08, w: 1.95, h: 0.55, text: "DEL → delOperation()", font: M, size: 8.5, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    box(s, { x: fx, y: 3.92, w: fw, h: 0.55, text: "返回 true → erase；false → 保留到下轮重试", size: 9.5, fill: C.white, sh: true });
    arrow(s, fx + fw / 2, 1.93, fx + fw / 2, 2.18);
    arrow(s, fx + 0.97, 2.8, fx + 0.97, 3.08);
    arrow(s, fx + 3.07, 2.8, fx + 3.07, 3.08);
    arrow(s, fx + 0.97, 3.63, fx + 0.97, 3.92);
    arrow(s, fx + 3.07, 3.63, fx + 3.07, 3.92);
    s.addText("解析、异常捕获、request_.clear() 都由基类完成，子类只关心业务。", { x: fx, y: 4.6, w: fw, h: 0.45, fontFace: B, fontSize: 9.5, italic: true, color: C.body, margin: 0, valign: "bottom" });
  }

  // 22 OBJECT REFERENCES
  {
    const s = contentSlide("PART D  ·  16  ·  OBJECT REFERENCES", "对象引用管理：先建被依赖，后删依赖方");
    const objs = [["BUFFER_PG", "Ethernet0|3"], ["BUFFER_PROFILE", "pg_lossless_profile"], ["BUFFER_POOL", "ingress_lossless_pool"]];
    objs.forEach(([tb, nm], i) => {
      const x = 0.55 + i * 3.15;
      s.addShape(pres.shapes.RECTANGLE, { x, y: 1.5, w: 2.6, h: 0.72, fill: { color: i === 1 ? C.navy : C.white }, line: { color: i === 1 ? C.teal : C.line, width: 1 }, shadow: shadow() });
      s.addText([br(tb, { bold: true, fontFace: M, fontSize: 10, color: i === 1 ? C.tealL : C.tealD }), t(nm, { fontFace: M, fontSize: 9, color: i === 1 ? C.white : C.ink })], { x: x + 0.1, y: 1.5, w: 2.4, h: 0.72, align: "center", valign: "middle", margin: 0 });
      if (i < 2) {
        arrow(s, x + 2.63, 1.86, x + 3.12, 1.86, C.teal, 1.75);
        s.addText(i === 0 ? "profile" : "pool", { x: x + 2.6, y: 1.58, w: 0.55, h: 0.2, fontFace: M, fontSize: 7.5, color: C.muted, align: "center", margin: 0 });
      }
    });
    code(s, { x: 0.55, y: 2.5, w: 4.45, h: 2.12, size: 8.5, file: "orch.h", src: `
typedef struct {
    set<string> m_objsDependingOnMe;        // 谁引用我
    map<string,string> m_objsReferencingByMe; // 我引用谁
    sai_object_id_t m_saiObjectId;          // 对应的 SAI OID
    bool m_pendingRemove;                   // 想删但仍被引用
} referenced_object;

// type_map：表名 → (对象名 → referenced_object)` });
    const apis = [
      ["resolveFieldRefValue()", "解析字段中的引用 → SAI OID；对象未就绪返回 not_resolved（→ need_retry）"],
      ["setObjectReference()", "建立 / 更新双向引用关系"],
      ["isObjectBeingReferenced()", "删除前检查：仍被引用 → 置 m_pendingRemove，稍后再删"],
      ["removeObject()", "删除对象并清理引用记录"],
    ];
    apis.forEach(([a, d], i) => {
      const y = 2.5 + i * 0.545;
      s.addShape(pres.shapes.RECTANGLE, { x: 5.2, y, w: 4.25, h: 0.47, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 } });
      s.addShape(pres.shapes.RECTANGLE, { x: 5.2, y, w: 0.06, h: 0.47, fill: { color: C.teal }, line: { type: "none" } });
      s.addText([br(a, { fontFace: M, bold: true, fontSize: 8.5, color: C.tealD }), t(d, { fontSize: 8.5, color: C.body })], { x: 5.35, y, w: 4.0, h: 0.47, fontFace: B, valign: "middle", margin: 0 });
    });
    s.addText("主要用户：BufferOrch、QosOrch（profile / scheduler / map 之间层层引用）", { x: 0.55, y: 4.7, w: 8.9, h: 0.3, fontFace: B, fontSize: 9.5, italic: true, color: C.muted, margin: 0 });
  }

  // 23 WARM BOOT
  {
    const s = contentSlide("PART D  ·  17  ·  WARM BOOT", "Warm boot：从 Redis 恢复，不打断转发");
    const steps = [
      ["bake()", "各 Consumer 调用 refillToSync()，把 Redis 现有数据全部灌进 m_toSync"],
      ["doTask × 3", "① Switch / Port 初始化\n② 依赖端口的配置\n③ 乱序剩余（跳过 Mirror）"],
      ["Mirror + ACL", "MirrorOrch、AclOrch 依赖其它全部就绪，放到最后处理"],
      ["Validation", "确认 dumpPendingTasks 为空，否则打印积压"],
      ["APPLY_VIEW", "syncd 对比新旧视图，只下发差异；最后调用 onWarmBootEnd()"],
    ];
    const w = 1.62, g = 0.2, y = 1.5;
    line(s, 0.55 + w / 2, y + 0.18, 0.55 + 4 * (w + g) + w / 2, y + 0.18, C.teal, 2);
    steps.forEach(([ttl, d], i) => {
      const x = 0.55 + i * (w + g);
      numCircle(s, x + w / 2 - 0.18, y, i + 1);
      s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.5, w, h: 1.85, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.5, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
      s.addText(ttl, { x: x + 0.12, y: y + 0.63, w: w - 0.24, h: 0.32, fontFace: M, fontSize: 10.5, bold: true, color: C.tealD, margin: 0 });
      s.addText(d, { x: x + 0.12, y: y + 1.0, w: w - 0.24, h: 1.3, fontFace: B, fontSize: 10, color: C.body, valign: "top", margin: 0, paraSpaceAfter: 2 });
    });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y: 4.25, w: 8.9, h: 0.8, fill: { color: C.navy }, line: { type: "none" }, shadow: shadow() });
    s.addText("WARMSTART 状态", { x: 0.75, y: 4.25, w: 1.5, h: 0.8, fontFace: B, fontSize: 8.5, bold: true, color: C.tealL, charSpacing: 2, valign: "middle", margin: 0 });
    ["INITIALIZED", "RESTORED", "RECONCILED"].forEach((st, i) => {
      box(s, { x: 2.3 + i * 1.55, y: 4.45, w: 1.3, h: 0.4, text: st, font: M, size: 8.5, bold: true, fill: C.teal, color: C.white, line: null });
      if (i < 2) arrow(s, 3.62 + i * 1.55, 4.65, 3.83 + i * 1.55, 4.65, C.tealL, 1.5);
    });
    s.addText("重启前：orchagent_restart_check 询问 → checkRestartReady() → 冻结 (freeze) 等待重启", { x: 6.95, y: 4.25, w: 2.4, h: 0.8, fontFace: B, fontSize: 8.5, color: "CBD5E1", valign: "middle", margin: 0 });
  }

  // 24 DIVIDER E
  divider("div_hands.jpg", "PART E  ·  HANDS-ON & DEBUG", "动手 & 调试", "新增一个 Orch 要改哪些地方？出了问题去哪里看？");

  // 25 SIX STEPS
  {
    const s = contentSlide("PART E  ·  18  ·  ADD A NEW ORCH", "新增一个 Orch：六步走");
    const steps = [
      ["定义表", "在 sonic-swss-common 的 schema.h 加表名（如 APP_FOO_TABLE_NAME），并补 YANG 模型"],
      ["写类", "class FooOrch : public Orch（字段解析多就用 Orch2），构造函数传 db + 表名"],
      ["实现 doTask", "遍历 m_toSync，调 sai_xxx_api，按返回状态 erase 或保留"],
      ["注册", "OrchDaemon::init() 里 new FooOrch，gDirectory.set()，加入 m_orchList（顺序 = 依赖顺序）"],
      ["编译", "把新源文件加进 orchagent/Makefile.am 和 tests/mock_tests/Makefile.am"],
      ["测试", "mock_tests（gtest，不需要真机）+ tests/test_foo.py（DVS 虚拟交换机）"],
    ];
    steps.forEach(([ttl, d], i) => {
      const x = 0.55 + (i % 3) * 3.025, y = 1.45 + Math.floor(i / 3) * 1.83, w = 2.85, h = 1.65;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: i === 2 ? C.navy : C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
      s.addText(String(i + 1).padStart(2, "0"), { x: x + 0.2, y: y + 0.17, w: 0.7, h: 0.5, fontFace: H, fontSize: 24, bold: true, color: i === 2 ? C.tealL : C.teal, margin: 0 });
      s.addText(ttl, { x: x + 0.95, y: y + 0.2, w: w - 1.1, h: 0.45, fontFace: B, fontSize: 13, bold: true, color: i === 2 ? C.white : C.ink, valign: "middle", margin: 0 });
      s.addText(d, { x: x + 0.2, y: y + 0.75, w: w - 0.4, h: h - 0.85, fontFace: B, fontSize: 9.5, color: i === 2 ? "E2E8F0" : C.body, valign: "top", margin: 0 });
    });
  }

  // 26 SKELETON
  {
    const s = contentSlide("PART E  ·  19  ·  SKELETON", "代码骨架与常见坑");
    code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 8, file: "fooorch.h / orchdaemon.cpp", src: `
class FooOrch : public Orch
{
public:
    FooOrch(DBConnector *db, const string &table)
        : Orch(db, table) { }            // 一张表 = 一个 Consumer
private:
    map<string, sai_object_id_t> m_fooMap; // 本地状态
    void [[doTask]](Consumer &consumer) override;
    task_process_status addFoo(const string &key,
                               const vector<FieldValueTuple> &fvs);
    task_process_status delFoo(const string &key);
};

// OrchDaemon::init()
gFooOrch = new FooOrch(m_applDb, APP_FOO_TABLE_NAME);
gDirectory.set(gFooOrch);
m_orchList.push_back(gFooOrch);           // 顺序 = 依赖顺序` });
    s.addText("常见坑", { x: 6.4, y: 1.42, w: 3, h: 0.3, fontFace: H, fontSize: 15, bold: true, color: C.ink, margin: 0 });
    const pits = [
      "依赖未就绪要返回 need_retry，千万别直接 erase",
      "doTask 必须幂等：同一个 SET 可能来两次",
      "不要阻塞主线程：不 sleep、不同步等待",
      "SAI 返回值统一交给 handleSaiXxxStatus()",
      "删除前检查引用计数 / 被引用关系",
      "m_orchList 顺序会影响 warm boot",
    ];
    pits.forEach((p, i) => {
      const y = 1.85 + i * 0.54;
      s.addShape(pres.shapes.RECTANGLE, { x: 6.4, y, w: 3.05, h: 0.5, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 } });
      s.addShape(pres.shapes.RECTANGLE, { x: 6.4, y, w: 0.06, h: 0.5, fill: { color: C.teal }, line: { type: "none" } });
      s.addText(p, { x: 6.55, y, w: 2.85, h: 0.5, fontFace: B, fontSize: 9.5, color: C.ink, valign: "middle", margin: 0 });
    });
  }

  // 27 DEBUG
  {
    const s = contentSlide("PART E  ·  20  ·  DEBUG TOOLKIT", "调试工具箱：三本账 + 现场勘查");
    const recs = [
      ["LuFileText", "swss.rec", [br("orchagent 收到的每条任务"), br("TABLE:key|SET|f:v|…", { fontFace: M, fontSize: 8.5, color: C.tealD }), t("回答：orchagent 收到了什么？", { italic: true })]],
      ["LuCpu", "sairedis.rec", [br("orchagent 发出的每个 SAI 调用"), br("c=create  s=set  r=remove  g=get", { fontFace: M, fontSize: 8.5, color: C.tealD }), t("回答：它对芯片做了什么？", { italic: true })]],
      ["LuHistory", "retry.rec", [br("RetryCache 的进出记录"), br("++++ 停放  /  ---- 取回", { fontFace: M, fontSize: 8.5, color: C.tealD }), t("回答：任务卡在哪个依赖上？", { italic: true })]],
    ];
    for (let i = 0; i < 3; i++) {
      const [ic, ttl, body] = recs[i];
      await card(s, { x: 0.55 + i * 3.025, y: 1.45, w: 2.85, h: 1.6, ic, title: ttl, titleFont: M, titleSize: 12, body, bodySize: 9.5 });
    }
    code(s, { x: 0.55, y: 3.25, w: 5.875, h: 1.8, size: 8.5, src: `
# rec 文件位于 /var/log/swss/（swss 容器内）
$ tail -f /var/log/swss/swss.rec | grep ROUTE_TABLE
$ grep ROUTE_ENTRY /var/log/swss/sairedis.rec | tail

$ swssloglevel -l DEBUG -c orchagent      # 调高日志级别

$ sonic-db-cli APPL_DB HGETALL "ROUTE_TABLE:10.0.0.0/24"
$ sonic-db-cli ASIC_DB KEYS "*SAI_OBJECT_TYPE_ROUTE_ENTRY*"` });
    punch(s, { x: 6.6, y: 3.25, w: 2.85, h: 1.8, label: "积压任务在哪", size: 9.5, italic: false, text: "dumpPendingTasks()：列出 m_toSync 和 RetryCache 里所有未完成的任务\n\n-r 位掩码（默认 11）\nbit0 sairedis · bit1 swss\nbit2 resppub · bit3 retry" });
  }

  // 28 TAKEAWAYS
  {
    pageNo++;
    const s = pres.addSlide();
    s.background = { color: C.bgDark };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.teal }, line: { type: "none" } });
    s.addText("KEY TAKEAWAYS", { x: 0.65, y: 0.45, w: 6, h: 0.25, fontFace: B, fontSize: 10, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("带走这五句话", { x: 0.65, y: 0.75, w: 8, h: 0.6, fontFace: H, fontSize: 28, bold: true, color: C.white, margin: 0 });
    const tk = [
      ["orchagent = 翻译层", "把 Redis 里的应用意图，翻译成 SAI 对象写进 ASIC_DB。"],
      ["三层分工", "Orch 管领域，Executor 管事件源，Selectable 管 fd。"],
      ["一条主链", "select → execute → addToSync → drain → doTask，单线程跑完。"],
      ["m_toSync 是目标状态", "合并后的最终意图；doTask 必须幂等、可重入。"],
      ["依赖与性能", "依赖未就绪靠 need_retry / RetryCache；性能靠 RingBuffer 与 bulk。"],
    ];
    tk.forEach(([h1, d], i) => {
      const y = 1.6 + i * 0.7;
      s.addText(String(i + 1).padStart(2, "0"), { x: 0.65, y, w: 0.75, h: 0.58, fontFace: H, fontSize: 26, bold: true, color: C.teal, valign: "middle", margin: 0 });
      s.addText([t(h1 + "   ", { bold: true, color: C.white, fontSize: 14, fontFace: H }), t(d, { color: "CBD5E1", fontSize: 11.5 })], { x: 1.45, y, w: 7.9, h: 0.58, fontFace: B, valign: "middle", margin: 0 });
      if (i < 4) line(s, 1.45, y + 0.64, 9.35, y + 0.64, "1E293B", 0.75);
    });
    footer(s, true);
  }

  // 29 Q&A
  {
    pageNo++;
    const s = pres.addSlide();
    s.background = { path: IMG("cover.jpg") };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.teal }, line: { type: "none" } });
    s.addText("THANK YOU", { x: 0.65, y: 1.05, w: 6, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("Q & A", { x: 0.65, y: 1.4, w: 6, h: 0.95, fontFace: H, fontSize: 52, bold: true, color: C.white, margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 2.65, w: 5.0, h: 1.65, fill: { color: C.navy, transparency: 15 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 2.65, w: 0.07, h: 1.65, fill: { color: C.teal }, line: { type: "none" } });
    s.addText("下一讲", { x: 0.92, y: 2.78, w: 4.8, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealL, charSpacing: 3, margin: 0 });
    s.addText([
      br("03 L3 转发链", { bold: true, fontSize: 16, fontFace: H, color: C.white, paraSpaceAfter: 8 }),
      t("用今天的 Orch 框架去读真实代码：IntfsOrch、NeighOrch、RouteOrch 和 NhgOrch 如何一环扣一环，把一条路由装进芯片。", { fontSize: 10, color: "CBD5E1" }),
    ], { x: 0.92, y: 3.05, w: 4.6, h: 1.15, fontFace: B, valign: "top", margin: 0 });
  }

  await pres.writeFile({ fileName: OUT });
  if (process.env.SKIP_POST) return console.log("raw", OUT);

  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  const files = Object.keys(zip.files).filter((f) => /ppt\/slides\/slide\d+\.xml$/.test(f));
  for (const f of files) {
    let xml = await zip.file(f).async("string");
    xml = xml.replace(/<a:ea typeface="[^"]*"/g, '<a:ea typeface="Microsoft YaHei"');
    xml = xml.replace(/(<a:latin typeface="[^"]*"[^/]*\/>)(?!<a:ea)/g, '$1<a:ea typeface="Microsoft YaHei"/>');
    zip.file(f, xml);
  }
  fs.writeFileSync(OUT, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT, "slides:", pageNo);
}

build().catch((e) => { console.error(e); process.exit(1); });
