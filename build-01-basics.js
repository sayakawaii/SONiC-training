const path = require("path");
const { createKit, C, H, B, M, IMG, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "01-Switching-Basics-Training.pptx");
const k = createKit({ title: "交换机转发基础 Training", foot: "交换机转发基础  —  Training" });
const { pres } = k;

async function build() {
  // 1 COVER
  {
    const s = k.dark("cover_sw.jpg");
    s.addText("SONiC TRAINING  ·  NETWORKING 101", { x: 0.65, y: 1.0, w: 6, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("交换机转发基础", { x: 0.65, y: 1.4, w: 6, h: 0.85, fontFace: H, fontSize: 40, bold: true, color: C.white, margin: 0 });
    s.addText("从一帧数据，到 ASIC 流水线", { x: 0.65, y: 2.25, w: 6, h: 0.5, fontFace: H, fontSize: 20, bold: true, color: C.ice, margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 3.05, w: 4.6, h: 0.95, fill: { color: C.navy, transparency: 15 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 3.05, w: 0.07, h: 0.95, fill: { color: C.teal }, line: { type: "none" } });
    s.addText([
      br("交换机只做一件事：", { italic: true }),
      t("决定这个包从", { italic: true }), t("哪个口", { italic: true, bold: true, color: C.tealL }), t("出去 —— 每秒几十亿次。", { italic: true }),
    ], { x: 0.92, y: 3.05, w: 4.2, h: 0.95, fontFace: H, fontSize: 14, color: C.white, valign: "middle", margin: 0 });
    s.addText("L2  ·  L3  ·  ECMP  ·  ASIC Pipeline  ·  SONiC Mapping", { x: 0.65, y: 4.85, w: 7, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: "CBD5E1", margin: 0 });
    s.addText("示例输出均采集自 SONiC Lab：4 spine × 4 leaf × 8 host（docker-sonic-vs 202511）", { x: 0.65, y: 5.12, w: 7, h: 0.22, fontFace: B, fontSize: 8, color: "B4C0CE", margin: 0 });
  }

  // 2 AGENDA
  {
    const s = k.content("AGENDA", "今天的路线图");
    const parts = [
      ["A", "交换机是什么", "数据中心拓扑、三个平面、白盒硬件组成", "P4 – P6", "LuServer"],
      ["B", "二层转发", "以太网帧、MAC 学习、VLAN、LAG、环路", "P8 – P12", "LuNetwork"],
      ["C", "三层转发", "子网与网关、ARP、最长前缀匹配、ECMP、BGP", "P14 – P20", "LuRoute"],
      ["D", "ASIC 流水线", "转发流水线、硬件表与容量、上 CPU 的包", "P22 – P24", "LuCpu"],
      ["E", "对照 SONiC", "概念 → 表 → Orch → SAI 对象、常用命令", "P26 – P28", "LuTerminal"],
    ];
    const w = 1.66, g = 0.15;
    for (let i = 0; i < parts.length; i++) {
      const [L, ttl, d, pg, ic] = parts[i];
      const x = 0.55 + i * (w + g), y = 1.55, dark = i === 2;
      k.rect(s, { x, y, w, h: 3.0, fill: dark ? C.navy : C.white });
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
      s.addText(L, { x: x + 0.18, y: y + 0.2, w: 0.8, h: 0.65, fontFace: H, fontSize: 36, bold: true, color: dark ? C.tealL : C.teal, margin: 0 });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + w - 0.6, y: y + 0.32, w: 0.4, h: 0.4, fill: { color: dark ? C.teal : C.tealBg }, line: { type: "none" }, rectRadius: 0.08 });
      s.addImage({ data: await k.icon(ic, dark ? "#FFFFFF" : "#0F766E"), x: x + w - 0.52, y: y + 0.4, w: 0.24, h: 0.24 });
      s.addText(ttl, { x: x + 0.18, y: y + 1.0, w: w - 0.3, h: 0.55, fontFace: B, fontSize: 13, bold: true, color: dark ? C.white : C.ink, valign: "top", margin: 0 });
      s.addText(d, { x: x + 0.18, y: y + 1.6, w: w - 0.3, h: 1.0, fontFace: B, fontSize: 9.5, color: dark ? "CBD5E1" : C.body, valign: "top", margin: 0 });
      s.addText(pg, { x: x + 0.18, y: y + 2.62, w: w - 0.3, h: 0.25, fontFace: B, fontSize: 8.5, bold: true, color: dark ? C.tealL : C.tealD, margin: 0 });
    }
    s.addText("不需要网络背景，建议先看《00 SONiC 总览》。每个概念都配有 lab 真实输出，课后可以自己复现。", { x: 0.55, y: 4.72, w: 8.9, h: 0.3, fontFace: B, fontSize: 10, italic: true, color: C.muted, margin: 0 });
  }

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  WHAT IS A SWITCH", "交换机是什么", "它和一台服务器有什么不同？在数据中心里扮演什么角色？");

  // 4 LEAF-SPINE
  {
    const s = k.content("PART A  ·  01  ·  TOPOLOGY", "数据中心网络长什么样：Leaf-Spine");
    const xs = [0.75, 2.1, 3.45, 4.8], bw = 1.1;
    xs.forEach((sx) => xs.forEach((lx) => k.line(s, lx + bw / 2, 3.05, sx + bw / 2, 2.0, "7DD3C0", 1)));
    xs.forEach((x, i) => {
      k.box(s, { x, y: 1.55, w: bw, h: 0.45, text: `spine${i + 1}`, font: M, size: 10, bold: true, fill: C.navy, color: C.tealL, line: null, sh: true });
      k.box(s, { x, y: 3.05, w: bw, h: 0.45, text: `leaf${i + 1}`, font: M, size: 10, bold: true, fill: i === 0 ? C.teal : C.white, color: i === 0 ? C.white : C.ink, line: i === 0 ? null : C.line, sh: true });
      [0, 0.6].forEach((dx, j) => {
        k.line(s, x + bw / 2, 3.5, x + dx + 0.25, 4.15, C.line, 1);
        k.box(s, { x: x + dx, y: 4.15, w: 0.5, h: 0.34, text: `h${i * 2 + j + 1}`, font: M, size: 8, fill: "E2E8F0", line: null });
      });
      s.addText(`192.168.${i + 1}.0/24`, { x: x - 0.1, y: 4.55, w: bw + 0.2, h: 0.22, fontFace: M, fontSize: 7.5, color: C.muted, align: "center", margin: 0 });
    });
    s.addText("全互联：每个 leaf 连到每个 spine", { x: 0.75, y: 2.35, w: 5.15, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, align: "center", margin: 0, fill: { color: C.light } });
    await k.card(s, { x: 6.35, y: 1.45, w: 3.1, h: 2.45, ic: "LuNetwork", title: "Leaf-Spine（Clos）", titleSize: 12.5, bodySize: 9.5, body: [
      br("任意两台主机：leaf → spine → leaf，跳数固定"),
      br("要带宽就加 spine，要端口就加 leaf"),
      t("leaf 与 spine 之间全部三层 + ECMP，没有被阻塞的链路"),
    ] });
    k.strip(s, { x: 6.35, y: 4.05, w: 3.1, h: 1.0, label: "本次 LAB", stack: true, size: 9, text: "4 spine × 4 leaf × 8 host · spine AS65100 · leaf1 AS65101 · 镜像 docker-sonic-vs 202511" });
  }

  // 5 THREE PLANES
  {
    const s = k.content("PART A  ·  02  ·  THREE PLANES", "三个平面：配置、计算、转发");
    const rows = [
      ["管理面", "Management", "人和系统怎么配置、监控交换机：CLI、SSH、gNMI、SNMP", "秒级", "CLI · config_db · gNMI"],
      ["控制面", "Control", "设备之间交换信息，算出「该怎么走」：BGP、LLDP、LACP、ARP", "毫秒 ~ 秒，跑在 CPU", "bgp (FRR) · teamd · lldp"],
      ["数据面", "Data", "对每一个业务包查表、改写、转发，全部在 ASIC 硬件里完成", "纳秒级，线速", "swss + syncd → ASIC"],
    ];
    rows.forEach(([zh, en, d, sp, sonic], i) => {
      const y = 1.45 + i * 1.03, dark = i === 2;
      k.rect(s, { x: 0.55, y, w: 6.0, h: 0.92 });
      s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y, w: 1.45, h: 0.92, fill: { color: dark ? C.navy : C.tealBg }, line: { type: "none" } });
      s.addText([br(zh, { bold: true, fontSize: 14, color: dark ? C.white : C.tealD, fontFace: H }), t(en, { fontSize: 8.5, color: dark ? C.tealL : C.tealD, fontFace: M })], { x: 0.65, y, w: 1.3, h: 0.92, valign: "middle", margin: 0 });
      s.addText([br(d, { fontSize: 10, color: C.ink }), t(sp, { fontSize: 9, bold: true, color: C.tealD })], { x: 2.15, y, w: 4.3, h: 0.92, fontFace: B, valign: "middle", margin: 0 });
      k.arrow(s, 6.6, y + 0.46, 6.85, y + 0.46, C.teal, 1.5);
      k.box(s, { x: 6.9, y: y + 0.18, w: 2.55, h: 0.56, text: sonic, font: M, size: 9, bold: true, fill: dark ? C.teal : C.white, color: dark ? C.white : C.ink, line: dark ? null : C.line });
    });
    s.addText("在 SONiC 里对应", { x: 6.9, y: 1.2, w: 2.55, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.tealD, align: "center", margin: 0 });
    k.punch(s, { x: 0.55, y: 4.6, w: 8.9, h: 0.45, label: "记住", labelW: 0.65, text: "CPU 负责「写表」，ASIC 负责「查表」：业务流量不经过 CPU", size: 12 });
  }

  // 6 HARDWARE
  {
    const s = k.content("PART A  ·  03  ·  HARDWARE", "白盒交换机里面有什么");
    k.rect(s, { x: 0.55, y: 1.55, w: 1.05, h: 3.3, fill: C.white });
    s.addText("前面板\n端口 + 光模块", { x: 0.55, y: 1.6, w: 1.05, h: 0.5, fontFace: B, fontSize: 8.5, bold: true, color: C.ink, align: "center", margin: 0 });
    for (let r = 0; r < 8; r++) s.addShape(pres.shapes.RECTANGLE, { x: 0.75, y: 2.2 + r * 0.32, w: 0.65, h: 0.22, fill: { color: r < 4 ? C.teal : "E2E8F0" }, line: { type: "none" } });
    k.box(s, { x: 2.15, y: 2.05, w: 2.05, h: 2.0, text: "交换 ASIC\n\n转发流水线\n+ 各种硬件表", size: 11, bold: true, fill: C.navy, color: C.white, line: C.teal, sh: true });
    k.box(s, { x: 4.85, y: 1.55, w: 1.45, h: 1.25, text: "CPU\nx86 / ARM\n运行 SONiC Linux", size: 9.5, bold: true, fill: C.white, sh: true });
    k.box(s, { x: 4.85, y: 3.95, w: 1.45, h: 0.9, text: "风扇 / 电源 / 温度\n（pmon 管理）", size: 8.5, fill: "E2E8F0", line: null });
    k.arrow(s, 1.6, 2.65, 2.15, 2.65, C.teal, 3);
    k.arrow(s, 2.15, 3.45, 1.6, 3.45, C.teal, 3);
    s.addText("数据通路", { x: 1.5, y: 2.85, w: 0.75, h: 0.4, fontFace: B, fontSize: 7.5, bold: true, color: C.tealD, align: "center", margin: 0 });
    k.line(s, 4.2, 2.45, 4.85, 2.18, C.tealD, 1.5, "dash");
    s.addText("PCIe", { x: 4.35, y: 1.95, w: 0.6, h: 0.2, fontFace: M, fontSize: 7.5, color: C.tealD, margin: 0 });
    k.line(s, 5.575, 2.8, 5.575, 3.95, C.line, 1);
    await k.iconPanel(s, { x: 6.55, y: 1.45, w: 2.9, h: 1.08, ic: "LuZap", title: "数据通路", body: "业务流量：端口 → ASIC → 端口，全程硬件，线速" });
    await k.iconPanel(s, { x: 6.55, y: 2.66, w: 2.9, h: 1.08, ic: "LuCpu", title: "控制通路", body: "ARP、BGP、LLDP 等协议报文经 PCIe 送 CPU，带宽小，需要限速" });
    await k.iconPanel(s, { x: 6.55, y: 3.87, w: 2.9, h: 1.08, ic: "LuPlug", title: "管理口 eth0", body: "带外管理网络；lab 中为 172.31.254.x" });
  }

  // 7 DIVIDER B
  k.divider("div_l2.jpg", "PART B  ·  LAYER 2", "二层转发", "以太网帧、MAC 地址表、VLAN —— 交换机最原始的本领");

  // 8 ETHERNET FRAME
  {
    const s = k.content("PART B  ·  04  ·  ETHERNET FRAME", "以太网帧：交换机看到的第一层信息");
    const segs = [
      ["DMAC", "6 B", 1.3, C.navy, "9a:76:f1:b8:0e:7a\n（网关 leaf1）"],
      ["SMAC", "6 B", 1.3, C.navy, "aa:c1:ab:52:55:c2\n（host1）"],
      ["802.1Q Tag", "4 B，可选", 1.3, C.tealBg, "0x8100 · VID 101\n（access 口不带）"],
      ["EtherType", "2 B", 1.1, C.teal, "0x0800\n= IPv4"],
      ["Payload", "46 – 1500 B", 2.9, C.white, "IP 包（lab 端口 MTU 9100，支持 jumbo）"],
      ["FCS", "4 B", 0.8, "E2E8F0", "CRC 校验"],
    ];
    let x = 0.55;
    segs.forEach(([n, b, w, fill, ex]) => {
      const dark = fill === C.navy || fill === C.teal;
      k.box(s, { x, y: 1.55, w, h: 0.7, fill, line: fill === C.white ? C.line : null, radius: 0.03 });
      s.addText([br(n, { bold: true, fontSize: 10.5, fontFace: M, color: dark ? C.white : C.ink }), t(b, { fontSize: 8, color: dark ? C.tealL : C.muted })], { x, y: 1.55, w, h: 0.7, align: "center", valign: "middle", margin: 0, fontFace: B });
      s.addText(ex, { x, y: 2.32, w, h: 0.5, fontFace: B, fontSize: 8, color: C.body, align: "center", valign: "top", margin: 0 });
      x += w + 0.04;
    });
    await k.card(s, { x: 0.55, y: 3.05, w: 2.85, h: 1.75, ic: "LuFingerprint", title: "MAC 地址", titleSize: 12.5, bodySize: 9.5, body: [
      br("48 位，写成 6 组十六进制"), br("前 24 位是厂商编号（OUI）"), t("ff:ff:ff:ff:ff:ff = 广播，所有人都收"),
    ] });
    await k.card(s, { x: 3.575, y: 3.05, w: 2.85, h: 1.75, ic: "LuTag", title: "VLAN Tag", titleSize: 12.5, bodySize: 9.5, body: [
      br("TPID 0x8100 + 优先级 3 位 + VID 12 位"), br("VID 范围 1 – 4094"), t("trunk 口带 tag，access 口不带"),
    ] });
    await k.card(s, { x: 6.6, y: 3.05, w: 2.85, h: 1.75, ic: "LuLayers", title: "EtherType", titleSize: 12.5, bodySize: 9.5, body: [
      br("告诉交换机里面装的是什么"), br("0x0800 IPv4 · 0x86DD IPv6"), t("0x0806 ARP · 0x88CC LLDP"),
    ] });
  }

  // 9 MAC LEARNING
  {
    const s = k.content("PART B  ·  05  ·  MAC LEARNING", "MAC 地址表（FDB）：边学边转");
    const steps = [
      ["学习 Learn", "收到帧，记下「源 MAC → 入端口 + VLAN」"],
      ["查表 Lookup", "拿目的 MAC 去 FDB 里找出端口"],
      ["转发 / 泛洪", "命中 → 只发往那个口；没命中或广播 → 同 VLAN 内泛洪"],
      ["老化 Aging", "很久没再见到这个 MAC 就删掉（SONiC 默认 600 秒，可配）"],
    ];
    steps.forEach(([h1, d], i) => {
      const y = 1.45 + i * 0.88, hot = i === 2;
      k.rect(s, { x: 0.55, y, w: 4.95, h: 0.78, fill: hot ? C.navy : C.white });
      k.num(s, 0.72, y + 0.21, i + 1);
      s.addText([br(h1, { bold: true, fontSize: 11, color: hot ? C.tealL : C.ink }), t(d, { fontSize: 9.5, color: hot ? "E2E8F0" : C.body })], { x: 1.25, y, w: 4.15, h: 0.78, fontFace: B, valign: "middle", margin: 0 });
    });
    k.code(s, { x: 5.7, y: 1.45, w: 3.75, h: 1.9, size: 7.5, file: "leaf1$ show mac", src: `
No.  Vlan  MacAddress         Port        Type
---  ----  -----------------  ----------  -------
  1   101  [[AA:C1:AB:52:55:C2]]  Ethernet16  Dynamic
  2   101  [[AA:C1:AB:24:53:D1]]  Ethernet20  Dynamic
Total number of entries 2` });
    k.strip(s, { x: 5.7, y: 3.5, w: 3.75, h: 1.47, size: 9.5, text: [
      br("Dynamic = 硬件自己学到的；Static = 配置下发的。", { bold: true }),
      br("host1 与 host2 同属 VLAN 101，"), t("两者互访只走二层，不经过路由。"),
    ] });
  }

  // 10 VLAN
  {
    const s = k.content("PART B  ·  06  ·  VLAN", "VLAN：一台交换机，切成多个广播域");
    k.box(s, { x: 0.55, y: 2.05, w: 5.4, h: 0.5, text: "交换机", size: 11, bold: true, fill: C.navy, color: C.white, line: null, sh: true });
    k.box(s, { x: 3.95, y: 1.4, w: 2.0, h: 0.38, text: "上联交换机", size: 9, fill: "E2E8F0", line: null });
    k.line(s, 4.95, 1.78, 4.95, 2.05, C.tealD, 2.5);
    s.addText("trunk：带 tag，承载 101 + 200", { x: 0.75, y: 1.45, w: 3.1, h: 0.3, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, align: "right", margin: 0 });
    const hosts = ["A", "B", "C", "D", "E", "F"];
    hosts.forEach((h, i) => {
      const x = 0.75 + i * 0.85, v101 = i < 3;
      k.line(s, x + 0.3, 2.55, x + 0.3, 3.35, v101 ? C.teal : C.line, 2);
      k.box(s, { x, y: 3.35, w: 0.6, h: 0.5, text: h, font: H, size: 13, bold: true, fill: v101 ? C.teal : "E2E8F0", color: v101 ? C.white : C.muted, line: null });
      s.addText(v101 ? "101" : "200", { x, y: 3.9, w: 0.6, h: 0.22, fontFace: M, fontSize: 8, color: v101 ? C.tealD : C.muted, align: "center", margin: 0 });
    });
    k.strip(s, { x: 0.55, y: 4.3, w: 5.4, h: 0.75, size: 9.5, text: "A 发一个广播帧 → 只有同在 VLAN 101 的 B、C 收到；D、E、F 完全看不到。" });
    k.table(s, [["端口类型", "帧带 tag？", "典型用途"], ["access", "不带", "接主机"], ["trunk", "带 802.1Q", "接交换机"]],
      { x: 6.2, y: 1.45, w: 3.25, colW: [0.95, 1.0, 1.3], rowH: 0.34, fontSize: 9, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 6.2, y: 2.75, w: 3.25, h: 2.3, size: 8.5, file: "leaf1$ show vlan brief（精简）", src: `
VLAN 101   [[192.168.1.1/24]]
  Ethernet16   untagged
  Ethernet20   untagged

// 两个口都是 access，
// 192.168.1.1 是这个 VLAN 的网关` });
  }

  // 11 LAG
  {
    const s = k.content("PART B  ·  07  ·  LAG / LACP", "LAG：把多根线捆成一根逻辑链路");
    k.box(s, { x: 0.55, y: 1.85, w: 1.3, h: 2.2, text: "交换机 A", size: 10.5, bold: true, fill: C.navy, color: C.white, line: null, sh: true });
    k.box(s, { x: 4.65, y: 1.85, w: 1.3, h: 2.2, text: "交换机 B", size: 10.5, bold: true, fill: C.navy, color: C.white, line: null, sh: true });
    s.addShape(pres.shapes.OVAL, { x: 2.3, y: 1.75, w: 1.9, h: 2.4, fill: { color: C.tealBg, transparency: 40 }, line: { color: C.teal, width: 1.25, dashType: "dash" } });
    [2.15, 2.6, 3.05, 3.5].forEach((y, i) => k.line(s, 1.85, y + 0.1, 4.65, y + 0.1, i === 2 ? C.line : C.teal, 2.5, i === 2 ? "dash" : undefined));
    s.addText("PortChannel", { x: 2.3, y: 4.2, w: 1.9, h: 0.25, fontFace: M, fontSize: 9, bold: true, color: C.tealD, align: "center", margin: 0 });
    s.addText("第 3 根断了，流量自动分到其余 3 根", { x: 0.55, y: 4.55, w: 5.4, h: 0.3, fontFace: B, fontSize: 9, italic: true, color: C.muted, align: "center", margin: 0 });
    const items = [
      ["LuGauge", "带宽叠加", "4 × 10G 捆在一起 ≈ 40G 逻辑链路"],
      ["LuShieldCheck", "冗余", "成员链路断开，流量自动重新分配，上层无感知"],
      ["LuHandshake", "LACP 协商", "两端交换 LACPDU 确认成员；SONiC 中由 teamd 容器负责"],
    ];
    for (let i = 0; i < 3; i++) {
      const [ic, h1, d] = items[i];
      await k.iconPanel(s, { x: 6.2, y: 1.45 + i * 0.93, w: 3.25, h: 0.83, ic, title: h1, body: d, bodySize: 9 });
    }
    k.strip(s, { x: 6.2, y: 4.3, w: 3.25, h: 0.75, size: 9, text: "按「流」哈希而不是按包轮询，同一条流不会乱序（本 lab 未配置 LAG）" });
  }

  // 12 LOOPS
  {
    const s = k.content("PART B  ·  08  ·  LOOPS", "环路：二层网络的天敌");
    const P = [[1.9, 1.55], [0.75, 3.35], [3.05, 3.35]];
    [[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => k.line(s, P[a][0] + 0.55, P[a][1] + 0.25, P[b][0] + 0.55, P[b][1] + 0.25, C.navy, 2));
    P.forEach(([x, y], i) => k.box(s, { x, y, w: 1.1, h: 0.5, text: `SW${i + 1}`, font: M, size: 10, bold: true, fill: C.white, sh: true }));
    s.addShape(pres.shapes.OVAL, { x: 1.75, y: 2.4, w: 1.4, h: 0.85, fill: { type: "none" }, line: { color: C.teal, width: 2, dashType: "dash" } });
    s.addText("广播帧\n转个不停", { x: 1.75, y: 2.4, w: 1.4, h: 0.85, fontFace: B, fontSize: 9, bold: true, color: C.tealD, align: "center", valign: "middle", margin: 0 });
    k.strip(s, { x: 0.55, y: 4.2, w: 4.0, h: 0.85, size: 9.5, text: "以太网帧没有 TTL：一个广播帧在环里会被无限复制，几秒内打满链路，形成「广播风暴」。" });
    await k.card(s, { x: 4.8, y: 1.45, w: 4.65, h: 1.6, ic: "LuGitBranch", title: "传统解法：STP 生成树", titleSize: 12.5, bodySize: 9.5,
      body: "选出根桥，把冗余链路阻塞掉，形成一棵无环的树。代价：一部分链路闲置，故障后收敛慢。" });
    k.punch(s, { x: 4.8, y: 3.2, w: 4.65, h: 1.85, label: "数据中心的答案", size: 13, text: "二层只留在机架内（leaf 以下）。leaf 往上全部走三层路由 + ECMP，所有链路同时转发，从根上消除二层环路。" });
  }

  // 13 DIVIDER C
  k.divider("div_l3.jpg", "PART C  ·  LAYER 3", "三层转发", "子网、网关、ARP、路由表、ECMP —— 跨网段的包怎么走");

  // 14 SUBNET & GATEWAY
  {
    const s = k.content("PART C  ·  09  ·  SUBNET & GATEWAY", "什么时候走二层，什么时候走三层");
    const flow = (y, label, sub, nodes, hot) => {
      k.rect(s, { x: 0.55, y, w: 5.55, h: 1.5, fill: hot ? C.white : C.white });
      s.addText([br(label, { bold: true, fontSize: 11, color: C.ink }), t(sub, { fontSize: 9, color: C.body })], { x: 0.75, y: y + 0.1, w: 5.2, h: 0.55, fontFace: B, margin: 0, valign: "top" });
      let x = 0.75;
      nodes.forEach(([n, w, dark], i) => {
        k.box(s, { x, y: y + 0.82, w, h: 0.48, text: n, font: M, size: 8.5, bold: true, fill: dark ? C.navy : C.tealBg, color: dark ? C.tealL : C.tealD, line: null });
        if (i < nodes.length - 1) k.arrow(s, x + w + 0.03, y + 1.06, x + w + 0.22, y + 1.06, C.teal, 1.5);
        x += w + 0.25;
      });
    };
    flow(1.45, "同网段：host1 → 192.168.1.11（host2）", "目的 IP 在自己的 /24 里 → 直接 ARP 对方 MAC → 二层交换", [["host1", 1.0], ["leaf1（只查 FDB）", 2.2, true], ["host2", 1.0]]);
    flow(3.1, "跨网段：host1 → 192.168.2.10（leaf2 下的主机）", "目的 IP 不在本网段 → 把包交给网关 192.168.1.1 → 三层路由", [["host1", 0.8], ["leaf1 路由", 1.2, true], ["spine", 0.8, true], ["leaf2", 0.8, true], ["host", 0.75]]);
    k.code(s, { x: 6.3, y: 1.45, w: 3.15, h: 2.2, size: 7.5, file: "host1$ ip route（节选）", src: `
192.168.1.0/24 dev eth1 src 192.168.1.10
// ↑ 本网段：直接发

192.168.0.0/16 [[via 192.168.1.1]] dev eth1
// ↑ 其他网段：交给网关` });
    k.strip(s, { x: 6.3, y: 3.8, w: 3.15, h: 1.25, size: 9.5, text: [
      br("/24 是什么？", { bold: true }), t("前 24 位相同就算同一网段，即掩码 255.255.255.0，一个网段 254 个可用地址。"),
    ] });
  }

  // 15 ARP
  {
    const s = k.content("PART C  ·  10  ·  ARP", "ARP：知道 IP，怎么拿到 MAC？");
    const hx = 1.6, lx = 4.85;
    k.box(s, { x: hx - 0.8, y: 1.45, w: 1.6, h: 0.45, text: "host1\n192.168.1.10", font: M, size: 8, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.box(s, { x: lx - 0.8, y: 1.45, w: 1.6, h: 0.45, text: "leaf1 Vlan101\n192.168.1.1", font: M, size: 8, bold: true, fill: C.navy, color: C.tealL, line: null });
    k.line(s, hx, 1.9, hx, 5.0, C.line, 1, "dash");
    k.line(s, lx, 1.9, lx, 5.0, C.line, 1, "dash");
    const msgs = [
      [2.45, 1, "① ARP Request（广播，DMAC = ff:ff:ff:ff:ff:ff）", "谁是 192.168.1.1？"],
      [3.2, -1, "② ARP Reply（单播）", "192.168.1.1 在 9a:76:f1:b8:0e:7a"],
      [4.6, 1, "④ 真正的数据帧", "DMAC = 9a:76:f1:b8:0e:7a"],
    ];
    msgs.forEach(([y, dir, a, b]) => {
      if (dir > 0) k.arrow(s, hx, y, lx, y, C.teal, 1.75); else k.arrow(s, lx, y, hx, y, C.tealD, 1.75);
      s.addText([br(a, { bold: true, fontSize: 8.5, color: C.ink }), t(b, { fontSize: 8.5, fontFace: M, color: C.tealD })], { x: hx + 0.1, y: y - 0.47, w: lx - hx - 0.2, h: 0.44, fontFace: B, align: "center", valign: "bottom", margin: 0 });
    });
    k.box(s, { x: hx - 0.75, y: 3.55, w: 1.5, h: 0.42, text: "③ 写入邻居表", size: 8.5, bold: true, fill: C.white, sh: true });
    k.code(s, { x: 6.2, y: 1.45, w: 3.25, h: 2.4, size: 7.5, file: "leaf1$ show arp", src: `
Address       MacAddress         Iface
10.0.1.0      72:98:2f:41:c2:cc  Ethernet0
10.0.2.0      6a:ea:41:2e:d2:0f  Ethernet4
10.0.3.0      62:e7:63:d3:52:8e  Ethernet8
10.0.4.0      0a:95:e4:39:6f:e4  Ethernet12
[[192.168.1.10  aa:c1:ab:52:55:c2  Ethernet16]]
Total number of entries 5` });
    k.strip(s, { x: 6.2, y: 4.0, w: 3.25, h: 1.05, size: 9.5, text: "leaf1 也通过 ARP 学到了 4 个 spine 和 host1 的 MAC。IPv6 用 NDP（NS / NA）做同样的事。" });
  }

  // 16 LPM
  {
    const s = k.content("PART C  ·  11  ·  ROUTING TABLE", "路由表与最长前缀匹配（LPM）");
    k.table(s, [
      ["前缀", "来源", "下一跳 / 出接口"],
      ["0.0.0.0/0", "K  内核（管理口）", "172.31.254.1  eth0"],
      ["10.0.1.0/31", "C  直连", "Ethernet0"],
      ["192.168.1.0/24", "C  直连", "Vlan101"],
      [{ text: "192.168.2.0/24", options: { fontFace: M, bold: true, color: C.white, fill: { color: C.teal } } }, { text: "B  BGP", options: { fill: { color: C.tealBg }, bold: true } }, { text: "10.0.1.0 … 10.0.4.0（4 条）", options: { fill: { color: C.tealBg }, bold: true } }],
      ["10.255.2.2/32", "B  BGP", "4 条 ECMP"],
    ], { x: 0.55, y: 1.45, w: 5.55, colW: [1.65, 1.6, 2.3], rowH: 0.4, fontSize: 9.5, firstColAccent: true, monoCols: [0, 2] });
    s.addText("节选自 leaf1$ vtysh -c \"show ip route\"", { x: 0.55, y: 3.95, w: 5.5, h: 0.22, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.strip(s, { x: 0.55, y: 4.3, w: 5.55, h: 0.75, size: 9.5, text: [t("vtysh 输出里 "), mono(">", { bold: true, color: C.tealD }), t(" = 最优路由，"), mono("*", { bold: true, color: C.tealD }), t(" = 已装进 FIB（硬件）；C 直连，B BGP，K 内核。")] });
    k.rect(s, { x: 6.3, y: 1.45, w: 3.15, h: 3.6 });
    s.addText("练习：去 192.168.2.10 怎么走？", { x: 6.5, y: 1.55, w: 2.85, h: 0.4, fontFace: H, fontSize: 12, bold: true, color: C.ink, margin: 0, valign: "middle" });
    s.addText("能匹配上的候选：", { x: 6.5, y: 2.05, w: 2.85, h: 0.25, fontFace: B, fontSize: 9.5, color: C.body, margin: 0 });
    k.box(s, { x: 6.5, y: 2.4, w: 2.75, h: 0.45, text: "0.0.0.0/0      前缀长度 0", font: M, size: 9, fill: "E2E8F0", color: C.muted, line: null });
    k.box(s, { x: 6.5, y: 2.95, w: 2.75, h: 0.45, text: "192.168.2.0/24 前缀长度 24", font: M, size: 9, bold: true, fill: C.teal, color: C.white, line: null });
    s.addText([br("选前缀最长（最具体）的 /24", { bold: true, color: C.tealD }), t("→ 得到 4 个下一跳 → 交给 ECMP 选一条", { color: C.body })], { x: 6.5, y: 3.55, w: 2.85, h: 1.3, fontFace: B, fontSize: 9.5, valign: "top", margin: 0 });
  }

  // 17 PER-HOP
  {
    const s = k.content("PART C  ·  12  ·  PER-HOP FORWARDING", "包到了 leaf1，路由器每一跳做什么");
    const steps = [
      ["收帧", "目的 MAC 是网关自己 → 送进三层处理"],
      ["查路由", "LPM 命中 192.168.2.0/24，选中下一跳 10.0.1.0"],
      ["查邻居", "10.0.1.0 的 MAC 是 72:98:2f:41:c2:cc"],
      ["改写 MAC", "目的 MAC 改成下一跳的，源 MAC 改成本机的"],
      ["TTL − 1", "减到 0 就丢弃并回 ICMP；重算校验和"],
      ["发出", "从 Ethernet0 发往 spine1"],
    ];
    const w = 1.38, g = 0.124, y = 1.5;
    k.line(s, 0.55 + w / 2, y + 0.18, 0.55 + 5 * (w + g) + w / 2, y + 0.18, C.teal, 1.5);
    steps.forEach(([ttl, d], i) => {
      const x = 0.55 + i * (w + g), hot = i === 1 || i === 3;
      k.rect(s, { x, y: y + 0.45, w, h: 1.75, fill: hot ? C.navy : C.white });
      k.num(s, x + w / 2 - 0.18, y, i + 1);
      s.addText(ttl, { x: x + 0.1, y: y + 0.58, w: w - 0.2, h: 0.35, fontFace: B, fontSize: 11.5, bold: true, color: hot ? C.tealL : C.ink, margin: 0, valign: "top" });
      s.addText(d, { x: x + 0.1, y: y + 0.98, w: w - 0.2, h: 1.15, fontFace: B, fontSize: 9.5, color: hot ? "E2E8F0" : C.body, margin: 0, valign: "top" });
    });
    k.table(s, [["", "进 leaf1 时", "出 leaf1 时"],
      ["源 / 目的 IP", "192.168.1.10 → 192.168.2.10", "不变"],
      ["DMAC", "9a:76:f1:b8:0e:7a（leaf1）", "72:98:2f:41:c2:cc（spine1）"]],
      { x: 0.55, y: 3.95, w: 6.0, colW: [1.3, 2.35, 2.35], rowH: 0.33, fontSize: 8.5, firstColAccent: true, monoCols: [1, 2] });
    k.punch(s, { x: 6.75, y: 3.95, w: 2.7, h: 1.1, label: "一句话", size: 11.5, text: "IP 地址端到端不变，MAC 地址每一跳都换" });
  }

  // 18 L3 INTERFACES
  {
    const s = k.content("PART C  ·  13  ·  L3 INTERFACES", "三层接口的几种形态");
    const items = [
      ["LuCable", "路由口", "Ethernet0", "10.0.1.1/31", "直接在物理口上配 IP，接 spine，点到点用 /31"],
      ["LuLayers", "SVI 接口", "Vlan101", "192.168.1.1/24", "给整个 VLAN 配一个 IP，做下挂主机的网关"],
      ["LuCircleDot", "Loopback", "Loopback0", "10.255.2.1/32", "永远 up，用作 router-id 和 BGP 标识"],
      ["LuLink", "LAG 接口", "PortChannel01", "（lab 未配置）", "在 LAG 上配 IP，带宽与冗余兼得"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, ttl, ifn, ip, d] = items[i];
      await k.card(s, { x: 0.55 + i * 2.25, y: 1.45, w: 2.1, h: 2.45, ic, title: ttl, titleSize: 11.5, bodySize: 9.5, body: [
        br(ifn, { fontFace: M, bold: true, color: C.tealD }), br(ip, { fontFace: M, color: C.ink }), br(" ", { fontSize: 4 }), t(d),
      ] });
    }
    k.punch(s, { x: 0.55, y: 4.1, w: 8.9, h: 0.75, label: "在 SAI 里", labelW: 0.95, size: 11.5, text: "它们统一叫 Router Interface（RIF）：三层转发的入口和出口" });
  }

  // 19 ECMP
  {
    const s = k.content("PART C  ·  14  ·  ECMP", "ECMP：等价多路径，所有链路一起干活");
    k.box(s, { x: 0.55, y: 2.7, w: 1.05, h: 0.6, text: "leaf1", font: M, size: 10.5, bold: true, fill: C.teal, color: C.white, line: null, sh: true });
    k.box(s, { x: 4.9, y: 2.7, w: 1.05, h: 0.6, text: "leaf2", font: M, size: 10.5, bold: true, fill: C.navy, color: C.tealL, line: null, sh: true });
    [1.55, 2.3, 3.05, 3.8].forEach((y, i) => {
      k.line(s, 1.6, 3.0, 2.75, y + 0.22, i === 1 ? C.tealD : C.teal, i === 1 ? 2.75 : 1.5);
      k.line(s, 3.75, y + 0.22, 4.9, 3.0, i === 1 ? C.tealD : C.teal, i === 1 ? 2.75 : 1.5);
      k.box(s, { x: 2.75, y, w: 1.0, h: 0.44, text: `spine${i + 1}`, font: M, size: 9, bold: true, fill: C.white, sh: true });
    });
    s.addText("一条流（粗线）始终走同一个 spine", { x: 0.55, y: 4.45, w: 5.4, h: 0.25, fontFace: B, fontSize: 9, italic: true, color: C.tealD, align: "center", margin: 0 });
    k.code(s, { x: 6.2, y: 1.45, w: 3.25, h: 1.65, size: 7.5, file: "leaf1# show ip route（节选）", src: `
B>* 192.168.2.0/24 [20/0]
      via 10.0.1.0, Ethernet0
  *   via 10.0.2.0, Ethernet4
  *   via 10.0.3.0, Ethernet8
  *   via 10.0.4.0, Ethernet12` });
    await k.card(s, { x: 6.2, y: 3.25, w: 3.25, h: 1.8, ic: "LuShuffle", title: "按流哈希", titleSize: 12.5, bodySize: 9.5, body: [
      br("对 5 元组（源/目的 IP、协议、端口）算哈希"), t("同一条流走同一条路径，不乱序；不同的流分散到 4 条上"),
    ] });
  }

  // 20 BGP
  {
    const s = k.content("PART C  ·  15  ·  BGP", "BGP：数据中心里谁来算路由");
    k.box(s, { x: 0.75, y: 1.5, w: 4.95, h: 0.5, text: "spine1 – spine4（AS65100）", font: M, size: 10, bold: true, fill: C.navy, color: C.tealL, line: null, sh: true });
    k.box(s, { x: 0.75, y: 3.35, w: 2.1, h: 0.55, text: "leaf1（AS65101）", font: M, size: 9.5, bold: true, fill: C.teal, color: C.white, line: null, sh: true });
    k.box(s, { x: 3.6, y: 3.35, w: 2.1, h: 0.55, text: "leaf2 / 3 / 4", font: M, size: 9.5, bold: true, fill: C.white, sh: true });
    k.arrow(s, 1.5, 3.35, 1.5, 2.0, C.teal, 2);
    s.addText("通告\n192.168.1.0/24", { x: 1.55, y: 2.25, w: 1.3, h: 0.6, fontFace: M, fontSize: 8, color: C.tealD, margin: 0 });
    k.arrow(s, 4.95, 2.0, 4.95, 3.35, C.tealD, 2);
    s.addText("其他 leaf 学到\n4 条等价路径", { x: 3.55, y: 2.25, w: 1.35, h: 0.6, fontFace: B, fontSize: 8, color: C.tealD, align: "right", margin: 0 });
    k.strip(s, { x: 0.55, y: 4.2, w: 5.35, h: 0.85, size: 9.5, text: "FRR 算出路由 → fpmsyncd 写 APPL_DB → orchagent 下发 ASIC（详见 orchagent 那一讲）" });
    k.code(s, { x: 6.1, y: 1.45, w: 3.35, h: 2.1, size: 7.5, file: "leaf1# show ip bgp summary（精简）", src: `
router-id 10.255.2.1, local AS 65101

Neighbor   AS     Up/Down   PfxRcd PfxSnt
10.0.1.0   65100  01w0d23h  7      12
10.0.2.0   65100  01w0d23h  7      12
10.0.3.0   65100  01w0d23h  7      12
10.0.4.0   65100  01w0d23h  7      12` });
    await k.card(s, { x: 6.1, y: 3.7, w: 3.35, h: 1.35, title: "为什么用 BGP", titleSize: 12, bodySize: 9, body: "一个协议跑全网：规模大、策略灵活、故障域小。参考 RFC 7938。" });
  }

  // 21 DIVIDER D
  k.divider("div_pipe.jpg", "PART D  ·  ASIC PIPELINE", "ASIC 转发流水线", "每个包在芯片里走过哪些步骤？表满了会怎样？");

  // 22 PIPELINE
  {
    const s = k.content("PART D  ·  16  ·  PIPELINE", "一个包在 ASIC 里的旅程");
    const st = [
      ["Parser", "解析", "识别 L2 / L3 / L4 头部字段"],
      ["L2", "二层处理", "判定 VLAN · 查 FDB · MAC 学习"],
      ["L3", "三层处理", "LPM 查路由 · 查邻居 · ECMP 选路"],
      ["Ingress ACL", "入向策略", "匹配字段 → 放行 / 丢弃 / 重定向"],
      ["TM", "缓存与队列", "分到 8 个队列 · 调度 · 拥塞控制"],
      ["Egress", "出向处理", "改写 MAC / VLAN · 出向 ACL · 发出"],
    ];
    const w = 1.36, g = 0.148;
    const EX = ["0x0800 → IPv4", "DMAC = 网关 → 进 L3", "命中 /24 → spine1", "无规则命中 → 放行", "按 DSCP 进队列", "DMAC 换成 spine1"];
    s.addText("例：host1 → 192.168.2.10 经过 leaf1", { x: 0.55, y: 4.17, w: 8.9, h: 0.2, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    st.forEach(([en, zh, d], i) => {
      const x = 0.55 + i * (w + g);
      k.box(s, { x, y: 1.6, w, h: 0.85, fill: C.navy, line: null, sh: true, radius: 0.05 });
      s.addText([br(en, { fontFace: M, bold: true, fontSize: 10.5, color: C.tealL }), t(zh, { fontSize: 9.5, color: C.white })], { x, y: 1.6, w, h: 0.85, align: "center", valign: "middle", margin: 0, fontFace: B });
      if (i < 5) k.arrow(s, x + w + 0.01, 2.025, x + w + g - 0.01, 2.025, C.teal, 1.75);
      k.rect(s, { x, y: 2.65, w, h: 0.95 });
      k.box(s, { x, y: 3.7, w, h: 0.45, text: EX[i], size: 8.5, fill: C.tealBg, color: C.tealD, line: null, radius: 0.03 });
      s.addText(d, { x: x + 0.1, y: 2.75, w: w - 0.2, h: 0.8, fontFace: B, fontSize: 9.5, color: C.body, valign: "top", margin: 0 });
    });
    s.addText("入端口  →", { x: 0.55, y: 1.3, w: 1.5, h: 0.25, fontFace: B, fontSize: 8.5, color: C.muted, margin: 0 });
    s.addText("→  出端口", { x: 7.95, y: 1.3, w: 1.5, h: 0.25, fontFace: B, fontSize: 8.5, color: C.muted, align: "right", margin: 0 });
    k.punch(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, label: "关键认知", labelW: 1.05, size: 12, text: "每个包都要走完这条硬件流水线；所谓「配置交换机」，本质就是往这些表里写条目" });
  }

  // 23 TABLES & CAPACITY
  {
    const s = k.content("PART D  ·  17  ·  HARDWARE TABLES", "硬件表与容量：表是有限的");
    k.table(s, [
      ["资源（crm）", "已用", "可用", "对应什么"],
      ["ipv4_route", "22", "100000", "路由表（LPM）"],
      ["ipv4_neighbor", "5", "4000", "邻居（ARP）"],
      ["ipv4_nexthop", "5", "32000", "下一跳"],
      ["nexthop_group", "1", "400", "ECMP 组"],
      ["nexthop_group_member", "4", "16000", "ECMP 成员"],
      ["fdb_entry", "2", "800", "MAC 表"],
      ["acl_table（ingress/switch）", "1", "3", "ACL 表"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [2.15, 0.7, 0.9, 1.85], rowH: 0.38, fontSize: 9, firstColAccent: true, monoCols: [0, 1, 2] });
    s.addText("来自 leaf1$ crm show resources all；vs 虚拟交换机的容量是模拟值，真实 ASIC 各不相同", { x: 0.55, y: 4.6, w: 5.6, h: 0.4, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.punch(s, { x: 6.35, y: 1.45, w: 3.1, h: 2.05, label: "表满了会怎样", size: 12, text: "新条目装不进硬件 → 流量被丢弃或走错。CRM 就是盯着这些表水位的「仪表盘」。" });
    k.strip(s, { x: 6.35, y: 3.65, w: 3.1, h: 1.4, size: 9.5, text: [br("读表小技巧", { bold: true, color: C.tealD }), t("ECMP 组 1 个、成员 4 个：正好对应「4 条等价路径」的那组下一跳。")] });
  }

  // 24 CPU PATH
  {
    const s = k.content("PART D  ·  18  ·  CPU PATH", "上 CPU 的包：trap 与 CoPP");
    k.box(s, { x: 0.55, y: 3.75, w: 2.4, h: 1.0, text: "ASIC", size: 13, bold: true, fill: C.navy, color: C.white, line: null, sh: true });
    k.rect(s, { x: 0.55, y: 1.45, w: 5.4, h: 1.7 });
    s.addText("CPU · SONiC Linux", { x: 0.75, y: 1.52, w: 3, h: 0.3, fontFace: B, fontSize: 10, bold: true, color: C.ink, margin: 0 });
    ["Ethernet0", "Ethernet4", "Vlan101", "…"].forEach((n, i) => k.box(s, { x: 0.75 + i * 1.08, y: 1.9, w: 0.98, h: 0.38, text: n, font: M, size: 8, fill: C.tealBg, color: C.tealD, line: null }));
    ["bgpd", "lldpd", "teamd", "内核 ARP"].forEach((n, i) => k.box(s, { x: 0.75 + i * 1.08, y: 2.5, w: 0.98, h: 0.38, text: n, font: M, size: 8, bold: true, fill: C.navy, color: C.white, line: null }));
    s.addText("Linux 网卡", { x: 5.1, y: 1.9, w: 0.8, h: 0.38, fontFace: B, fontSize: 8, color: C.muted, valign: "middle", margin: 0 });
    s.addText("协议进程", { x: 5.1, y: 2.5, w: 0.8, h: 0.38, fontFace: B, fontSize: 8, color: C.muted, valign: "middle", margin: 0 });
    k.arrow(s, 1.25, 3.75, 1.25, 3.15, C.teal, 2.5);
    s.addText("trap 上送（CoPP 限速）", { x: 1.35, y: 3.3, w: 2.2, h: 0.3, fontFace: B, fontSize: 8.5, bold: true, color: C.tealD, margin: 0 });
    k.arrow(s, 2.3, 3.15, 2.3, 3.75, C.tealD, 1.5, "dash");
    k.strip(s, { x: 3.2, y: 3.75, w: 2.75, h: 1.3, size: 9, text: "SONiC 为每个前面板口建一个同名 Linux 网卡，所以 FRR、lldpd 等标准程序能直接收发协议包。" });
    k.table(s, [
      ["协议 / 报文", "为什么要上 CPU"],
      ["ARP / NDP", "学习邻居、回应网关"],
      ["BGP（TCP 179）", "建立路由邻居"],
      ["LLDP", "发现直连设备"],
      ["LACP", "协商 LAG 成员"],
      ["DHCP", "中继主机地址请求"],
      ["IP2ME", "发给本机 IP 的包（ping / ssh）"],
    ], { x: 6.15, y: 1.45, w: 3.3, colW: [1.3, 2.0], rowH: 0.36, fontSize: 9, firstColAccent: true });
    s.addText("CoPP 给每类报文单独限速，防止 CPU 被打爆", { x: 6.15, y: 4.15, w: 3.3, h: 0.85, fontFace: B, fontSize: 9, italic: true, color: C.body, margin: 0, valign: "top" });
  }

  // 25 DIVIDER E
  k.divider("div_core.jpg", "PART E  ·  MAP TO SONiC", "对照 SONiC", "刚才学的每个概念，在 SONiC 里分别是哪张表、哪个 Orch、哪个 SAI 对象");

  // 26 MAPPING
  {
    const s = k.content("PART E  ·  19  ·  CONCEPT MAP", "概念 → 表 → Orch → SAI 对象");
    k.table(s, [
      ["概念", "Redis 表（CONFIG / APPL）", "orchagent", "SAI 对象类型"],
      ["端口", "PORT", "PortsOrch", "PORT"],
      ["VLAN", "VLAN · VLAN_MEMBER", "PortsOrch", "VLAN · VLAN_MEMBER"],
      ["LAG", "PORTCHANNEL · PORTCHANNEL_MEMBER", "PortsOrch（teamd）", "LAG · LAG_MEMBER"],
      ["MAC 表", "FDB_TABLE", "FdbOrch", "FDB_ENTRY"],
      ["三层接口", "INTERFACE · VLAN_INTERFACE", "IntfsOrch", "ROUTER_INTERFACE"],
      ["邻居", "NEIGH_TABLE", "NeighOrch", "NEIGHBOR_ENTRY · NEXT_HOP"],
      ["路由", "ROUTE_TABLE", "RouteOrch", "ROUTE_ENTRY"],
      ["ECMP", "ROUTE_TABLE（多个 nexthop）", "RouteOrch · NhgOrch", "NEXT_HOP_GROUP"],
      ["ACL", "ACL_TABLE · ACL_RULE", "AclOrch", "ACL_TABLE · ACL_ENTRY"],
      ["CoPP", "COPP_TABLE", "CoppOrch", "HOSTIF_TRAP · POLICER"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.1, 3.05, 1.85, 2.9], rowH: 0.3, fontSize: 9, firstColAccent: true, monoCols: [1, 2, 3] });
    s.addText("SAI 对象类型省略了前缀 SAI_OBJECT_TYPE_；下一讲「SAI 入门」会逐个展开", { x: 0.55, y: 4.85, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 27 ONE ROUTE, THREE VIEWS
  {
    const s = k.content("PART E  ·  20  ·  ONE ROUTE, THREE VIEWS", "同一条路由，在 SONiC 里的三种样子");
    const rows = [
      ["① FRR", "控制面算出", "leaf1# vtysh -c \"show ip route\"", `B>* [[192.168.2.0/24]] [20/0] via 10.0.1.0, Ethernet0
  *   via 10.0.2.0, Ethernet4 · via 10.0.3.0, Ethernet8 · via 10.0.4.0, Ethernet12`],
      ["② APPL_DB", "意图（Redis）", "redis-cli -n 0 HGETALL \"ROUTE_TABLE:192.168.2.0/24\"", `nexthop  = 10.0.1.0,10.0.2.0,10.0.3.0,10.0.4.0      protocol = bgp
ifname   = Ethernet0,Ethernet4,Ethernet8,Ethernet12   weight   = 1,1,1,1`],
      ["③ ASIC_DB", "SAI 对象", "redis-cli -n 1 HGETALL \"ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:…\"", `ROUTE_ENTRY {"dest":"[[192.168.2.0/24]]","vr":"oid:0x3000000000008", ...}
SAI_ROUTE_ENTRY_ATTR_NEXT_HOP_ID = [[oid:0x50000000005f7]]   // 指向一个 next hop group`],
    ];
    rows.forEach(([n, sub, file, src], i) => {
      const y = 1.45 + i * 1.12;
      k.box(s, { x: 0.55, y, w: 1.35, h: 0.95, fill: i === 2 ? C.navy : C.tealBg, line: null });
      s.addText([br(n, { bold: true, fontSize: 11.5, color: i === 2 ? C.tealL : C.tealD, fontFace: M }), t(sub, { fontSize: 9, color: i === 2 ? C.white : C.ink })], { x: 0.6, y, w: 1.25, h: 0.95, fontFace: B, align: "center", valign: "middle", margin: 0 });
      k.code(s, { x: 2.05, y, w: 7.4, h: 0.95, size: 8, file, src });
      if (i < 2) k.arrow(s, 1.225, y + 0.96, 1.225, y + 1.11, C.teal, 2);
    });
    k.punch(s, { x: 0.55, y: 4.8, w: 8.9, h: 0.38, label: "下一步", labelW: 0.75, size: 10.5, text: "这三种形态之间怎么转换，正是「SAI 入门」和「L3 转发链」两讲的主题" });
  }

  // 28 COMMANDS
  {
    const s = k.content("PART E  ·  21  ·  CHEAT SHEET", "常用 show 命令速查");
    k.table(s, [
      ["命令", "看什么", "对应概念"],
      ["show interfaces status", "端口速率、MTU、up / down、所属 VLAN", "端口"],
      ["show vlan brief", "VLAN 成员、是否带 tag、SVI 地址", "VLAN"],
      ["show mac", "FDB：MAC → 端口", "二层"],
      ["show arp", "邻居：IP → MAC", "三层"],
      ["show ip route", "路由表（容器内用 vtysh -c \"show ip route\"）", "三层"],
      ["show ip bgp summary", "BGP 邻居状态、收发前缀数", "控制面"],
      ["show interfaces portchannel", "LAG 成员与状态", "LAG"],
      ["show interfaces counters", "收发包数、错误、丢包", "排障"],
      ["crm show resources all", "硬件表水位", "ASIC"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.75, 4.65, 1.5], rowH: 0.33, fontSize: 9.5, firstColAccent: true, monoCols: [0] });
    s.addText("本讲所有输出采集自 SONiC Lab 的 leaf1 / host1（2026-12-08），课后可登录复现", { x: 0.55, y: 4.85, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 29 TAKEAWAYS
  {
    const s = k.dark();
    s.addText("KEY TAKEAWAYS", { x: 0.65, y: 0.45, w: 6, h: 0.25, fontFace: B, fontSize: 10, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("带走这五句话", { x: 0.65, y: 0.75, w: 8, h: 0.6, fontFace: H, fontSize: 28, bold: true, color: C.white, margin: 0 });
    const tk = [
      ["三个平面", "管理面配、控制面算、数据面转；CPU 写表，ASIC 查表。"],
      ["二层看 MAC", "学习 → 查 FDB → 命中转发 / 未命中泛洪 → 老化；VLAN 隔离广播域。"],
      ["三层看 IP", "最长前缀匹配 → 下一跳 → 邻居 MAC → 改写 MAC、TTL−1 → 发出。"],
      ["数据中心", "Leaf-Spine + BGP + ECMP：没有二层环路，所有链路同时工作。"],
      ["一切都是表", "FDB、路由、邻居、ACL……SONiC 的工作就是把配置变成硬件表项。"],
    ];
    tk.forEach(([h1, d], i) => {
      const y = 1.6 + i * 0.7;
      s.addText(String(i + 1).padStart(2, "0"), { x: 0.65, y, w: 0.75, h: 0.58, fontFace: H, fontSize: 26, bold: true, color: C.teal, valign: "middle", margin: 0 });
      s.addText([t(h1 + "   ", { bold: true, color: C.white, fontSize: 14, fontFace: H }), t(d, { color: "CBD5E1", fontSize: 11.5 })], { x: 1.45, y, w: 7.9, h: 0.58, fontFace: B, valign: "middle", margin: 0 });
      if (i < 4) k.line(s, 1.45, y + 0.64, 9.35, y + 0.64, "1E293B", 0.75);
    });
    k.footer(s, true);
  }

  // 30 Q&A
  {
    const s = k.dark("cover_sw.jpg");
    s.addText("THANK YOU", { x: 0.65, y: 1.05, w: 6, h: 0.3, fontFace: B, fontSize: 11, bold: true, color: C.tealL, charSpacing: 4, margin: 0 });
    s.addText("Q & A", { x: 0.65, y: 1.4, w: 6, h: 0.95, fontFace: H, fontSize: 52, bold: true, color: C.white, margin: 0 });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 2.65, w: 4.6, h: 1.55, fill: { color: C.navy, transparency: 15 }, line: { type: "none" } });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.65, y: 2.65, w: 0.07, h: 1.55, fill: { color: C.teal }, line: { type: "none" } });
    s.addText("下一讲", { x: 0.92, y: 2.78, w: 4, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealL, charSpacing: 3, margin: 0 });
    s.addText([
      br("02 SAI 入门", { bold: true, fontSize: 16, fontFace: H, color: C.white }),
      t("今天的每一张表，在 SAI 里长什么样？OID、属性、create / set / remove，以及 sairedis 与 syncd 如何配合。", { fontSize: 10, color: "CBD5E1" }),
    ], { x: 0.92, y: 3.05, w: 4.2, h: 1.1, fontFace: B, valign: "top", margin: 0 });
  }

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
