const path = require("path");
const { createKit, C, B, t } = require("../lib");

const OUT = path.join(__dirname, process.env.OUT || "State-Loop-Options.pptx");
const RED = "DC2626", GREY = "94A3B8";

async function build() {
  const k = createKit({ title: "状态驱动闭环：方案对比", foot: "新架构风险评审  —  状态驱动闭环方案对比" });
  const P = k.pres;

  const node = (s, x, y, w, h, text, { dark = false, hl = false, size = 9.5 } = {}) =>
    k.box(s, { x, y, w, h, text, size, bold: true, sh: true,
      fill: hl ? C.teal : dark ? C.navy : C.white, color: hl || dark ? C.white : C.ink, line: hl || dark ? null : "CBD5E1" });

  // Coverage marks: 1 = found in real time with cause, 0.5 = delayed or only the effect, 0 = not covered.
  const ball = (s, x, y, v, d = 0.2) => s.addShape(P.shapes.OVAL, { x, y, w: d, h: d,
    fill: { color: v === 1 ? C.teal : v === 0.5 ? C.tealBg : C.white },
    line: { color: v === 0 ? GREY : C.teal, width: 1 } });
  const balls = (s, x, y, vs, gap = 0.3) => vs.forEach((v, i) => ball(s, x + i * gap, y, v));
  const score = (vs) => vs.reduce((a, b) => a + b, 0);

  const FAIL = ["① SAI 返回失败", "② 丢消息 / 缓冲溢出", "③ 读到半更新", "④ 重启后状态过期", "⑤ 返回成功但表项错", "⑥ 表项对但转发错"];

  // 1 WHY WRITE-BACK IS NOT ENOUGH
  {
    const s = k.content("STATE LOOP  ·  01  ·  GAP", "现方案只补了闭环的一段");
    k.label(s, "一条状态的完整闭环", 0.55, 1.42);
    const xs = [0.6, 1.95, 3.3, 4.65], names = ["上层 app\nBGP / 编排器", "SYSDB", "driver\nSAI", "芯片"];
    names.forEach((n, i) => node(s, xs[i], 1.75, 0.9, 0.62, n, { dark: i === 3, size: 9 }));
    const seg = (i, label, color, y, back = false, dash) => {
      const x1 = xs[i] + 0.92, x2 = xs[i + 1] - 0.02;
      if (back) k.arrow(s, x2, y, x1, y, color, 2, dash); else k.arrow(s, x1, y, x2, y, color, 2, dash);
      s.addText(label, { x: x1 - 0.05, y: back ? y + 0.03 : y - 0.25, w: x2 - x1 + 0.1, h: 0.22, fontFace: B, fontSize: 9, bold: true, color, align: "center", margin: 0 });
    };
    seg(0, "①", C.ink, 1.9); seg(1, "①", C.ink, 1.9); seg(2, "②", C.ink, 1.9);
    seg(2, "③", C.teal, 2.2, true); seg(1, "③", C.teal, 2.2, true); seg(0, "④", RED, 2.2, true, "dash");

    const legend = [
      ["①  下发", "意图经通信底座到 driver。丢消息、半更新、重启过期都发生在这段（FMEA 8、5、4）", C.ink],
      ["②  执行", "SAI 写芯片。可能返回失败（FMEA 1），也可能返回成功但表项错", C.ink],
      ["③  回报", "结果写回 SYSDB。现方案补的就是这一段", C.tealD],
      ["④  反应", "谁读结果、读了做什么？现方案没有定义", RED],
    ];
    legend.forEach(([h1, d, color], i) => {
      const y = 2.68 + i * 0.44;
      s.addText(h1, { x: 0.6, y, w: 0.8, h: 0.38, fontFace: B, fontSize: 10, bold: true, color, valign: "middle", margin: 0 });
      s.addText(d, { x: 1.4, y, w: 4.15, h: 0.38, fontFace: B, fontSize: 9, color: C.body, valign: "middle", margin: 0 });
    });

    k.rows(s, [
      ["回写了，但没人消费", "谁读、读了做什么没定，等于只记录不处理"],
      ["SYSDB 写入翻倍", "每条变更多写一次，收敛峰值 ×2，加重 SYSDB 这个单点"],
      ["① 段的问题绕过回写", "丢消息、半更新、重启过期不产生失败结果，只能等周期对账"],
      ["发现不等于阻止", "对账周期内流量已进黑洞；只有路由有 fib-pending 兜底"],
    ], { x: 5.75, y: 1.42, w: 3.7, rowH: 0.66, gap: 0.08, titleSize: 10, bodySize: 8.5 });

    k.punch(s, { x: 0.55, y: 4.52, w: 8.9, h: 0.5, label: "一句话", size: 12, labelW: 0.8,
      text: "闭环要做到：失败能实时发现，并且在流量进黑洞之前有人处理。" });
  }

  // 2 FIVE OPTIONS
  {
    const s = k.content("STATE LOOP  ·  02  ·  OPTIONS", "5 种闭环方式");
    const opts = [
      ["A", "逐条回写 + 周期对账", "driver 把每个对象的结果写进 SYSDB；后台定期读回芯片比对", "SONiC APPL_STATE_DB 路由响应", "写入翻倍；丢消息要等对账", true],
      ["B", "同步调用", "上层直接调 driver，当场拿到每条结果", "FBOSS thrift、P4Runtime Write", "上层和 driver 强耦合，driver 卡住上层一起卡", false],
      ["C", "版本号 + 生效水位", "每次写意图带递增版本；driver 只公布“已生效到第 N 版”和失败清单", "Kubernetes generation / observedGeneration", "所有表加版本字段；读者要会等水位", false],
      ["D", "芯片读回审计", "分片读回芯片表项，与意图比对，差异告警或修复", "P4Runtime Read 对账", "占 SDK 和 CPU；每种芯片单独做；只能事后发现", false],
      ["E", "数据面探测", "网卡或交换机之间持续发探测包，直接测转发结果", "Microsoft Pingmesh、Meta NetNORAD", "只知道坏了，不知道哪条表项；要网卡侧配合", false],
    ];
    opts.forEach(([L, ttl, how, ref, cost, cur], i) => {
      const x = 0.55 + i * 1.8, y = 1.42, w = 1.7, h = 2.95;
      k.rect(s, { x, y, w, h, fill: C.white });
      s.addShape(P.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: cur ? GREY : C.teal }, line: { type: "none" } });
      s.addText(L, { x: x + 0.14, y: y + 0.12, w: 0.4, h: 0.42, fontFace: "Georgia", fontSize: 22, bold: true, color: cur ? GREY : C.teal, margin: 0 });
      if (cur) k.box(s, { x: x + w - 0.72, y: y + 0.2, w: 0.6, h: 0.24, text: "现方案", fill: "E2E8F0", color: C.muted, line: null, size: 8, bold: true });
      s.addText(ttl, { x: x + 0.14, y: y + 0.56, w: w - 0.28, h: 0.3, fontFace: B, fontSize: 10.5, bold: true, color: C.ink, margin: 0 });
      s.addText([
        t("机制", { bold: true, color: C.tealD, fontSize: 8.5, breakLine: true }), t(how, { color: C.body, breakLine: true }),
        t("参考", { bold: true, color: C.tealD, fontSize: 8.5, breakLine: true }), t(ref, { color: C.body, breakLine: true }),
        t("代价", { bold: true, color: RED, fontSize: 8.5, breakLine: true }), t(cost, { color: C.body }),
      ], { x: x + 0.14, y: y + 0.92, w: w - 0.28, h: h - 1.0, fontFace: B, fontSize: 8.5, valign: "top", margin: 0, paraSpaceAfter: 2 });
    });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.52, label: "关系", size: 9.5,
      text: "B 推翻状态驱动；C 是在状态驱动上的改造，SYSDB 仍是唯一入口；D 和 E 是兜底，单独用都不能在黑洞前阻止。" });
  }

  // 3 QUANTIFIED COMPARISON
  {
    const s = k.content("STATE LOOP  ·  03  ·  COMPARISON", "量化对比：C 覆盖最多，SYSDB 负担最小");
    const cols = [["方案", 0.55, 1.5], ["失效覆盖 ①–⑥", 2.05, 2.3], ["发现时延", 4.35, 1.35], ["SYSDB 额外写入（峰值）", 5.7, 1.6], ["黑洞前阻止", 7.3, 0.85], ["耦合", 8.15, 0.55], ["工作量", 8.7, 0.75]];
    s.addShape(P.shapes.RECTANGLE, { x: 0.55, y: 1.42, w: 8.9, h: 0.36, fill: { color: C.navy }, line: { type: "none" } });
    cols.forEach(([h1, x, w]) => s.addText(h1, { x: x + 0.06, y: 1.42, w: w - 0.08, h: 0.36, fontFace: B, fontSize: 9, bold: true, color: C.white, valign: "middle", margin: 0 }));
    const rows = [
      ["A  逐条回写 + 对账", [1, 0.5, 0, 0.5, 0.5, 0], "失败：毫秒\n丢消息：≤ 5 分钟", 1.0, "+2 万/秒（×2）", "仅路由", "低", "小", true],
      ["B  同步调用", [1, 1, 0, 0, 0, 0], "失败：毫秒\n静默错：不发现", 0, "0", "是", "高", "大"],
      ["C  版本号 + 水位", [1, 1, 1, 1, 0, 0], "失败和丢消息：\n毫秒", 0.02, "+约 200/秒（+1%）", "是", "低", "中"],
      ["D  芯片读回审计", [0.5, 0.5, 0, 0.5, 0.5, 0], "一个读回周期\n（分钟级）", 0, "只写差异，≈ 0", "否", "低", "大"],
      ["E  数据面探测", [0.5, 0.5, 0.5, 0.5, 0.5, 1], "探测间隔\n（秒级）", 0, "0", "否", "低", "大"],
    ];
    rows.forEach(([nm, cov, lat, bar, barTxt, stop, cpl, work, cur], i) => {
      const y = 1.78 + i * 0.46, best = i === 2;
      s.addShape(P.shapes.RECTANGLE, { x: 0.55, y, w: 8.9, h: 0.46, fill: { color: best ? "E6FAF6" : i % 2 ? "F8FAFC" : C.white }, line: { color: "E2E8F0", width: 0.5 } });
      s.addText(nm, { x: 0.61, y, w: 1.45, h: 0.46, fontFace: B, fontSize: 9.5, bold: true, color: best ? C.tealD : cur ? C.muted : C.ink, valign: "middle", margin: 0 });
      balls(s, 2.12, y + 0.13, cov);
      s.addText(`${score(cov)} / 6`, { x: 3.95, y, w: 0.4, h: 0.46, fontFace: B, fontSize: 9, bold: true, color: C.ink, valign: "middle", margin: 0 });
      s.addText(lat, { x: 4.41, y, w: 1.3, h: 0.46, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
      if (bar > 0) s.addShape(P.shapes.RECTANGLE, { x: 5.76, y: y + 0.07, w: Math.max(0.03, bar * 1.45), h: 0.12, fill: { color: bar > 0.5 ? RED : C.teal }, line: { type: "none" } });
      s.addText(barTxt, { x: 5.76, y: bar > 0 ? y + 0.2 : y + 0.11, w: 1.5, h: 0.24, fontFace: B, fontSize: 8.5, bold: bar > 0.5, color: bar > 0.5 ? RED : C.body, margin: 0 });
      const good = (v, ok) => ({ fontFace: B, fontSize: 9, bold: true, color: ok ? C.tealD : v === "否" || v === "高" || v === "大" ? RED : C.ink, valign: "middle", margin: 0 });
      s.addText(stop, { x: 7.36, y, w: 0.8, h: 0.46, ...good(stop, stop === "是") });
      s.addText(cpl, { x: 8.21, y, w: 0.5, h: 0.46, ...good(cpl, cpl === "低") });
      s.addText(work, { x: 8.76, y, w: 0.7, h: 0.46, ...good(work, work === "小") });
    });
    // legend
    ball(s, 0.6, 4.2, 1, 0.16); s.addText("实时发现，知道原因", { x: 0.85, y: 4.13, w: 1.3, h: 0.3, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
    ball(s, 2.15, 4.2, 0.5, 0.16); s.addText("有延迟，或只看到后果", { x: 2.4, y: 4.13, w: 1.5, h: 0.3, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
    ball(s, 3.9, 4.2, 0, 0.16); s.addText("不覆盖", { x: 4.15, y: 4.13, w: 0.6, h: 0.3, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
    s.addText(FAIL.slice(0, 3).join("  ") + "\n" + FAIL.slice(3).join("  "), { x: 4.85, y: 4.1, w: 4.6, h: 0.38, fontFace: B, fontSize: 8, color: C.ink, valign: "middle", margin: 0 });
    // assumptions
    k.rect(s, { x: 0.55, y: 4.56, w: 8.9, h: 0.5, fill: C.white });
    s.addShape(P.shapes.RECTANGLE, { x: 0.55, y: 4.56, w: 0.07, h: 0.5, fill: { color: C.teal }, line: { type: "none" } });
    s.addText("估算前提", { x: 0.75, y: 4.56, w: 0.8, h: 0.5, fontFace: B, fontSize: 8.5, bold: true, color: C.tealD, charSpacing: 2, valign: "middle", margin: 0 });
    const facts = [["6.4 万", "条路由 / 台"], ["2 万条/秒", "峰值"], ["100 条", "每批"], ["5 分钟", "对账周期"], ["1 秒", "探测间隔"]];
    facts.forEach(([v, d], i) => {
      const x = 1.6 + i * 1.32;
      s.addText([t(v + " ", { bold: true, fontSize: 12, fontFace: "Georgia", color: C.tealD }), t(d, { fontSize: 8.5, color: C.body })],
        { x, y: 4.56, w: 1.3, h: 0.5, fontFace: B, valign: "middle", margin: 0 });
    });
    s.addText("数量级估算\n不是实测", { x: 8.2, y: 4.56, w: 1.15, h: 0.5, fontFace: B, fontSize: 8, italic: true, color: C.muted, align: "right", valign: "middle", margin: 0 });
  }

  // 4 PACKAGES TO CHOOSE
  {
    const s = k.content("STATE LOOP  ·  04  ·  DECISION", "给 leader 选：3 个组合");
    const pk = [
      { name: "组合 1  维持现方案", sub: "A + 路由 fib-pending", cov: [1, 0.5, 0, 0.5, 0.5, 0], dark: false, items: [
        ["SYSDB 写入", "×2"], ["黑洞前阻止", "只有路由"], ["工作量", "小：switch-driver 已有原型"], ["留下的缺口", "丢消息、半更新、重启过期靠 5 分钟对账"]] },
      { name: "组合 2  推荐", sub: "C 做主路径 + 低频 D 兜底", cov: [1, 1, 1, 1, 0.5, 0], dark: true, items: [
        ["SYSDB 写入", "+1%"], ["黑洞前阻止", "所有表：上层等水位再对外生效"], ["工作量", "中：各表加版本字段，driver 公布水位"], ["留下的缺口", "硬件转发错（⑥）"]] },
      { name: "组合 3  全覆盖", sub: "C + D + E", cov: [1, 1, 1, 1, 0.5, 1], dark: false, items: [
        ["SYSDB 写入", "+1%"], ["黑洞前阻止", "同组合 2，另加秒级探测告警"], ["工作量", "大：需要网卡侧探测系统"], ["留下的缺口", "基本覆盖；依赖网卡团队排期"]] },
    ];
    pk.forEach((p, i) => {
      const x = 0.55 + i * 3.0, y = 1.42, w = 2.9, h = 2.95, d = p.dark;
      k.rect(s, { x, y, w, h, fill: d ? C.navy : C.white, line: d ? null : "E2E8F0" });
      s.addShape(P.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: d ? C.teal : GREY }, line: { type: "none" } });
      s.addText(p.name, { x: x + 0.18, y: y + 0.14, w: w - 0.36, h: 0.3, fontFace: B, fontSize: 12, bold: true, color: d ? C.tealL : C.ink, margin: 0 });
      s.addText(p.sub, { x: x + 0.18, y: y + 0.44, w: w - 0.36, h: 0.24, fontFace: B, fontSize: 9, color: d ? "CBD5E1" : C.muted, margin: 0 });
      s.addText([t(`${score(p.cov)}`, { fontSize: 26, bold: true, fontFace: "Georgia", color: d ? C.tealL : C.tealD }), t(" / 6", { fontSize: 10, color: d ? "CBD5E1" : C.muted })],
        { x: x + 0.18, y: y + 0.72, w: 1.05, h: 0.5, fontFace: B, valign: "middle", margin: 0 });
      balls(s, x + 1.28, y + 0.87, p.cov, 0.24);
      p.items.forEach(([lab, v], j) => {
        const yy = y + 1.32 + j * 0.39;
        k.line(s, x + 0.18, yy - 0.03, x + w - 0.18, yy - 0.03, d ? "334155" : "E2E8F0", 0.75);
        s.addText(lab, { x: x + 0.18, y: yy, w: 0.8, h: 0.34, fontFace: B, fontSize: 8.5, bold: true, color: d ? C.tealL : C.tealD, valign: "middle", margin: 0 });
        s.addText(v, { x: x + 0.98, y: yy, w: w - 1.14, h: 0.34, fontFace: B, fontSize: 8.5, color: d ? "E2E8F0" : C.body, valign: "middle", margin: 0 });
      });
    });
    k.punch(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.52, label: "建议", size: 11, labelW: 0.7,
      text: "选组合 2：版本水位替代逐条回写，SYSDB 写入从 ×2 降到 +1%，丢消息和重启过期从分钟级变成毫秒级发现。" });
  }

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
