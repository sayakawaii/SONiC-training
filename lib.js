const pptxgen = require("pptxgenjs");
const JSZip = require("jszip");
const fs = require("fs");
const path = require("path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");

const C = {
  bgDark: "0A1020", navy: "13213A", navy2: "1E3054", light: "F3F6FA",
  teal: "14B8A6", tealD: "0F766E", tealL: "5EEAD4", tealBg: "CCFBF1",
  ink: "0F172A", body: "334155", muted: "64748B", line: "CBD5E1",
  white: "FFFFFF", ice: "CADCFC", code: "0B1220", codeTxt: "E2E8F0", codeCmt: "A3B8CC",
};
const H = "Georgia", B = "Calibri", M = "Consolas";
const IMG = (n) => path.join(__dirname, "img", n);

const br = (text, opts = {}) => ({ text, options: { ...opts, breakLine: true } });
const t = (text, opts = {}) => ({ text, options: opts });
const mono = (text, opts = {}) => ({ text, options: { fontFace: M, ...opts } });

function createKit({ title, foot }) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "mingheh";
  pres.title = title;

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

  const k = { pres, page: 0 };

  k.footer = (s, dark = false) => {
    s.addText(foot, { x: 0.55, y: 5.25, w: 5, h: 0.25, fontFace: B, fontSize: 8, color: dark ? "94A3B8" : C.muted, margin: 0 });
    s.addText(String(k.page).padStart(2, "0"), { x: 8.95, y: 5.25, w: 0.5, h: 0.25, fontFace: B, fontSize: 8, bold: true, color: dark ? C.tealL : C.tealD, align: "right", margin: 0 });
  };

  k.content = (eyebrowText, ttl) => {
    k.page++;
    const s = pres.addSlide();
    s.background = { color: C.light };
    s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y: 0.47, w: 0.12, h: 0.12, fill: { color: C.teal }, line: { type: "none" } });
    s.addText(eyebrowText, { x: 0.76, y: 0.41, w: 8.5, h: 0.24, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 3, margin: 0 });
    s.addText(ttl, { x: 0.55, y: 0.7, w: 8.9, h: 0.6, fontFace: H, fontSize: 25, bold: true, color: C.ink, margin: 0, valign: "top" });
    k.footer(s);
    return s;
  };

  k.divider = (img, label, ttl, sub) => {
    k.page++;
    const s = pres.addSlide();
    s.background = { path: IMG(img) };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 3.0, w: 10, h: 1.85, fill: { color: C.bgDark, transparency: 30 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.teal }, line: { type: "none" } });
    s.addText(label, { x: 0.65, y: 3.18, w: 8, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText(ttl, { x: 0.65, y: 3.5, w: 8.8, h: 0.75, fontFace: H, fontSize: 38, bold: true, color: C.white, margin: 0 });
    s.addText(sub, { x: 0.65, y: 4.28, w: 8.8, h: 0.35, fontFace: B, fontSize: 13, italic: true, color: "CBD5E1", margin: 0 });
    return s;
  };

  k.dark = (bgImg) => {
    k.page++;
    const s = pres.addSlide();
    s.background = bgImg ? { path: IMG(bgImg) } : { color: C.bgDark };
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.teal }, line: { type: "none" } });
    return s;
  };

  k.card = async (s, { x, y, w, h, ic, title: ttl, body, bodySize = 10.5, titleSize = 14, titleFont = H, dark = false }) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: dark ? C.navy : C.white }, line: { color: dark ? C.navy : "E2E8F0", width: 0.75 }, shadow: shadow() });
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
    let tx = x + 0.2;
    if (ic) {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.2, y: y + 0.22, w: 0.44, h: 0.44, fill: { color: C.teal }, line: { type: "none" }, rectRadius: 0.08 });
      s.addImage({ data: await icon(ic), x: x + 0.29, y: y + 0.31, w: 0.26, h: 0.26 });
      tx = x + 0.78;
    }
    s.addText(ttl, { x: tx, y: y + 0.2, w: x + w - tx - 0.15, h: 0.48, fontFace: titleFont, fontSize: titleSize, bold: true, color: dark ? C.tealL : C.ink, valign: "middle", margin: 0 });
    if (body) {
      if (h - 0.88 < 0.2) throw new Error("card too short for body: " + ttl);
      s.addText(body, { x: x + 0.2, y: y + 0.78, w: w - 0.4, h: h - 0.88, fontFace: B, fontSize: bodySize, color: dark ? "E2E8F0" : C.body, valign: "top", margin: 0, paraSpaceAfter: 3 });
    }
  };

  k.iconPanel = async (s, { x, y, w, h, ic, title: ttl, body, dark = false, bodySize = 9.5 }) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: dark ? C.navy : C.white }, line: { color: dark ? C.navy : "E2E8F0", width: 0.75 }, shadow: shadow() });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.2, y: y + h / 2 - 0.22, w: 0.44, h: 0.44, fill: { color: C.teal }, line: { type: "none" }, rectRadius: 0.08 });
    s.addImage({ data: await icon(ic), x: x + 0.29, y: y + h / 2 - 0.13, w: 0.26, h: 0.26 });
    s.addText([br(ttl, { bold: true, fontSize: 12, color: dark ? C.tealL : C.ink, fontFace: H }), t(body, { fontSize: bodySize, color: dark ? "E2E8F0" : C.body })],
      { x: x + 0.78, y: y + 0.05, w: w - 0.93, h: h - 0.1, fontFace: B, valign: "middle", margin: 0 });
  };

  k.punch = (s, { x, y, w, h, label = "PUNCHLINE", text, size = 14, labelW = 0.9, italic = true }) => {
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
  };

  k.strip = (s, { x, y, w, h, label, text, size = 11, stack = false }) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.white }, line: { color: "E2E8F0", width: 0.75 }, shadow: shadow() });
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.07, h, fill: { color: C.teal }, line: { type: "none" } });
    const runs = [];
    if (label) runs.push({ text: label + (stack ? "" : "   "), options: { bold: true, color: C.tealD, fontSize: 8.5, charSpacing: 2, breakLine: stack } });
    if (Array.isArray(text)) runs.push(...text); else runs.push({ text, options: {} });
    s.addText(runs, { x: x + 0.25, y, w: w - 0.4, h, fontFace: B, fontSize: size, color: C.ink, valign: "middle", margin: 0 });
  };

  function codeRuns(src) {
    const runs = [];
    const lines = src.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
    lines.forEach((line, i) => {
      let main = line, cmt = "";
      const ci = line.indexOf("//");
      const hi = line.trimStart().startsWith("#") ? line.indexOf("#") : -1;
      if (ci >= 0) { main = line.slice(0, ci); cmt = line.slice(ci); }
      else if (hi >= 0) { main = line.slice(0, hi); cmt = line.slice(hi); }
      const start = runs.length;
      main.split(/(\[\[.*?\]\])/).forEach((p) => {
        if (!p) return;
        if (p.startsWith("[[")) runs.push({ text: p.slice(2, -2), options: { color: C.tealL, bold: true } });
        else runs.push({ text: p, options: { color: C.codeTxt } });
      });
      if (cmt) runs.push({ text: cmt, options: { color: C.codeCmt, italic: true } });
      if (runs.length === start) runs.push({ text: " ", options: {} });
      if (i < lines.length - 1) runs[runs.length - 1].options.breakLine = true;
    });
    return runs;
  }

  k.code = (s, { x, y, w, h, src, size = 8.5, file }) => {
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.code }, line: { type: "none" }, shadow: shadow() });
    let ty = y + 0.12;
    if (file) {
      ["F87171", "FBBF24", "34D399"].forEach((c, i) => s.addShape(pres.shapes.OVAL, { x: x + 0.15 + i * 0.16, y: y + 0.12, w: 0.09, h: 0.09, fill: { color: c }, line: { type: "none" } }));
      s.addText(file, { x: x + 0.7, y: y + 0.06, w: w - 0.85, h: 0.2, fontFace: M, fontSize: 7.5, color: C.codeCmt, margin: 0 });
      ty = y + 0.34;
    }
    s.addText(codeRuns(src), { x: x + 0.15, y: ty, w: w - 0.3, h: y + h - ty - 0.08, fontFace: M, fontSize: size, valign: "top", margin: 0, lineSpacingMultiple: 1.05 });
  };

  k.box = (s, { x, y, w, h, text, fill = C.white, color = C.ink, font = B, size = 10, bold = false, line = "E2E8F0", align = "center", radius = 0.06, sh = false }) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: line ? { color: line, width: 0.75 } : { type: "none" }, rectRadius: radius, shadow: sh ? shadow() : undefined });
    if (text !== undefined) s.addText(text, { x: x + 0.06, y, w: w - 0.12, h, fontFace: font, fontSize: size, bold, color, align, valign: "middle", margin: 0 });
  };

  k.rect = (s, { x, y, w, h, fill = C.white, line = "E2E8F0", sh = true }) =>
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: line ? { color: line, width: 0.75 } : { type: "none" }, shadow: sh ? shadow() : undefined });

  const seg = (s, x1, y1, x2, y2, lineOpts) => s.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipH: x2 < x1, flipV: y2 < y1, line: lineOpts,
  });
  k.arrow = (s, x1, y1, x2, y2, color = C.teal, width = 1.5, dash) => seg(s, x1, y1, x2, y2, { color, width, endArrowType: "triangle", dashType: dash });
  k.line = (s, x1, y1, x2, y2, color = C.teal, width = 1.5, dash) => seg(s, x1, y1, x2, y2, { color, width, dashType: dash });

  k.num = (s, x, y, n, d = 0.36, fill = C.teal) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: C.light, width: 2 } });
    s.addText(String(n), { x, y, w: d, h: d, fontFace: H, fontSize: d * 34, bold: true, color: C.white, align: "center", valign: "middle", margin: 0 });
  };

  k.label = (s, text, x, y, w = 5) => s.addText(text, { x, y, w, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, charSpacing: 1, margin: 0 });

  k.table = (s, rows, opts) => {
    const hdr = rows[0].map((c) => ({ text: c, options: { bold: true, color: C.white, fill: { color: C.navy }, fontFace: B } }));
    const body = rows.slice(1).map((r, ri) => r.map((c, ci) => {
      if (typeof c === "object") return c;
      const isMono = (opts.monoCols || []).includes(ci);
      return { text: c, options: { fontFace: isMono ? M : B, fill: { color: ri % 2 ? "F8FAFC" : C.white }, color: ci === 0 && opts.firstColAccent ? C.tealD : C.ink, bold: ci === 0 && opts.firstColAccent } };
    }));
    s.addTable([hdr, ...body], { fontSize: 9.5, border: { type: "solid", pt: 0.5, color: "E2E8F0" }, valign: "middle", ...opts, monoCols: undefined, firstColAccent: undefined });
  };

  k.cover = ({ img, eyebrow, title: ttl, sub, quote, tags, note }) => {
    const s = k.dark(img);
    s.addText(eyebrow, { x: 0.65, y: 1.0, w: 6, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText(ttl, { x: 0.65, y: 1.4, w: 6.5, h: 0.85, fontFace: H, fontSize: 40, bold: true, color: C.white, margin: 0 });
    s.addText(sub, { x: 0.65, y: 2.25, w: 6.5, h: 0.5, fontFace: H, fontSize: 18, bold: true, color: C.ice, margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 3.05, w: 4.8, h: 0.95, fill: { color: C.navy, transparency: 15 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 3.05, w: 0.07, h: 0.95, fill: { color: C.teal }, line: { type: "none" } });
    s.addText(quote, { x: 0.92, y: 3.05, w: 4.4, h: 0.95, fontFace: H, fontSize: 14, italic: true, color: C.white, valign: "middle", margin: 0 });
    s.addText(tags, { x: 0.65, y: 4.85, w: 8, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: "CBD5E1", margin: 0 });
    if (note) s.addText(note, { x: 0.65, y: 5.12, w: 8, h: 0.22, fontFace: B, fontSize: 8, color: "B4C0CE", margin: 0 });
    return s;
  };

  k.agenda = async (parts, note, darkIdx = 2) => {
    const s = k.content("AGENDA", "今天的路线图");
    const n = parts.length, g = 0.15, w = (8.9 - g * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const [L, ttl, d, pg, ic] = parts[i];
      const x = 0.55 + i * (w + g), y = 1.55, dark = i === darkIdx;
      k.rect(s, { x, y, w, h: 3.0, fill: dark ? C.navy : C.white });
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
      s.addText(L, { x: x + 0.18, y: y + 0.2, w: 0.8, h: 0.65, fontFace: H, fontSize: 36, bold: true, color: dark ? C.tealL : C.teal, margin: 0 });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + w - 0.6, y: y + 0.32, w: 0.4, h: 0.4, fill: { color: dark ? C.teal : C.tealBg }, line: { type: "none" }, rectRadius: 0.08 });
      s.addImage({ data: await icon(ic, dark ? "#FFFFFF" : "#0F766E"), x: x + w - 0.52, y: y + 0.4, w: 0.24, h: 0.24 });
      s.addText(ttl, { x: x + 0.18, y: y + 1.0, w: w - 0.3, h: 0.55, fontFace: B, fontSize: 13, bold: true, color: dark ? C.white : C.ink, valign: "top", margin: 0 });
      s.addText(d, { x: x + 0.18, y: y + 1.6, w: w - 0.3, h: 1.0, fontFace: B, fontSize: 9.5, color: dark ? "CBD5E1" : C.body, valign: "top", margin: 0 });
      s.addText(pg, { x: x + 0.18, y: y + 2.62, w: w - 0.3, h: 0.25, fontFace: B, fontSize: 8.5, bold: true, color: dark ? C.tealL : C.tealD, margin: 0 });
    }
    s.addText(note, { x: 0.55, y: 4.72, w: 8.9, h: 0.3, fontFace: B, fontSize: 10, italic: true, color: C.muted, margin: 0 });
    return s;
  };

  k.rows = (s, items, { x, y, w, rowH = 0.78, gap = 0.1, hot = [], titleSize = 11, bodySize = 9.5 }) => {
    items.forEach(([h1, d], i) => {
      const yy = y + i * (rowH + gap), isHot = hot.includes(i);
      k.rect(s, { x, y: yy, w, h: rowH, fill: isHot ? C.navy : C.white });
      k.num(s, x + 0.17, yy + rowH / 2 - 0.18, i + 1);
      s.addText([br(h1, { bold: true, fontSize: titleSize, color: isHot ? C.tealL : C.ink }), t(d, { fontSize: bodySize, color: isHot ? "E2E8F0" : C.body })],
        { x: x + 0.7, y: yy, w: w - 0.8, h: rowH, fontFace: B, valign: "middle", margin: 0 });
    });
  };

  k.takeaways = (items, ttl = "带走这五句话") => {
    const s = k.dark();
    s.addText("KEY TAKEAWAYS", { x: 0.65, y: 0.45, w: 6, h: 0.25, fontFace: B, fontSize: 10, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText(ttl, { x: 0.65, y: 0.75, w: 8, h: 0.6, fontFace: H, fontSize: 28, bold: true, color: C.white, margin: 0 });
    items.forEach(([h1, d], i) => {
      const y = 1.6 + i * 0.7;
      s.addText(String(i + 1).padStart(2, "0"), { x: 0.65, y, w: 0.75, h: 0.58, fontFace: H, fontSize: 26, bold: true, color: C.teal, valign: "middle", margin: 0 });
      s.addText([t(h1 + "   ", { bold: true, color: C.white, fontSize: 14, fontFace: H }), t(d, { color: "CBD5E1", fontSize: 11.5 })], { x: 1.45, y, w: 7.9, h: 0.58, fontFace: B, valign: "middle", margin: 0 });
      if (i < items.length - 1) k.line(s, 1.45, y + 0.64, 9.35, y + 0.64, "1E293B", 0.75);
    });
    k.footer(s, true);
    return s;
  };

  k.qa = (img, label, nextTitle, nextDesc) => {
    const s = k.dark(img);
    s.addText("THANK YOU", { x: 0.65, y: 1.05, w: 6, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("Q & A", { x: 0.65, y: 1.4, w: 6, h: 0.95, fontFace: H, fontSize: 52, bold: true, color: C.white, margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 2.65, w: 4.8, h: 1.55, fill: { color: C.navy, transparency: 15 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 2.65, w: 0.07, h: 1.55, fill: { color: C.teal }, line: { type: "none" } });
    s.addText(label, { x: 0.92, y: 2.78, w: 4, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealL, charSpacing: 3, margin: 0 });
    s.addText([br(nextTitle, { bold: true, fontSize: 16, fontFace: H, color: C.white, paraSpaceAfter: 8 }), t(nextDesc, { fontSize: 10, color: "CBD5E1" })],
      { x: 0.92, y: 3.05, w: 4.4, h: 1.1, fontFace: B, valign: "top", margin: 0 });
    return s;
  };

  k.icon = icon;
  k.shadow = shadow;

  k.save = async (out) => {
    await pres.writeFile({ fileName: out });
    const zip = await JSZip.loadAsync(fs.readFileSync(out));
    for (const f of Object.keys(zip.files).filter((f) => /ppt\/slides\/slide\d+\.xml$/.test(f))) {
      let xml = await zip.file(f).async("string");
      if (/c[xy]="-\d+"/.test(xml)) throw new Error("negative size in " + f);
      xml = xml.replace(/<a:ea typeface="[^"]*"/g, '<a:ea typeface="Microsoft YaHei"');
      zip.file(f, xml);
    }
    fs.writeFileSync(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
    console.log("wrote", out, "slides:", k.page);
  };

  return k;
}

module.exports = { createKit, C, H, B, M, IMG, br, t, mono };
