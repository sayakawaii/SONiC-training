const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "16-SRv6-DASH-Training.pptx");
const k = createKit({ title: "SRv6 / DASH Training", foot: "SRv6 / DASH  —  Training" });
const { pres } = k;

// two-line box: bold title + small mono subtitle
function node(s, { x, y, w, h, title, sub, fill = C.white, dark = false, size = 10, subSize = 7.5 }) {
  k.box(s, {
    x, y, w, h, fill, line: dark ? null : C.line,
    text: [br(title, { bold: true, fontSize: size, color: dark ? C.white : C.ink, fontFace: B }), t(sub || "", { fontSize: subSize, fontFace: M, color: dark ? C.tealL : C.tealD })],
  });
}

// source tag on the eyebrow line
function tag(s, text) {
  s.addText(text, { x: 5.2, y: 0.41, w: 4.25, h: 0.24, fontFace: B, fontSize: 7.5, italic: true, color: C.muted, align: "right", margin: 0 });
}

const lbl = (s, text, x, y, w, align = "left") =>
  s.addText(text, { x, y, w, h: 0.22, fontFace: B, fontSize: 7.5, color: C.muted, align, margin: 0 });

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_srv6.jpg", eyebrow: "SONiC TRAINING  ·  FEATURE 16", title: "SRv6 / DASH", sub: "把转发指令写进 IPv6 地址，把 SDN 流水线放进 DPU",
    quote: [t("SRv6 的 SID 是一条"), t("指令", { bold: true, color: C.tealL }), t("；DASH 让一块 DPU 承担"), t("整台 SDN 设备", { bold: true, color: C.tealL }), t("的工作。")],
    tags: "SID  ·  Locator  ·  uSID  ·  Srv6Orch  ·  MY_SID_ENTRY  ·  SmartSwitch  ·  ENI  ·  DashOrch",
    note: "SRv6 实验在 SONiC Lab spine3 上执行（2026-12-08 05:04–05:07），已恢复原状；DASH 未复现",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "SRv6 基础", "SID 结构、locator、\nEnd / End.DT46 / uN / H.Encaps", "P3 – P5", "LuMapPin"],
    ["B", "SONiC 实现与实验", "配置表、Srv6Orch、\nspine3 上的 uN 与 H.Encaps", "P6 – P11", "LuFlaskConical"],
    ["C", "DASH", "SmartSwitch、ENI、流水线、\nDpuOrchDaemon 与注意点", "P12 – P16", "LuCpu"],
    ["D", "速查与回顾", "命令速查、拆除顺序、\n整个系列的阅读顺序", "P17 – P20", "LuBookOpen"],
  ], "SRv6 部分的表项与 SAI 记录来自 spine3 实测；DASH 只能在 DPU 上运行，内容取自源码与 HLD，每页右上角标注来源。", 1);

  // 3 DIVIDER A
  k.divider("div_l3.jpg", "PART A  ·  SRv6 BASICS", "SRv6 基础", "目的地址里写着下一步要做什么");

  // 4 SID STRUCTURE
  {
    const s = k.content("PART A  ·  01  ·  SID", "SID：一个 IPv6 地址，三段含义");
    tag(s, "来源：srv6_static_config_hld.md · lab 中使用的地址");
    const seg = [
      ["Block", "32 bit · fcbb:bbbb", 2.2, C.navy],
      ["Node", "16 bit · 0020", 1.15, C.teal],
      ["Function", "16 bit · 00f1", 1.15, C.tealD],
      ["Argument / 其余位", "本例全 0", 4.4, "475569"],
    ];
    let x = 0.55;
    seg.forEach(([a, b, w, f]) => {
      k.box(s, { x, y: 1.5, w: w - 0.05, h: 0.7, fill: f, line: null, text: [br(a, { bold: true, fontSize: 10, color: C.white }), t(b, { fontSize: 8, color: "CBD5E1", fontFace: M })] });
      x += w;
    });
    k.line(s, 0.55, 2.35, 3.85, 2.35, C.tealD, 1.25);
    s.addText("Locator = Block + Node：fcbb:bbbb:20::/48", { x: 0.55, y: 2.4, w: 3.4, h: 0.25, fontFace: M, fontSize: 8, color: C.tealD, margin: 0 });
    k.line(s, 0.55, 2.75, 5.0, 2.75, C.muted, 1.0);
    s.addText("SID（带 Function）：fcbb:bbbb:20:f1::/64", { x: 0.55, y: 2.8, w: 4.5, h: 0.25, fontFace: M, fontSize: 8, color: C.muted, margin: 0 });
    await k.card(s, { x: 0.55, y: 3.25, w: 2.9, h: 1.8, ic: "LuMapPin", title: "Locator", titleSize: 13, bodySize: 9, body: "本节点的 SID 前缀。通告进路由协议后，别的节点才能把包送到这里。" });
    await k.card(s, { x: 3.55, y: 3.25, w: 2.9, h: 1.8, ic: "LuCode", title: "Function", titleSize: 13, bodySize: 9, body: "包到达后执行什么行为，例如 End、End.X、End.DT46。" });
    await k.card(s, { x: 6.55, y: 3.25, w: 2.9, h: 1.8, ic: "LuLayers", title: "uSID", titleSize: 13, bodySize: 9, body: "把多个 16 bit 的 uSID 塞进一个地址。uN 处理完自己那段，就把后面的段左移上来。" });
  }

  // 5 BEHAVIORS
  {
    const s = k.content("PART A  ·  02  ·  BEHAVIORS", "常用行为与 SONiC 里的写法");
    tag(s, "来源：srv6orch.cpp end_behavior_map · SRv6_uSID.md");
    k.table(s, [
      ["行为", "在哪执行", "做什么", "SONiC 写法"],
      ["H.Encaps", "头端", "外面套一层 IPv6 头，目的地址是第一个 SID", "ROUTE_TABLE 的 segment + seg_src"],
      ["End", "中间节点", "Segments Left 减一，目的地址换成下一个 SID", "action end"],
      ["End.X", "中间节点", "同 End，再从指定邻接发出", "action end.x + adj"],
      ["End.DT46", "尾端", "解封装，在指定 VRF 中查 IPv4 / IPv6 路由", "action end.dt46 + vrf"],
      ["uN", "uSID 中间节点", "End 的压缩版：移位到下一个 uSID", "action un"],
      ["uA", "uSID 中间节点", "End.X 的压缩版", "action ua + adj"],
      ["uDT46", "uSID 尾端", "End.DT46 的压缩版", "action udt46 + vrf"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.2, 1.4, 3.75, 2.55], rowH: 0.36, fontSize: 8.5, firstColAccent: true, monoCols: [3] });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9, text: [t("H.Encaps.Red：", { bold: true, color: C.tealD }), t("把第一个 SID 直接放进目的地址，不再写入 SRH。SONiC SID list 不指定 type 时就用 ENCAPS_RED（lab 中看到）。")] });
  }

  // 6 DIVIDER B
  k.divider("div_pipe.jpg", "PART B  ·  IN SONiC + LAB", "SONiC 里的 SRv6", "两张 APPL 表、一个 Srv6Orch、四类 SAI 对象");

  // 7 DATA PATH
  {
    const s = k.content("PART B  ·  01  ·  DATA PATH", "从配置到芯片：经 FRR 绕一圈");
    tag(s, "来源：srv6_static_config_hld.md · orchdaemon.cpp · routesync.cpp");
    const r1 = [
      ["CONFIG_DB", "SRV6_MY_LOCATORS\nSRV6_MY_SIDS", C.tealBg, false],
      ["bgpcfgd", "SRv6 Manager", C.navy, true],
      ["FRR", "staticd · bgpd · zebra", C.navy, true],
      ["fpmsyncd", "RTM_NEWSRV6LOCALSID", C.navy, true],
    ];
    r1.forEach(([a, b, f, d], i) => {
      const x = 0.55 + i * 2.3;
      node(s, { x, y: 1.55, w: 2.0, h: 0.7, title: a, sub: b, fill: f, dark: d, size: 9.5 });
      if (i < 3) k.arrow(s, x + 2.02, 1.9, x + 2.28, 1.9);
    });
    k.arrow(s, 7.45, 2.27, 7.45, 2.83);
    node(s, { x: 6.45, y: 2.85, w: 3.0, h: 0.75, title: "APPL_DB", sub: "SRV6_MY_SID_TABLE\nSRV6_SID_LIST_TABLE · ROUTE_TABLE", fill: C.tealBg, size: 9.5 });
    node(s, { x: 3.45, y: 2.85, w: 2.7, h: 0.75, title: "orchagent", sub: "Srv6Orch · RouteOrch", fill: C.teal, dark: true, size: 9.5 });
    node(s, { x: 0.55, y: 2.85, w: 2.6, h: 0.75, title: "ASIC_DB", sub: "MY_SID_ENTRY · SRV6_SIDLIST\nTUNNEL · NEXT_HOP", fill: C.tealBg, size: 9.5 });
    k.arrow(s, 6.43, 3.225, 6.17, 3.225); k.arrow(s, 3.43, 3.225, 3.17, 3.225);
    k.arrow(s, 2.0, 2.27, 4.0, 2.83, C.muted, 1.0, "dash");
    lbl(s, "直接读 SRV6_MY_SIDS（dscp 模式）", 4.1, 2.45, 2.3);
    k.strip(s, { x: 0.55, y: 3.85, w: 4.35, h: 1.2, size: 8.5, text: [br("两类入口", { bold: true, color: C.tealD }), t("本地 SID 来自 static-sids 或 BGP 分配；头端封装来自 BGP SRv6 VPN 或静态 SRv6 路由，fpmsyncd 写 SID list 和带 segment 的路由。")] });
    k.strip(s, { x: 5.1, y: 3.85, w: 4.35, h: 1.2, size: 8.5, text: [br("本 lab 的差别", { bold: true, color: C.tealD }), t("镜像里没有运行 bgpcfgd，写 CONFIG_DB 后 FRR 不变。实验改用 vtysh 直接配置 FRR，CONFIG_DB 只用来给 Srv6Orch 提供 dscp 模式。")] });
  }

  // 8 TABLES + CHECKS
  {
    const s = k.content("PART B  ·  02  ·  TABLES", "APPL 表格式与 Srv6Orch 的检查");
    tag(s, "来源：srv6orch.cpp doTaskMySidTable() / doTaskSidTable() · lab");
    k.code(s, { x: 0.55, y: 1.45, w: 5.1, h: 2.35, size: 7.5, file: "spine3 APPL_DB（05:06）", src: `
# 本地 SID，key = block:node:func:arg:sid
[[SRV6_MY_SID_TABLE]]:32:16:0:0:fcbb:bbbb:20::
    action   un              # DT 类另有 vrf，X 类另有 adj
# 头端用的 SID 列表，多个 SID 用逗号分隔
[[SRV6_SID_LIST_TABLE]]:seg16
    path     fcbb:bbbb:30:fe00::
# 引用 SID 列表的路由
ROUTE_TABLE:198.51.100.0/24
    segment  seg16
    seg_src  fcbb:bbbb:20::` });
    k.table(s, [
      ["条件", "Srv6Orch 的处理"],
      ["DT 类（DT4/6/46、uDT*、End.T）", "VRF 不存在则等待重试"],
      ["X 类（End.X、uA、DX*、B6*）", "adj 邻居未解析则等待重试"],
      ["uN / uDT46 且 CONFIG 有 dscp 模式", "建 IPinIP 解封隧道，flavor 改为 USD"],
      ["删除仍被 nexthop 引用的 SID list", "返回 need_retry，暂不删除"],
      ["key 长度字段缺失或总和超 128", "Invalid MySID key，丢弃"],
    ], { x: 5.85, y: 1.45, w: 3.6, colW: [1.85, 1.75], rowH: 0.42, fontSize: 7.5, firstColAccent: true });
    k.punch(s, { x: 0.55, y: 4.05, w: 8.9, h: 1.0, label: "SAI 对象", labelW: 1.0, size: 10, italic: false, text: "本地 SID 对应 MY_SID_ENTRY；头端封装对应 SRV6_SIDLIST，加上 TYPE_SRV6 的 TUNNEL（封装源地址）和 SRV6_SIDLIST 类型的 NEXT_HOP，路由再指向这个 NEXT_HOP。" });
  }

  // 9 LAB uN
  {
    const s = k.content("LAB  ·  01  ·  uN SID", "实验一：本地 uN SID 写进芯片");
    tag(s, "spine3 实测 · lab/16-srv6-phase2-spine3.txt");
    k.code(s, { x: 0.55, y: 1.45, w: 4.3, h: 2.4, size: 7.5, file: "spine3 配置（05:04–05:06）", src: `
# CONFIG_DB（键要小写，见第 11 页）
SRV6_MY_LOCATORS|loc1  prefix FCBB:BBBB:20::
SRV6_MY_SIDS|loc1|[[fcbb:bbbb:20::/48]]
    action uN   decap_dscp_mode pipe
# FRR（vtysh）
segment-routing
 srv6
  locators
   locator loc1
    prefix fcbb:bbbb:20::/48 block-len 32 node-len 16
    behavior usid
  static-sids
   sid fcbb:bbbb:20::/48 locator loc1 behavior [[uN]]` });
    k.code(s, { x: 5.05, y: 1.45, w: 4.4, h: 1.15, size: 7.5, file: "内核与 APPL_DB", src: `
fcbb:bbbb:20::/48 encap seg6local action End
    flavors next-csid lblen 32 nflen 16 dev sr0
SRV6_MY_SID_TABLE:32:16:0:0:fcbb:bbbb:20::
    action  [[un]]` });
    k.table(s, [
      ["时间", "sairedis.rec（spine3）"],
      ["28.0817", "c ROUTER_INTERFACE  TYPE_LOOPBACK"],
      ["28.0838", "c TUNNEL  IPINIP · P2MP · DSCP PIPE"],
      ["28.0857", "c TUNNEL_TERM_TABLE_ENTRY  DST = SID"],
      ["28.0873", "c MY_SID_ENTRY  UN · FLAVOR_USD"],
    ], { x: 5.05, y: 2.75, w: 4.4, colW: [0.75, 3.65], rowH: 0.3, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1] });
    s.addText([br("MY_SID_ENTRY 的 TUNNEL_ID 指向这条 IPinIP 隧道，"), t("作为最后一段时直接解封外层 IPv6（USD）")], { x: 5.05, y: 4.3, w: 4.4, h: 0.5, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.strip(s, { x: 0.55, y: 4.0, w: 4.3, h: 1.05, size: 8.5, text: [br("sr0 是临时建的", { bold: true, color: C.tealD }), t("FRR 已分配 SID 却不装进 RIB；建 dummy 口 sr0 后才装入内核并经 FPM 进入 APPL_DB。实验结束已删除。")] });
  }

  // 10 LAB H.ENCAPS
  {
    const s = k.content("LAB  ·  02  ·  H.ENCAPS", "实验二：一条走 SRv6 封装的路由");
    tag(s, "spine3 实测 · 用 swssconfig 写 APPL_DB，未打流");
    k.code(s, { x: 0.55, y: 1.45, w: 4.3, h: 1.6, size: 7.5, file: "spine3$ swssconfig /tmp/srv6_16.json（05:06:32）", src: `
[ { "SRV6_SID_LIST_TABLE:seg16":
      { "path": "fcbb:bbbb:30:fe00::" }, "OP": "SET" },
  { "ROUTE_TABLE:198.51.100.0/24":
      { "segment": "seg16",
        "seg_src": "fcbb:bbbb:20::" }, "OP": "SET" } ]` });
    node(s, { x: 5.05, y: 1.5, w: 1.9, h: 0.65, title: "ROUTE_ENTRY", sub: "198.51.100.0/24", size: 9 });
    node(s, { x: 7.35, y: 1.5, w: 2.1, h: 0.65, title: "NEXT_HOP", sub: "TYPE_SRV6_SIDLIST", fill: C.navy, dark: true, size: 9 });
    node(s, { x: 5.05, y: 2.5, w: 2.1, h: 0.65, title: "SRV6_SIDLIST", sub: "fcbb:bbbb:30:fe00::\nENCAPS_RED", fill: C.tealBg, size: 9 });
    node(s, { x: 7.35, y: 2.5, w: 2.1, h: 0.65, title: "TUNNEL", sub: "TYPE_SRV6\nsrc fcbb:bbbb:20::", fill: C.tealBg, size: 9 });
    k.arrow(s, 6.95, 1.825, 7.33, 1.825);
    k.arrow(s, 7.8, 2.17, 6.6, 2.48); k.arrow(s, 8.4, 2.17, 8.4, 2.48);
    k.table(s, [
      ["时间", "sairedis.rec（spine3）"],
      ["32.1294", "c SRV6_SIDLIST  SEGMENT_LIST=1:fcbb:bbbb:30:fe00::"],
      ["32.1324", "c TUNNEL  TYPE_SRV6  ENCAP_SRC_IP=fcbb:bbbb:20::"],
      ["32.1344", "c NEXT_HOP  SRV6_SIDLIST_ID + TUNNEL_ID"],
      ["32.1362", "C ROUTE_ENTRY（bulk）NEXT_HOP_ID=…605"],
    ], { x: 0.55, y: 3.3, w: 5.6, colW: [0.75, 4.85], rowH: 0.34, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1] });
    k.strip(s, { x: 6.35, y: 3.3, w: 3.1, h: 1.75, size: 8.5, text: [br("拆除顺序", { bold: true, color: C.tealD }), t("先删路由，NEXT_HOP 与 SRV6 隧道随之删除；再删 SID list。反过来删时 SID list 仍被引用，Srv6Orch 会返回 need_retry。")] });
  }

  // 11 LAB PITFALLS
  {
    const s = k.content("LAB  ·  03  ·  PITFALLS", "实验中踩到的坑与典型问题");
    tag(s, "lab 标注为实测，其余取自 srv6orch.cpp 日志字符串");
    k.table(s, [
      ["现象", "原因", "怎么查 / 怎么办"],
      ["写了 CONFIG_DB，FRR 没有 locator", "bgpcfgd 的 SRv6 Manager 没运行（lab）", "show segment-routing srv6 locator"],
      ["SID 已分配，但不在 RIB", "staticd 安装 SID 需要 sr0 设备（lab）", "show segment-routing srv6 sid"],
      ["MY_SID_ENTRY 没有 TUNNEL_ID", "CONFIG 键写成大写，与小写前缀不匹配（lab）", "SRV6_MY_SIDS 键用小写"],
      ["uDT46（vrf default）没下发", "FRR 有 SID，内核与 APPL 都没有（lab，未深究）", "ip -6 route show table all"],
      ["MY_SID 一直等待", "DT 类缺 VRF，或 X 类 adj 邻居未解析", "Missing VRF / Missing adjacency"],
      ["SID list 删不掉", "仍被 SRv6 nexthop 引用", "先删引用它的路由"],
      ["key 被丢弃", "长度字段缺失，或总长超过 128 bit", "Invalid MySID key"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.5, 3.6, 2.8], rowH: 0.42, fontSize: 8, firstColAccent: true, monoCols: [2] });
  }

  // 12 DIVIDER C
  k.divider("div_core.jpg", "PART C  ·  DASH", "DASH 与 SmartSwitch", "SDN 流水线下沉到 DPU");

  // 13 SMARTSWITCH
  {
    const s = k.content("PART C  ·  01  ·  SMARTSWITCH", "SmartSwitch：NPU 管转发，DPU 管策略");
    tag(s, "来源：dash-sonic-hld.md · smart-switch-database-design.md");
    k.table(s, [
      ["名词", "含义"],
      ["SmartSwitch", "一台交换机里装多块 DPU；NPU 转发，DPU 执行 SDN 策略"],
      ["DPU", "运行 SONiC（switch_type = dpu）的可编程网卡芯片"],
      ["ENI", "一块虚拟机网卡，按 MAC 识别，策略都挂在它上面"],
      ["VNET", "租户虚拟网络，带 VNI；CA 与 PA 的对应记在 VNET_MAPPING"],
      ["CA / PA", "租户地址（overlay）与物理地址（underlay）"],
    ], { x: 0.55, y: 1.45, w: 4.3, colW: [1.1, 3.2], rowH: 0.5, fontSize: 8, firstColAccent: true });
    k.rect(s, { x: 5.05, y: 1.45, w: 4.4, h: 1.5, fill: C.white, line: C.line });
    s.addText("NPU（交换机上的主 SONiC）", { x: 5.15, y: 1.5, w: 4.2, h: 0.22, fontFace: B, fontSize: 8, bold: true, color: C.tealD, margin: 0 });
    node(s, { x: 5.2, y: 1.85, w: 1.85, h: 0.75, title: "gNMI", sub: "SDN 控制器入口", fill: C.navy, dark: true, size: 9.5 });
    node(s, { x: 7.45, y: 1.85, w: 1.85, h: 0.75, title: "DPU_APPL_DB", sub: "每块 DPU 一个", fill: C.tealBg, size: 9 });
    k.arrow(s, 7.07, 2.225, 7.43, 2.225, C.muted, 1.25, "dash");
    lbl(s, "备份", 7.0, 1.95, 0.5, "center");
    k.rect(s, { x: 5.05, y: 3.35, w: 4.4, h: 1.7, fill: C.white, line: C.line });
    s.addText("DPU（SONiC，switch_type = dpu）", { x: 6.4, y: 3.4, w: 3.0, h: 0.22, fontFace: B, fontSize: 8, bold: true, color: C.tealD, margin: 0 });
    node(s, { x: 5.2, y: 3.75, w: 1.85, h: 0.75, title: "swss", sub: "DpuOrchDaemon", fill: C.teal, dark: true, size: 9.5 });
    node(s, { x: 7.45, y: 3.75, w: 1.85, h: 0.75, title: "syncd", sub: "SAI DASH", fill: C.navy, dark: true, size: 9.5 });
    k.arrow(s, 6.125, 2.62, 6.125, 3.73, C.teal, 2);
    lbl(s, "ZMQ", 6.2, 3.0, 0.6);
    k.arrow(s, 7.07, 4.125, 7.43, 4.125);
    s.addText("下发结果写回 DPU_APPL_STATE_DB", { x: 5.15, y: 4.6, w: 4.2, h: 0.3, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    s.addText("DPU_APPL_DB 位于 NPU，绑定 midplane 地址 169.254.200.254，端口 6381 + DPU ID", { x: 0.55, y: 4.55, w: 4.3, h: 0.5, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 14 PIPELINES
  {
    const s = k.content("PART C  ·  02  ·  PIPELINE", "出方向与入方向流水线");
    tag(s, "来源：dash-sonic-hld.md 2.1 / 2.2 · test_dash_vnet.py · 未复现");
    const rows = [
      ["Outbound（VM 发出）", ["VNI 是保留值，判为出方向", "内层源 MAC 找到 ENI", "三级 ACL：VNIC、Subnet、VNET", "按内层目的 IP 做 LPM", "查 CA-PA 映射并封装", "更新连接跟踪", "underlay 路由"]],
      ["Inbound（发往 VM）", ["VNI 不是保留值，判为入方向", "内层目的 MAC 找到 ENI", "VNI 与源 PA 匹配 routing rule，得到 VNET", "校验源 PA，再解封", "三级 ACL", "更新连接跟踪", "underlay 路由"]],
    ];
    rows.forEach(([name, steps], r) => {
      const y = 1.5 + r * 1.45;
      s.addText(name, { x: 0.55, y, w: 4, h: 0.25, fontFace: B, fontSize: 9.5, bold: true, color: C.tealD, margin: 0 });
      steps.forEach((st, i) => {
        const x = 0.55 + i * 1.28;
        k.box(s, { x, y: y + 0.3, w: 1.16, h: 0.85, fill: i === 3 ? C.navy : C.white, line: i === 3 ? null : C.line, text: [br(String(i + 1), { bold: true, fontSize: 9, color: i === 3 ? C.tealL : C.tealD, fontFace: H }), t(st, { fontSize: 7.5, color: i === 3 ? C.white : C.ink })] });
        if (i < 6) k.arrow(s, x + 1.17, y + 0.725, x + 1.27, y + 0.725, C.teal, 1);
      });
    });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 8.5, text: [t("对应的 SAI DASH 对象：", { bold: true, color: C.tealD }), t("DIRECTION_LOOKUP、ENI_ETHER_ADDRESS_MAP、OUTBOUND_ROUTING、OUTBOUND_CA_TO_PA、INBOUND_ROUTING、PA_VALIDATION 等。")] });
  }

  // 15 DASH ORCHS
  {
    const s = k.content("PART C  ·  03  ·  ORCHAGENT", "sonic-swss 里的 DASH：一族 Dash*Orch");
    tag(s, "来源：orchagent/dash/ · orchdaemon.cpp DpuOrchDaemon::init()");
    k.table(s, [
      ["Orch", "订阅的 DASH 表（DPU_APPL_DB）"],
      ["DashOrch", "APPLIANCE · ROUTING_TYPE · ENI · ENI_ROUTE · QOS"],
      ["DashVnetOrch", "VNET · VNET_MAPPING"],
      ["DashRouteOrch", "ROUTE · ROUTE_RULE · ROUTE_GROUP"],
      ["DashAclOrch", "PREFIX_TAG · ACL_IN · ACL_OUT · ACL_GROUP · ACL_RULE"],
      ["DashTunnelOrch", "TUNNEL"],
      ["其余", "DashMeterOrch · DashHaOrch · DashPortMapOrch · DashHaFlowOrch"],
    ], { x: 0.55, y: 1.45, w: 5.3, colW: [1.4, 3.9], rowH: 0.4, fontSize: 8, firstColAccent: true, monoCols: [1] });
    k.code(s, { x: 6.05, y: 1.45, w: 3.4, h: 2.8, size: 7.5, file: "main.cpp · dash/taskworker.h", src: `
if (gMySwitchType == "dpu")
{
    orchDaemon = make_shared<
        [[DpuOrchDaemon]]>(...);
}
// 每张 DASH 表只有一个字段
#define PbIdentifier "pb"
auto pb = fvsGetValue(data,
                      PbIdentifier);
msg.[[ParseFromString]](*pb);` });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 8.5, text: [t("ZMQ：", { bold: true, color: C.tealD }), t("dash zmq 特性开启（缺省）时，DpuOrchDaemon 把 ZmqServer 交给每个 Dash*Orch，gNMI 经 ZMQ 直接推给 orchagent。")] });
  }

  // 16 CAVEATS
  {
    const s = k.content("PART C  ·  04  ·  CAVEATS", "哪些还在演进，用之前要知道");
    tag(s, "来源：dash-sonic-hld.md · dash-sonic-kvm.md · lab 只读核对");
    k.table(s, [
      ["注意点", "说明"],
      ["只在 DPU 上跑", "gMySwitchType 为 dpu 才创建 DpuOrchDaemon；lab 的 spine3 是 switch，没有任何 DASH 表"],
      ["APPL 表读不懂", "值是 protobuf 二进制（字段 pb），需要 HLD 提到的增强 CLI 才能转成文本"],
      ["DPU_APPL_DB 只是备份", "ZMQ 通道下 gNMI 异步写一份备份；手工写 redis 能否生效未验证"],
      ["虚拟 DPU 是 POC", "dash-sonic-kvm 用 BMv2 + VPP 做数据面，用于开发联调，不代表性能"],
      ["接口仍在变", "ROUTING APPLIANCE 表已废弃，改用 DASH_TUNNEL；ROUTE 的 underlay_dip 标注 Not supported yet"],
      ["顺序由控制器负责", "ENI 先 admin down，配置全部下发后再置为 up（HLD 1.6）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.9, 7.0], rowH: 0.48, fontSize: 8.5, firstColAccent: true });
  }

  // 17 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  CHEAT SHEET", "速查与回顾", "命令、拆除顺序，以及整个系列");

  // 18 CHEAT SHEET
  {
    const s = k.content("CHEAT SHEET  ·  01", "命令速查与拆除顺序");
    tag(s, "SRv6 命令均在 spine3 上用过；DASH 一行取自 HLD");
    k.table(s, [
      ["想看", "命令"],
      ["locator 与 SID", "show segment-routing srv6 locator · show segment-routing srv6 sid"],
      ["内核 seg6local", "ip -6 route show table all | grep seg6"],
      ["APPL 表", "redis-cli -n 0 keys 'SRV6*'"],
      ["SAI 对象", "redis-cli -n 1 keys '*MY_SID*' · keys '*SRV6*'"],
      ["隧道", "redis-cli -n 1 keys '*SAI_OBJECT_TYPE_TUNNEL*'"],
      ["DPU 的 DASH 表", "redis-cli -h 169.254.200.254 -p <6381 + DPU ID>"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [1.35, 4.25], rowH: 0.42, fontSize: 8, firstColAccent: true, monoCols: [1] });
    k.rows(s, [
      ["SRv6 路由", "NEXT_HOP 与隧道随之删除"],
      ["SID list", "不再被引用后才能删"],
      ["static-sids 与 locator", "MY_SID 与解封隧道删除"],
      ["CONFIG 键与 sr0", "最后清理"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.66, gap: 0.08, hot: [0], titleSize: 9, bodySize: 8.5 });
    s.addText("lab 恢复后两台 spine 的 CONFIG_DB、FRR 配置、链路与 ASIC 对象计数都与实验前一致，BGP 均为 4/4 Established", { x: 0.55, y: 4.55, w: 8.9, h: 0.45, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 19 TAKEAWAYS
  k.takeaways([
    ["SID 就是指令", "locator 把包带到节点，function 决定节点做什么；uSID 把多段压进一个地址。"],
    ["两张 APPL 表", "SRV6_MY_SID_TABLE 管本地 SID；SRV6_SID_LIST_TABLE 加带 segment 的路由管头端封装。"],
    ["四类 SAI 对象", "MY_SID_ENTRY、SRV6_SIDLIST、SRV6 隧道，和 SRV6_SIDLIST 类型的 NEXT_HOP。"],
    ["细节会咬人", "CONFIG 键的大小写、sr0 设备、bgpcfgd 是否在跑，都在 lab 中遇到。"],
    ["DASH 跑在 DPU", "gNMI 经 ZMQ 下发 protobuf，DpuOrchDaemon 的 Dash*Orch 调 SAI DASH。"],
  ]);

  // 20 Q&A — series recap
  k.qa("cover_srv6.jpg", "系列回顾", "00 – 16 全部完结", "阅读顺序：00 → 01 → 02 → orchagent 培训 → 03 → 04 → 05 → … → 16。先建立全局，再进入 orchagent 和各个特性。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
