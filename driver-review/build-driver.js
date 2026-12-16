const path = require("path");
const { createKit, C, B, t } = require("../lib");

const OUT = path.join(__dirname, process.env.OUT || "AI-Switch-Driver-Training.pptx");
const RED = "DC2626", GREY = "94A3B8";

async function build() {
  const k = createKit({ title: "AI Switch Driver 设计解读", foot: "AI Switch Driver  —  设计解读" });
  const P = k.pres;

  const node = (s, x, y, w, h, text, { dark = false, hl = false, red = false, size = 10, bold = true } = {}) =>
    k.box(s, { x, y, w, h, text, size, bold, sh: true,
      fill: red ? "FEE2E2" : hl ? C.teal : dark ? C.navy : C.white,
      color: red ? RED : hl || dark ? C.white : C.ink, line: red ? RED : hl || dark ? null : "CBD5E1" });

  const region = (s, x, y, w, h, label, fill = "EEF2F7", labelColor = C.tealD) => {
    s.addShape(P.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: GREY, width: 0.75, dashType: "dash" } });
    s.addText(label, { x: x + 0.1, y: y + 0.04, w: w - 0.2, h: 0.24, fontFace: B, fontSize: 9, bold: true, color: labelColor, margin: 0 });
  };

  const seq = (s, names, { y0 = 1.45, yEnd, steps, hdrW = 1.3, rowGap = 0.42, x0 = 0.55, w = 8.9 }) => {
    const gap = w / names.length, cx = names.map((_, i) => x0 + gap * i + gap / 2);
    names.forEach((nm, i) => {
      k.box(s, { x: cx[i] - hdrW / 2, y: y0, w: hdrW, h: 0.42, text: nm, fill: C.navy, color: C.white, bold: true, size: 9.5, line: null });
      k.line(s, cx[i], y0 + 0.42, cx[i], yEnd, "CBD5E1", 1, "dash");
    });
    steps.forEach(([a, b, label, opt = {}], i) => {
      const y = y0 + 0.82 + i * rowGap, dir = b > a ? 1 : -1;
      const color = opt.red ? RED : opt.grey ? GREY : C.teal;
      k.arrow(s, cx[a] + 0.04 * dir, y, cx[b] - 0.06 * dir, y, color, 1.75, opt.dash ? "dash" : undefined);
      const lx = Math.min(cx[a], cx[b]);
      s.addText(label, { x: lx + 0.05, y: y - 0.27, w: Math.abs(cx[b] - cx[a]) - 0.1, h: 0.24, fontFace: B, fontSize: 8.5, bold: !opt.grey, color: opt.red ? RED : C.ink, align: "center", margin: 0 });
    });
  };

  // 1 COVER
  k.cover({
    img: "cover_sai.jpg", eyebrow: "DESIGN WALKTHROUGH  ·  SWITCH DRIVER", title: "AI Switch Driver",
    sub: "进程结构 · 报文与流控 · 端口状态 · 热重启",
    quote: [t("以 SONiC 为模型，把 "), t("swss 和 syncd", { bold: true, color: C.tealL }), t(" 收进一个 switch driver。")],
    tags: "Switch adapter  ·  BCM SAI  ·  Extended SAI  ·  BCM SDK  ·  KNET  ·  sysDB",
    note: "根据原 4 页《AI switch driver》整理；红色标注为原文中的待研究项",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "总体结构", "和 SONiC 比变了什么\n三层结构、6 个子模块", "P3 – P5", "LuLayers"],
    ["B", "报文与流控", "报文路径、动态流控\n邻居解析流程", "P6 – P9", "LuArrowLeftRight"],
    ["C", "端口状态", "状态怎么传到 app\nLAG 与 admin 状态", "P10 – P11", "LuActivity"],
    ["D", "热重启", "三层各存什么\n重启 8 步", "P12 – P13", "LuRefreshCw"],
    ["E", "待决问题", "9 个 open points\n与转发设计的差异", "P14 – P15", "LuCircleHelp"],
  ], "每页一个重点：先看图上高亮的部分，再看文字。", 0);

  // 3 A1 vs SONiC
  {
    const s = k.content("PART A  ·  01  ·  VS SONIC", "相比 SONiC：swss 和 syncd 合成一个进程");
    k.label(s, "SONiC：两个容器", 0.55, 1.42);
    region(s, 0.55, 1.72, 3.5, 1.15, "swss 容器");
    node(s, 0.7, 2.05, 1.05, 0.38, "orchagent", { size: 9 });
    node(s, 1.85, 2.05, 1.0, 0.38, "*mgrd", { size: 9 });
    node(s, 2.95, 2.05, 0.95, 0.38, "neighsyncd", { size: 8.5 });
    s.addText("内核配置（一部分）", { x: 0.7, y: 2.5, w: 3.2, h: 0.28, fontFace: B, fontSize: 9, color: RED, bold: true, margin: 0 });
    region(s, 0.55, 3.0, 3.5, 1.15, "syncd 容器");
    node(s, 0.7, 3.33, 1.05, 0.38, "syncd", { size: 9 });
    node(s, 1.85, 3.33, 1.0, 0.38, "libsai", { size: 9 });
    node(s, 2.95, 3.33, 0.95, 0.38, "SDK", { size: 9 });
    s.addText("内核配置（一部分）", { x: 0.7, y: 3.78, w: 3.2, h: 0.28, fontFace: B, fontSize: 9, color: RED, bold: true, margin: 0 });

    k.arrow(s, 4.2, 2.95, 4.95, 2.95, C.teal, 2.5);

    k.label(s, "本方案：一个 switch driver 进程", 5.1, 1.42);
    k.rect(s, { x: 5.1, y: 1.72, w: 4.35, h: 2.43, fill: C.navy, line: null });
    node(s, 5.3, 1.9, 3.95, 0.42, "Switch adapter", { hl: true, size: 10.5 });
    node(s, 5.3, 2.45, 2.2, 0.42, "BCM SAI", { size: 10 });
    node(s, 7.6, 2.45, 1.65, 0.42, "Extended SAI", { hl: true, size: 10 });
    node(s, 5.3, 3.0, 3.95, 0.42, "BCM SDK", { size: 10 });
    s.addText("内核配置 + 邻居交互，全部在这里", { x: 5.3, y: 3.55, w: 3.95, h: 0.4, fontFace: B, fontSize: 10, bold: true, color: C.tealL, align: "center", margin: 0 });

    k.strip(s, { x: 0.55, y: 4.3, w: 4.35, h: 0.72, label: "变化 1", size: 9.5, stack: true, text: "内核配置和邻居交互统一归 switch driver，不再分散在两个容器。" });
    k.strip(s, { x: 5.1, y: 4.3, w: 4.35, h: 0.72, label: "变化 2", size: 9.5, stack: true, text: "标准 SAI 之外预留 Extended SAI：心跳卸载、芯片调试、性能监控、SST。" });
  }

  // 4 A2 layers
  {
    const s = k.content("PART A  ·  02  ·  LAYERS", "三层结构：每层都有自己的本地缓存");
    const rows = [
      ["Switch adapter", "Local cache", "业务逻辑：配置、状态、热重启、报文、诊断、遥测"],
      ["BCM SAI", "Local cache", "标准 SAI；旁边是 Extended SAI，提供标准 SAI 没有的功能"],
      ["BCM SDK", "Shadow table", "芯片驱动；只把句柄、资源分配等元数据放进 stable cache"],
    ];
    k.rect(s, { x: 0.55, y: 1.42, w: 8.9, h: 2.25, fill: C.navy, line: null });
    s.addText("Switch driver 进程", { x: 0.7, y: 1.47, w: 4, h: 0.24, fontFace: B, fontSize: 9, bold: true, color: C.tealL, margin: 0 });
    rows.forEach(([name, cache, desc], i) => {
      const y = 1.78 + i * 0.62;
      node(s, 0.75, y, 1.9, 0.48, name, { hl: i === 0, size: 10.5 });
      node(s, 2.85, y, 1.45, 0.48, cache, { size: 9.5, bold: false });
      s.addText(desc, { x: 4.5, y, w: 4.8, h: 0.48, fontFace: B, fontSize: 9.5, color: "E2E8F0", valign: "middle", margin: 0 });
      if (i < 2) k.arrow(s, 1.7, y + 0.49, 1.7, y + 0.61, C.tealL, 1.25);
    });
    region(s, 0.55, 3.8, 8.9, 0.62, "Linux 内核", "E2E8F0", C.muted);
    node(s, 1.9, 3.92, 1.3, 0.38, "Host itf", { size: 9 });
    node(s, 3.45, 3.92, 1.3, 0.38, "BCM KNET", { size: 9 });
    node(s, 5.0, 3.92, 1.9, 0.38, "邻居子系统", { size: 9 });
    node(s, 7.2, 3.92, 1.0, 0.38, "CMIC", { size: 9 });
    region(s, 0.55, 4.52, 8.9, 0.5, "BCM TH5 / TH6 / Ultra", "E2E8F0", C.muted);
    s.addText("内核侧重 L3 控制面；芯片侧重数据面转发", { x: 3.5, y: 4.6, w: 5.8, h: 0.34, fontFace: B, fontSize: 9.5, italic: true, color: C.muted, align: "right", margin: 0 });
  }

  // 5 A3 submodules
  {
    const s = k.content("PART A  ·  03  ·  SUBMODULES", "Switch adapter 的 6 个子模块");
    const cards = [
      ["LuSettings", "Config Mgmt", "北向配置（接口、子接口、RIF、L2、VRF）和协议配置（路由、组播）下发芯片。", false],
      ["LuActivity", "State Mgmt", "芯片状态变化：端口 up/down、MAC 学习老化、ARP/ND、计数器读取。", false],
      ["LuRefreshCw", "Warm reboot", "热重启相关的持久化、恢复和 audit。", false],
      ["LuArrowLeftRight", "Packet handler", "协议报文不经 driver。例外：MAC 学习，以及把心跳报文配置到芯片。", true],
      ["LuSearch", "Diagnose", "丰富的芯片调试接口：丢包详情、延迟分析等。", true],
      ["LuRadio", "Telemetry", "按需直接对外提供 sFlow、IPFIX、gNMI 等流式接口。", true],
    ];
    for (let i = 0; i < 6; i++) {
      const [ic, ttl, body, dark] = cards[i];
      await k.card(s, { x: 0.55 + (i % 3) * 3.0, y: 1.45 + Math.floor(i / 3) * 1.6, w: 2.9, h: 1.5, ic, title: ttl, titleSize: 12, titleFont: B, body, bodySize: 9.5, dark });
    }
    k.strip(s, { x: 0.55, y: 4.67, w: 8.9, h: 0.36, label: "深色", size: 9.5, text: "SONiC 没有、需要 Extended SAI 支持的能力（心跳卸载、芯片诊断、直接遥测）。" });
  }

  // 6 B1 packet path
  {
    const s = k.content("PART B  ·  01  ·  PACKET I/O", "协议报文：第一阶段走内核，MAC 学习例外");
    region(s, 0.55, 1.42, 3.75, 0.85, "协议 app");
    node(s, 0.7, 1.75, 1.05, 0.4, "bgpd", { size: 9.5 });
    node(s, 1.9, 1.75, 1.05, 0.4, "teamd", { size: 9.5 });
    node(s, 3.1, 1.75, 1.05, 0.4, "lldpd", { size: 9.5 });
    region(s, 4.45, 1.42, 1.65, 1.5, "Switch driver");
    node(s, 4.6, 1.75, 1.35, 0.4, "Adapter", { dark: true, size: 9.5 });
    node(s, 4.6, 2.38, 1.35, 0.4, "SDK", { dark: true, size: 9.5 });
    region(s, 0.55, 3.0, 5.55, 0.9, "Linux 内核", "E2E8F0", C.muted);
    node(s, 0.75, 3.35, 1.0, 0.4, "Host itf", { hl: true, size: 9 });
    node(s, 1.95, 3.35, 1.0, 0.4, "Host itf", { hl: true, size: 9 });
    node(s, 3.2, 3.35, 1.1, 0.4, "BCM KNET", { hl: true, size: 9 });
    node(s, 4.6, 4.0, 1.35, 0.36, "CMIC", { size: 9 });
    region(s, 0.55, 4.48, 5.55, 0.55, "BCM TH5 / TH6 / Ultra", "E2E8F0", C.muted);
    // main path
    k.arrow(s, 5.0, 4.48, 5.0, 4.38, C.teal, 2.25);
    k.arrow(s, 4.6, 4.18, 4.3, 3.62, C.teal, 2.25);
    k.arrow(s, 3.2, 3.55, 2.97, 3.55, C.teal, 2.25);
    k.arrow(s, 1.25, 3.35, 1.25, 2.17, C.teal, 2.25);
    k.arrow(s, 2.45, 3.35, 2.45, 2.17, C.teal, 2.25);
    // exception
    k.arrow(s, 5.55, 4.0, 5.55, 2.8, RED, 2.25);
    k.arrow(s, 5.27, 2.38, 5.27, 2.17, RED, 2.25);
    s.addText("SLF", { x: 5.62, y: 3.15, w: 0.45, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: RED, margin: 0 });

    k.strip(s, { x: 6.3, y: 1.42, w: 3.15, h: 0.85, label: "主路径（青色）", size: 9, stack: true, text: "协议报文经 CMIC、KNET 到内核 host itf，app 用 socket 收发，不经 driver。" });
    k.strip(s, { x: 6.3, y: 2.37, w: 3.15, h: 0.85, label: "例外（红色）", size: 9, stack: true, text: "MAC 学习报文（SLF）由 SDK 从 CMIC 直接提包，交给 driver。" });
    k.strip(s, { x: 6.3, y: 3.32, w: 3.15, h: 0.85, label: "心跳报文", size: 9, stack: true, text: "LACP、BFD、CCM 的 payload 和发包间隔由 driver 配置到芯片。" });
    k.strip(s, { x: 6.3, y: 4.27, w: 3.15, h: 0.76, label: "为什么这样做", size: 9, stack: true, text: "和 SONiC 一致，第一阶段能直接复用开源协议栈。" });
  }

  // 7 B2 flow control
  {
    const s = k.content("PART B  ·  02  ·  FLOW CONTROL", "动态流控：按 app 接收缓冲调整芯片限速");
    const boxes = ["协议 app\n接收缓冲", "Flow control lib\n监控、算速率", "sysDB\nCPU FC table", "Switch adapter", "芯片\n协议队列 shaper"];
    boxes.forEach((b, i) => {
      const x = 0.55 + i * 1.825;
      node(s, x, 1.6, 1.6, 0.68, b, { hl: i === 1 || i === 4, dark: i === 3, size: 9.5 });
      if (i < 4) k.arrow(s, x + 1.62, 1.94, x + 1.81, 1.94, C.teal, 2);
    });
    k.line(s, 8.6, 2.28, 8.6, 2.65, C.teal, 2);
    k.line(s, 8.6, 2.65, 1.35, 2.65, C.teal, 2);
    k.arrow(s, 1.35, 2.65, 1.35, 2.3, C.teal, 2);
    s.addText("芯片按新速率把报文送给 CPU，形成闭环", { x: 2.5, y: 2.7, w: 5, h: 0.26, fontFace: B, fontSize: 9, italic: true, color: C.tealD, align: "center", margin: 0 });
    k.table(s, [
      ["", "SONiC CoPP", "本方案 FC"],
      ["限速方式", "静态：用户按协议配置限速", "动态：按 app 接收缓冲自动调整"],
      ["有无反馈", "无", "app 缓冲水位反馈到芯片 shaper"],
      ["第一阶段覆盖", "全部上送协议", { text: "经 flow control lib 的协议；SLF、ARP/ND 不覆盖（见下页）", options: { color: RED, bold: true, fontFace: B } }],
    ], { x: 0.55, y: 3.15, w: 8.9, colW: [1.6, 3.2, 4.1], rowH: 0.45, fontSize: 9.5, firstColAccent: true });
  }

  // 8 B3 FC gaps
  {
    const s = k.content("PART B  ·  03  ·  FC GAPS", "流控覆盖不到的两类报文");
    const gap = (x, ttl, now, why, todo) => {
      k.rect(s, { x, y: 1.45, w: 4.35, h: 2.6 });
      s.addShape(P.shapes.RECTANGLE, { x, y: 1.45, w: 4.35, h: 0.05, fill: { color: RED }, line: { type: "none" } });
      s.addText(ttl, { x: x + 0.2, y: 1.6, w: 3.9, h: 0.4, fontFace: B, fontSize: 14, bold: true, color: C.ink, margin: 0 });
      s.addText([
        t("现状  ", { bold: true, color: C.tealD }), t(now, { breakLine: true }),
        t("问题  ", { bold: true, color: C.tealD }), t(why, { breakLine: true }),
        t("待研究  ", { bold: true, color: RED }), t(todo, { color: RED }),
      ], { x: x + 0.2, y: 2.05, w: 3.95, h: 1.9, fontFace: B, fontSize: 11.5, color: C.body, valign: "top", margin: 0, paraSpaceAfter: 12 });
    };
    gap(0.55, "SLF（MAC 学习报文）", "学习在 SAI / SDK 里完成，报文从 CMIC 直接 DMA 到 SDK。", "不经过 flow control lib，没法流控。", "学习能否上移到 driver，以及如何支持 FC。");
    gap(5.1, "ARP / ND", "由内核邻居子系统处理，内核可按策略限速。", "限速作用在 host itf 上，不能反压到芯片。", "能否给邻居子系统挂 eBPF 钩子做监控，再由 driver 反压芯片。");
    k.strip(s, { x: 0.55, y: 4.2, w: 8.9, h: 0.82, label: "SLF 也是协议报文", size: 9.5, stack: true,
      text: "方案一：数据面复制两份，用不同 trap reason。方案二：两个 trap reason，学习后再转给协议 app。两种方案下 FC 怎么做都待定。" });
  }

  // 9 B4 neighbor
  {
    const s = k.content("PART B  ·  04  ·  NEIGHBOR", "邻居解析：adapter 先写内核，再由内核解析");
    seq(s, ["zebra / FPM", "sysDB", "Switch adapter", "Linux 内核", "芯片"], {
      yEnd: 4.35, hdrW: 1.4, steps: [
        [0, 1, "① 路由更新写 FIB table"],
        [1, 2, "② 通知 adapter"],
        [2, 3, "③ 写 FIB，触发解析"],
        [3, 2, "④ netlink 回报 IP-MAC"],
        [2, 4, "⑤ 安装 FIB 和邻居表"],
        [3, 2, "⑥ 持续通知老化、迁移", { dash: true }],
      ] });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.52, label: "和 SONiC 不同", size: 9.5,
      text: "SONiC 的内核 FIB 由 zebra 直接写；这里由 switch adapter 写，并借此触发内核解析下一跳的 MAC。" });
  }

  // 10 C1 oper state
  {
    const s = k.content("PART C  ·  01  ·  OPER STATE", "端口状态：芯片上报，先改内核再写 sysDB");
    seq(s, ["芯片", "SDK / SAI", "Switch adapter", "Linux 内核", "协议 app", "sysDB"], {
      yEnd: 3.85, hdrW: 1.25, rowGap: 0.38, steps: [
        [0, 1, "① link scan 发现"],
        [1, 2, "② 经 SAI 通知"],
        [2, 3, "③ 设 host itf 状态"],
        [3, 4, "④ netlink 通知"],
        [2, 5, "⑤ 更新 ITF state table"],
      ] });
    k.strip(s, { x: 0.55, y: 4.05, w: 8.9, h: 0.45, label: "硬件先行", size: 9.5,
      text: "端口 down 时，芯片先把它移出 ECMP 成员，再通知 CPU，转发切换不等软件。" });
    k.strip(s, { x: 0.55, y: 4.58, w: 8.9, h: 0.44, label: "bgpd 例外", size: 9.5,
      text: "bgpd 不直接看内核，而是经 zebra 间接拿到接口状态。" });
  }

  // 11 C2 special cases
  {
    const s = k.content("PART C  ·  02  ·  SPECIAL CASES", "LAG、admin 状态和两种视图");
    k.rows(s, [
      ["LAG 状态由 teamd 自己算", "teamd 监听成员口状态，算出 LAG 状态，再写内核里 LAG 对应的 host itf。"],
      ["admin up/down 只配芯片", "内核和 sysDB 的状态仍等芯片上报来更新。优化点：admin down 时同时配内核，不必等上报。"],
      ["sysDB 里是硬件视图", "子接口、LAG 等 app 视图，可由端口管理应用在硬件视图之上构建，其他应用再基于它动作。"],
      ["待定：端口 down 后清不清 FDB", "是否清掉该端口学到的 MAC？建议由 app 触发 driver 批量清除。"],
      ["待定：L2 协议要不要改路径", "另一种提议：L3 协议沿用 SONiC，L2 协议走 CMIC、adapter、app。端口状态传播也要随之改，需评估必要性。"],
    ], { x: 0.55, y: 1.45, w: 8.9, rowH: 0.64, gap: 0.08, hot: [3, 4], titleSize: 10.5, bodySize: 9.5 });
  }

  // 12 D1 persistence
  {
    const s = k.content("PART D  ·  01  ·  PERSISTENCE", "热重启：三层各存一份，芯片表不动");
    k.table(s, [
      ["层", "持久化文件", "存什么", "重启后"],
      ["sysDB", "config.bin", "配置", "与 driver 做 audit"],
      ["Switch adapter", { text: "db.bin", options: { bold: true, color: C.tealD, fontFace: "Consolas" } }, { text: "全部配置和状态，包括 SAI 对象 ID", options: { bold: true, fontFace: B } }, "从文件恢复"],
      ["BCM SAI", { text: "sai-warmboot.bin", options: { color: C.tealD, fontFace: "Consolas" } }, "SAI 自身状态", "从文件恢复"],
      ["BCM SDK", { text: "scache", options: { color: C.tealD, fontFace: "Consolas" } }, "只存句柄和资源分配状态，不存硬件表", "从文件恢复"],
      ["芯片", "—", "硬件表", { text: "不复位，继续转发", options: { bold: true, color: C.tealD, fontFace: B } }],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.6, 1.8, 3.4, 2.1], rowH: 0.45, fontSize: 9.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.3, w: 4.35, h: 0.72, label: "三层彼此对齐", size: 9.5, stack: true, text: "三个文件同时保存，恢复时不需要层间同步。" });
    k.strip(s, { x: 5.1, y: 4.3, w: 4.35, h: 0.72, label: "前提", size: 9.5, stack: true, text: "BCM SAI 和 SDK 支持 warm boot；思路借鉴 SONiC。" });
  }

  // 13 D2 steps
  {
    const s = k.content("PART D  ·  02  ·  SEQUENCE", "重启 8 步：前 2 步在重启之前");
    const steps = [
      "心跳代理给 ARM core 或 BMC", "三层数据持久化到文件",
      "从文件恢复本地数据", "FIB、邻居表下发内核", "与 sysDB 做配置 audit", "FDB、邻居表推回 sysDB",
      "轮询端口实际状态并修正", "心跳交还协议 app",
    ];
    const sw = 8.9 / 8, ly = 2.35;
    k.line(s, 0.55 + sw / 2, ly, 0.55 + sw * 7.5, ly, C.line, 2);
    s.addShape(P.shapes.RECTANGLE, { x: 0.55, y: 1.45, w: sw * 2, h: 0.32, fill: { color: C.navy }, line: { type: "none" } });
    s.addText("重启前", { x: 0.55, y: 1.45, w: sw * 2, h: 0.32, fontFace: B, fontSize: 10, bold: true, color: C.tealL, align: "center", valign: "middle", margin: 0 });
    s.addShape(P.shapes.RECTANGLE, { x: 0.55 + sw * 2, y: 1.45, w: sw * 6, h: 0.32, fill: { color: C.tealBg }, line: { type: "none" } });
    s.addText("重启后", { x: 0.55 + sw * 2, y: 1.45, w: sw * 6, h: 0.32, fontFace: B, fontSize: 10, bold: true, color: C.tealD, align: "center", valign: "middle", margin: 0 });
    k.line(s, 0.55 + sw * 2, 1.85, 0.55 + sw * 2, 3.7, RED, 1.75, "dash");
    s.addText("reboot", { x: 0.55 + sw * 2 - 0.4, y: 3.72, w: 0.8, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: RED, align: "center", margin: 0 });
    steps.forEach((st, i) => {
      const cx = 0.55 + sw * i + sw / 2;
      k.num(s, cx - 0.2, ly - 0.2, i + 1, 0.4, i === 0 || i === 7 ? C.navy : C.teal);
      s.addText(st, { x: cx - sw / 2 + 0.06, y: ly + 0.32, w: sw - 0.12, h: 0.9, fontFace: B, fontSize: 9.5, color: C.ink, align: "center", valign: "top", margin: 0 });
    });
    k.strip(s, { x: 0.55, y: 4.1, w: 8.9, h: 0.42, label: "深色两步", size: 9.5, text: "心跳保活：重启期间由 ARM core 或 BMC 代发 LACP 等心跳，避免对端断开（CCM、BFD 可能由 BCM 原生支持）。" });
    k.strip(s, { x: 0.55, y: 4.6, w: 8.9, h: 0.42, label: "第 7 步", size: 9.5, text: "重启前 up、重启后 down 的端口，要同步更新内核 host itf 和 state DB。" });
  }

  // 14 E1 open points
  {
    const s = k.content("PART E  ·  01  ·  OPEN POINTS", "原文中的 9 个待决问题");
    k.table(s, [
      ["#", "主题", "问题", "出处"],
      ["1", "流控", "SLF 学习能否上移到 driver，如何支持 FC", "P8"],
      ["2", "流控", "ARP/ND 能否用 eBPF 监控邻居子系统，并反压芯片", "P8"],
      ["3", "MAC 学习", "SLF 也是协议报文：复制两份，还是学习后再转给 app", "P8"],
      ["4", "报文路径", "L2 协议是否改走 CMIC、adapter、app", "P11"],
      ["5", "端口状态", "端口 down 后是否清 FDB，由谁触发", "P11"],
      ["6", "热重启", "非 BCM 芯片的 SDK 不支持 warm boot 时，是否改用 container 方案", "P12"],
      ["7", "热重启", "重启 audit 需要 orchestrator 协调，还是完全靠 sysDB 驱动", "P13"],
      ["8", "热重启", "ARM core 能否常态化接管 LACP 心跳和对端失联检测（需改 teamd）", "P13"],
      ["9", "热重启", "跨版本 migration 怎么处理", "P13"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.4, 1.3, 6.4, 0.8], rowH: 0.355, fontSize: 9.5 });
  }

  // 15 E2 diff
  {
    const s = k.content("PART E  ·  02  ·  DISCUSSION", "与转发设计建议的差异（供讨论）");
    k.table(s, [
      ["主题", "本方案", "转发设计建议", "建议讨论"],
      ["进程划分", "adapter、SAI、SDK 同一进程", "逻辑与 libsai 分进程", { text: [
        { text: "故障域变大：", options: { bold: true, color: RED } },
        { text: "adapter 一个空指针就带走 SDK 状态，只能靠热重启恢复，热重启成功率就是可用性上限。", options: { breakLine: true } },
        { text: "多 ASIC 扩展：", options: { bold: true, color: RED } },
        { text: "多芯片设备上，一个进程驱动多颗芯片会遇到 FBOSS 遇到过的问题。", options: { breakLine: true } },
        { text: "内存和锁：", options: { bold: true, color: RED } },
        { text: "业务线程和 SDK 回调线程（link scan、learning）在同一地址空间，线程模型要提前设计。" },
      ], options: { fontFace: B, color: C.ink, fill: { color: C.white }, paraSpaceAfter: 3 } }],
      ["持久化范围", "全部配置和状态，含 SAI 对象 ID", "只存意图和 warm 快照", "全量持久化要加版本号和校验，防止恢复出过期状态"],
      ["内核 FIB 写入者", "switch adapter", "—", "要确认关闭 zebra 写内核，保证只有一个写者"],
      ["路由入口", "zebra 经 FPM 写 sysDB", "dplane 插件，备选 FPM", "安装结果怎么回报 zebra，BGP 才能只通告已安装路由"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.15, 1.95, 1.6, 4.2], rowH: [0.4, 1.38, 0.5, 0.42, 0.5], fontSize: 9, firstColAccent: true });
    s.addText("本页是对照我们的转发设计（Forwarding-Design）补充的评审意见，不是原文内容；对外讲解时可删除。", {
      x: 0.55, y: 4.78, w: 8.9, h: 0.35, fontFace: B, fontSize: 9.5, italic: true, color: C.muted, margin: 0 });
  }

  // 16 Q&A
  k.qa("cover_sai.jpg", "下一步", "逐项讨论 open points",
    "先定流控覆盖范围（问题 1–3）和热重启前提（问题 6），\n它们决定第一阶段的边界。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
