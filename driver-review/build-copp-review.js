const path = require("path");
const { createKit, C, B, M, t } = require("../lib");

const OUT = path.join(__dirname, process.env.OUT || "CoPP-Sampling-Review.pptx");
const RED = "DC2626", GREY = "94A3B8", AMBER = "D97706", AMBER_BG = "FEF3C7";

async function build() {
  const k = createKit({ title: "CoPP 与采样：功能分析进度", foot: "Switch Driver  —  CoPP 与采样分析进度" });
  const P = k.pres;

  const node = (s, x, y, w, h, text, { dark = false, hl = false, amb = false, red = false, size = 9.5, bold = true } = {}) =>
    k.box(s, { x, y, w, h, text, size, bold, sh: true,
      fill: red ? "FEE2E2" : hl ? C.teal : amb ? AMBER : dark ? C.navy : C.white,
      color: red ? RED : hl || amb || dark ? C.white : C.ink, line: red ? RED : hl || amb || dark ? null : "CBD5E1" });

  const region = (s, x, y, w, h, label, fill = "EEF2F7", labelColor = C.tealD) => {
    s.addShape(P.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: GREY, width: 0.75, dashType: "dash" } });
    s.addText(label, { x: x + 0.1, y: y + 0.03, w: w - 0.2, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: labelColor, margin: 0 });
  };

  const STATUS = {
    done: ["已实现", C.tealD, C.tealBg],
    part: ["部分", AMBER, AMBER_BG],
    todo: ["未开始", RED, "FEE2E2"],
    iface: ["接口 + 模拟", AMBER, AMBER_BG],
    stub: ["桩", RED, "FEE2E2"],
    design: ["设计已定", C.tealD, C.tealBg],
  };
  const status = (key) => {
    const [text, color, fill] = STATUS[key];
    return { text, options: { bold: true, color, fill: { color: fill }, align: "center", fontFace: B } };
  };

  // 1 COVER
  k.cover({
    img: "cover_sai.jpg", eyebrow: "PROGRESS REVIEW  ·  SWITCH DRIVER", title: "CoPP 与采样",
    sub: "功能分析进度 · 已验证的部分 · 待决问题",
    quote: [t("CoPP 静态限速已实现，Fabric Lab "), t("对比零差异", { bold: true, color: C.tealL }), t("；采样架构已定，待芯片资料。")],
    tags: "COPP_TABLE  ·  policer  ·  trap group  ·  samplepacket  ·  NetStream V9  ·  exporter",
    note: "代码：github.com/sayakawaii/switch-driver（commit 2a66e9c）",
  });

  // 2 ARCHITECTURE
  {
    const s = k.content("01  ·  ARCHITECTURE", "整体架构：CoPP 和采样在哪里");
    // control plane apps
    region(s, 0.55, 1.4, 6.3, 0.66, "控制面 app（容器）");
    node(s, 0.7, 1.64, 0.95, 0.34, "bgpd", { size: 9 });
    node(s, 1.75, 1.64, 1.15, 0.34, "lldpd / teamd", { size: 9 });
    node(s, 3.0, 1.64, 1.2, 0.34, "coppmgrd", { hl: true, size: 9 });
    node(s, 4.3, 1.64, 2.4, 0.34, "flow control lib（动态流控）", { red: true, size: 8.5 });
    // sysDB
    k.box(s, { x: 0.55, y: 2.14, w: 6.3, h: 0.34, fill: "E2E8F0", line: null, size: 9, bold: true, color: C.ink,
      text: [t("sysDB   ", { bold: true }), t("APPL_DB COPP_TABLE", { color: C.tealD, bold: true }), t("  ·  CONFIG_DB QoS  ·  ", { bold: false }), t("采样配置（待定）", { color: AMBER, bold: true })] });
    k.arrow(s, 3.6, 1.98, 3.6, 2.14, C.teal, 1.75);
    k.arrow(s, 5.5, 1.98, 5.5, 2.14, RED, 1.5, "dash");
    // driver process
    k.rect(s, { x: 0.55, y: 2.56, w: 6.3, h: 1.56, fill: C.navy, line: null });
    s.addText("Switch driver 进程", { x: 0.68, y: 2.59, w: 3, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.tealL, margin: 0 });
    k.arrow(s, 3.6, 2.48, 3.6, 2.62, C.teal, 1.75);
    const feats = [["route", 0], ["copp", 1], ["qos", 0], ["sampling", 2], ["dropmon", 0]];
    s.addText("功能模块", { x: 0.68, y: 2.86, w: 0.75, h: 0.32, fontFace: B, fontSize: 8.5, color: "CBD5E1", valign: "middle", margin: 0 });
    feats.forEach(([nm, kind], i) => node(s, 1.45 + i * 1.07, 2.86, 0.98, 0.32, nm, { hl: kind === 1, amb: kind === 2, size: 9 }));
    node(s, 0.68, 3.28, 6.04, 0.3, "HwSwitch + Capabilities（芯片抽象：CPU 队列数、policer 数、出方向采样…）", { size: 8.5, bold: false });
    s.addText("SAI 实现", { x: 0.68, y: 3.66, w: 0.75, h: 0.32, fontFace: B, fontSize: 8.5, color: "CBD5E1", valign: "middle", margin: 0 });
    node(s, 1.45, 3.66, 1.3, 0.32, "standard", { size: 9 });
    node(s, 2.85, 3.66, 1.0, 0.32, "th5 / th6", { size: 9 });
    node(s, 3.95, 3.66, 1.4, 0.32, "BCM SAI", { size: 9 });
    node(s, 5.45, 3.66, 1.27, 0.32, "Extended SAI", { red: true, size: 8.5 });
    // kernel + chip
    region(s, 0.55, 4.2, 6.3, 0.38, "", "E2E8F0", C.muted);
    s.addText("Linux 内核", { x: 0.65, y: 4.2, w: 1.0, h: 0.38, fontFace: B, fontSize: 8.5, bold: true, color: C.muted, valign: "middle", margin: 0 });
    node(s, 1.7, 4.25, 1.1, 0.28, "KNET", { size: 8.5 });
    node(s, 2.9, 4.25, 1.2, 0.28, "host itf", { size: 8.5 });
    node(s, 4.2, 4.25, 1.2, 0.28, "psample", { amb: true, size: 8.5 });
    region(s, 0.55, 4.66, 6.3, 0.38, "", "E2E8F0", C.muted);
    s.addText("TH5 / TH6", { x: 0.65, y: 4.66, w: 1.0, h: 0.38, fontFace: B, fontSize: 8.5, bold: true, color: C.muted, valign: "middle", margin: 0 });
    node(s, 1.7, 4.71, 2.4, 0.28, "trap → CPU 队列 → policer", { hl: true, size: 8.5 });
    node(s, 4.2, 4.71, 1.6, 0.28, "samplepacket", { amb: true, size: 8.5 });

    // exporter column
    region(s, 7.0, 2.56, 2.45, 1.56, "Exporter 进程（独立）", AMBER_BG, AMBER);
    node(s, 7.12, 2.86, 2.21, 0.32, "流缓存", { size: 9 });
    node(s, 7.12, 3.26, 2.21, 0.32, "NetStream V9 编码", { size: 9 });
    node(s, 7.12, 3.66, 2.21, 0.32, "管理口 → collector", { amb: true, size: 9 });
    k.line(s, 5.4, 4.39, 6.93, 4.39, AMBER, 1.75);
    k.arrow(s, 6.93, 4.39, 6.93, 3.0, AMBER, 1.75);
    k.line(s, 6.93, 3.0, 7.05, 3.0, AMBER, 1.75);

    // legend
    k.box(s, { x: 7.0, y: 1.4, w: 0.22, h: 0.22, fill: C.teal, line: null });
    s.addText("CoPP：配置经 sysDB 进 driver，芯片按队列限速后上送 app", { x: 7.3, y: 1.36, w: 2.15, h: 0.46, fontFace: B, fontSize: 8.5, color: C.ink, valign: "top", margin: 0 });
    k.box(s, { x: 7.0, y: 1.9, w: 0.22, h: 0.22, fill: AMBER, line: null });
    s.addText("采样：driver 只下发配置，报文直送 exporter", { x: 7.3, y: 1.86, w: 2.15, h: 0.46, fontFace: B, fontSize: 8.5, color: C.ink, valign: "top", margin: 0 });
    k.box(s, { x: 7.0, y: 4.25, w: 0.22, h: 0.22, fill: "FEE2E2", line: RED });
    s.addText("红框：依赖 Extended SAI 或待定", { x: 7.3, y: 4.21, w: 2.15, h: 0.3, fontFace: B, fontSize: 8.5, color: C.ink, valign: "middle", margin: 0 });
    s.addText("换芯片只换 SAI 实现和平台参数，功能模块不动", { x: 7.0, y: 4.58, w: 2.45, h: 0.46, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, valign: "top", margin: 0 });
  }

  // 3 COPP
  {
    const s = k.content("02  ·  COPP", "CoPP：静态限速已实现，动态流控待定");
    k.table(s, [
      ["需求", "状态", "说明"],
      ["协议报文上送限速", status("done"), "COPP_TABLE → policer、trap group、trap；按芯片 CPU 队列数和 policer 数校验"],
      ["转发上送报文限速", status("part"), "ip2me、ttl_error 等已有 trap 的组已覆盖；其余上送路径待梳理"],
      ["上送报文调度", status("todo"), "CPU 队列挂调度器，标准 SAI 可做"],
      ["CPU 端口限速", status("todo"), "CPU 端口整体整形；动态调整需 Extended SAI"],
    ], { x: 0.55, y: 1.42, w: 5.6, colW: [1.45, 0.85, 3.3], rowH: [0.32, 0.5, 0.5, 0.4, 0.4], fontSize: 9, firstColAccent: true });

    // object chain
    k.label(s, "下发的对象（创建顺序）", 6.4, 1.42, 3);
    const chain = [["COPP_TABLE", "coppmgrd 写入 APPL_DB", false], ["Policer", "cir / cbs，sr_tcm", true], ["Trap group", "绑定 CPU 队列和 policer", true], ["Trap", "bgp、lacp、arp、ip2me…", true]];
    chain.forEach(([nm, d, hl], i) => {
      const y = 1.72 + i * 0.52;
      node(s, 6.4, y, 1.25, 0.38, nm, { hl, size: 9.5 });
      s.addText(d, { x: 7.75, y, w: 1.7, h: 0.38, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
      if (i < 3) k.arrow(s, 7.02, y + 0.39, 7.02, y + 0.51, C.teal, 1.5);
    });

    // validation stat
    k.rect(s, { x: 0.55, y: 3.68, w: 5.6, h: 0.72, fill: C.navy, line: null });
    s.addText("8 / 8", { x: 0.75, y: 3.68, w: 1.3, h: 0.72, fontFace: "Georgia", fontSize: 28, bold: true, color: C.tealL, valign: "middle", margin: 0 });
    s.addText("Fabric Lab 对比模式：8 台交换机上 trap、trap group、policer 与原生 orchagent 下发结果零差异（含 spine 故障恢复后）", {
      x: 2.05, y: 3.68, w: 4.0, h: 0.72, fontFace: B, fontSize: 9.5, color: "E2E8F0", valign: "middle", margin: 0 });
    k.rect(s, { x: 6.4, y: 3.84, w: 3.05, h: 0.56, fill: "FEE2E2", line: RED, sh: false });
    s.addText("虚拟交换机不能验证实际限速效果，需上真机", { x: 6.52, y: 3.84, w: 2.85, h: 0.56, fontFace: B, fontSize: 9, bold: true, color: RED, valign: "middle", margin: 0 });

    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.54, label: "需要决策", size: 9.5,
      text: "动态流控放在 driver 内部闭环，还是由 flow control lib 改写 COPP_TABLE 的 cir/cbs？后者 driver 已支持，不依赖 Extended SAI。" });
  }

  // 4 SAMPLING
  {
    const s = k.content("03  ·  SAMPLING", "采样：架构已定，芯片侧待资料");
    // data path
    const flow = [["芯片", "入/出方向 1:N", "amb"], ["KNET / psample", "采样报文上送", ""], ["Exporter 进程", "流缓存 + V9 编码", "amb"], ["管理口", "IPv4 / IPv6", ""], ["Collector", "NetStream", "dark"]];
    flow.forEach(([nm, d, kind], i) => {
      const x = 0.55 + i * 1.82;
      node(s, x, 1.45, 1.6, 0.4, nm, { amb: kind === "amb", dark: kind === "dark", size: 9.5 });
      s.addText(d, { x, y: 1.88, w: 1.6, h: 0.24, fontFace: B, fontSize: 8.5, color: C.muted, align: "center", margin: 0 });
      if (i < 4) k.arrow(s, x + 1.62, 1.65, x + 1.8, 1.65, AMBER, 1.75);
    });
    s.addText("driver 只负责下发采样配置（samplepacket + 端口绑定），不碰报文；collector 慢不会拖住芯片下发", {
      x: 0.55, y: 2.14, w: 8.9, h: 0.26, fontFace: B, fontSize: 9, italic: true, color: C.tealD, margin: 0 });

    k.table(s, [
      ["需求", "状态", "说明"],
      ["IPv4/IPv6 入出方向采样", status("iface"), "出方向按 Capabilities 开关；TH5/TH6 是否支持待确认"],
      ["采样比可配", status("iface"), "每个采样比一个 samplepacket 对象，再绑定到端口"],
      ["V9 输出，host 支持 v4/v6", status("stub"), "exporter 的编码接口已定义，未实现"],
      ["从管理口发送", status("design"), "exporter 独立进程，走管理口路由"],
    ], { x: 0.55, y: 2.48, w: 5.2, colW: [1.6, 0.95, 2.65], rowH: [0.32, 0.42, 0.42, 0.42, 0.42], fontSize: 8.5, firstColAccent: true });

    k.label(s, "待确认的 3 个问题", 5.95, 2.46, 3.5);
    const qs = [
      ["报文采样还是芯片流统计", "前者标准 SAI 可做，流缓存在 exporter；后者需 Extended SAI"],
      ["配置从哪来", "沿用 SONiC 的 SFLOW 表，还是自定义采样表"],
      ["和 CoPP 的关系", "采样报文也上 CPU，需要单独的 trap group 和限速"],
    ];
    qs.forEach(([h1, d], i) => {
      const y = 2.74 + i * 0.6;
      k.num(s, 5.95, y + 0.1, i + 1, 0.32, AMBER);
      s.addText([t(h1, { bold: true, color: C.ink, fontSize: 9.5, breakLine: true }), t(d, { color: C.body, fontSize: 8.5 })],
        { x: 6.35, y, w: 3.1, h: 0.54, fontFace: B, valign: "middle", margin: 0 });
    });

    k.strip(s, { x: 0.55, y: 4.66, w: 8.9, h: 0.4, label: "下一步", size: 9.5,
      text: "拿到 Broadcom 采样资料后先定问题 1，它决定 exporter 要不要做流缓存，以及 SAI 实现能否用标准接口。" });
  }

  // 5 OTHER FEATURES
  {
    const s = k.content("04  ·  OTHER FEATURES", "其他功能：QoS 已验证，底座已能替换 orchagent");
    const cols = [
      { title: "QoS", chip: ["已实现", C.tealD, C.tealBg], dark: false, sections: [
        ["已做", "DSCP→TC、TC→队列/PG、PFC 优先级映射；DWRR/STRICT 调度器；WRED/ECN 和队列绑定；端口 PFC；读取队列 ECN 标记计数"],
        ["验证", "对比模式零差异（含 RoCE QoS 配置）；替换模式下 spine1 整套下发"],
        ["待做", "buffer/PG、PFC 看门狗；ECN 快速标记待 Broadcom 确认"],
      ], stat: ["0 差异", "对比 orchagent"] },
      { title: "丢包监控", chip: ["接口 + 模拟", AMBER, AMBER_BG], dark: false, sections: [
        ["需求", "FIB miss、缓存满、ACL deny 丢包按流信息上报，带内外层头，从管理口上送"],
        ["已做", "对象定义和模拟实现；按 Capabilities 选方式：无 / Mirror-on-Drop / TAM"],
        ["风险", "和芯片绑定最深，需 Broadcom MoD 或 SAI TAM 资料；与采样共用 exporter"],
      ], stat: ["最高", "芯片依赖风险"] },
      { title: "底座", chip: ["Lab 替换运行", C.navy, C.tealL], dark: true, sections: [
        ["已做", "路由/ECMP、端口和 hostif、芯片抽象层（vs / th5 / th6 平台参数）"],
        ["验证", "4 台 spine + leaf1 上取代 orchagent 和 syncd：BGP、ECMP、主机互通；16 条流均分到 4 台 spine，单台故障后切到其余 3 台"],
        ["FIB", "suppress-fib-pending 7 项全过：路由装进芯片后才通告"],
      ], stat: ["5 台", "替换模式运行"] },
    ];
    cols.forEach((col, i) => {
      const x = 0.55 + i * 3.0, y = 1.42, w = 2.9, h = 3.02;
      k.rect(s, { x, y, w, h, fill: col.dark ? C.navy : C.white, line: col.dark ? null : "E2E8F0" });
      s.addShape(P.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
      s.addText(col.title, { x: x + 0.18, y: y + 0.14, w: 1.4, h: 0.36, fontFace: B, fontSize: 13, bold: true, color: col.dark ? C.tealL : C.ink, valign: "middle", margin: 0 });
      const [ct, cc, cf] = col.chip;
      k.box(s, { x: x + w - 1.18, y: y + 0.18, w: 1.0, h: 0.28, text: ct, fill: cf, color: cc, line: null, size: 8.5, bold: true });
      const runs = [];
      col.sections.forEach(([lab, body], j) => {
        runs.push(t(lab + "  ", { bold: true, color: col.dark ? C.tealL : C.tealD }));
        runs.push(t(body, { color: col.dark ? "E2E8F0" : C.body, breakLine: j < col.sections.length - 1 }));
      });
      s.addText(runs, { x: x + 0.18, y: y + 0.6, w: w - 0.36, h: 1.86, fontFace: B, fontSize: 9.5, valign: "top", margin: 0, paraSpaceAfter: 6 });
      k.line(s, x + 0.18, y + 2.5, x + w - 0.18, y + 2.5, col.dark ? "334155" : "E2E8F0", 0.75);
      s.addText([t(col.stat[0] + "  ", { bold: true, fontSize: 18, fontFace: "Georgia", color: col.dark ? C.tealL : i === 1 ? AMBER : C.tealD }),
        t(col.stat[1], { fontSize: 9, color: col.dark ? "CBD5E1" : C.muted })],
        { x: x + 0.18, y: y + 2.54, w: w - 0.36, h: 0.42, fontFace: B, valign: "middle", margin: 0 });
    });
    k.strip(s, { x: 0.55, y: 4.56, w: 8.9, h: 0.48, label: "底座的意义", size: 9.5,
      text: "框架已能端到端替换 orchagent 和 syncd，CoPP、采样等功能只是在上面加模块，不用再证明架构可行。" });
  }

  // 6 PROGRESS
  {
    const s = k.content("05  ·  STATUS & ASKS", "整体进度和需要的支持");
    const c = (text, color = C.ink, bold = false) => ({ text, options: { color, bold, fontFace: B } });
    k.table(s, [
      ["功能", "需求分析", "代码", "Fabric Lab 验证", "依赖"],
      ["CoPP", c("完成", C.tealD, true), "静态限速已实现", "对比模式 8 台零差异", c("动态流控：Extended SAI", RED)],
      ["QoS", c("完成", C.tealD, true), "除 buffer、PFC 看门狗外已实现", "对比零差异；替换模式完整下发", c("ECN 快速标记待确认", RED)],
      ["采样", c("进行中", AMBER, true), "接口 + 模拟实现", "—", c("Broadcom 采样细节", RED)],
      ["丢包监控", c("初步", AMBER, true), "接口 + 模拟实现", "—", c("Mirror-on-Drop / SAI TAM", RED)],
    ], { x: 0.55, y: 1.42, w: 8.9, colW: [1.0, 0.95, 2.45, 2.35, 2.15], rowH: 0.4, fontSize: 9, firstColAccent: true });

    await k.card(s, { x: 0.55, y: 3.58, w: 2.9, h: 1.46, ic: "LuCircleCheck", title: "虚拟交换机能验证", titleSize: 11, titleFont: B, bodySize: 9,
      body: "对象下发是否正确、顺序和失败重试、配置变化后的增删" });
    await k.card(s, { x: 3.55, y: 3.58, w: 2.9, h: 1.46, ic: "LuCircleX", title: "不能验证", titleSize: 11, titleFont: B, bodySize: 9,
      body: "实际限速效果、调度、ECN 标记、采样精度、表项容量" });
    await k.card(s, { x: 6.55, y: 3.58, w: 2.9, h: 1.46, ic: "LuHandHelping", title: "需要的支持", titleSize: 11, titleFont: B, bodySize: 9, dark: true,
      body: "Broadcom 资料：Extended SAI、采样、MoD\nTH5/TH6 真机时间\n动态流控归属的决策" });
  }

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
