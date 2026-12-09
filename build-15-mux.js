const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "15-DualToR-MUX-Training.pptx");
const k = createKit({ title: "Dual-ToR / MUX Training", foot: "Dual-ToR / MUX  —  Training" });
const { pres } = k;

// two-line box: bold title + small mono subtitle
function node(s, { x, y, w, h, title, sub, fill = C.white, dark = false, size = 10, subSize = 7.5 }) {
  k.box(s, {
    x, y, w, h, fill, line: dark ? null : C.line,
    text: [br(title, { bold: true, fontSize: size, color: dark ? C.white : C.ink, fontFace: B }), t(sub || "", { fontSize: subSize, fontFace: M, color: dark ? C.tealL : C.tealD })],
  });
}

// source tag on the eyebrow line: this deck is not reproduced in the lab
function tag(s, text) {
  s.addText(text, { x: 5.2, y: 0.41, w: 4.25, h: 0.24, fontFace: B, fontSize: 7.5, italic: true, color: C.muted, align: "right", margin: 0 });
}

const lbl = (s, text, x, y, w, align = "left") =>
  s.addText(text, { x, y, w, h: 0.22, fontFace: M, fontSize: 7, color: C.muted, align, margin: 0 });

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_mux.jpg", eyebrow: "SONiC TRAINING  ·  FEATURE 15", title: "Dual-ToR / MUX", sub: "一台服务器接两台 ToR，任何一台倒下都不断网",
    quote: [t("linkmgrd 决定"), t("谁是 active", { bold: true, color: C.tealL }), t("；MuxOrch 让 standby 侧把流量"), t("送进隧道", { bold: true, color: C.tealL }), t("。")],
    tags: "Y-cable  ·  linkmgrd  ·  ycabled  ·  MUX_CABLE  ·  MuxOrch  ·  MuxCableOrch  ·  IPinIP",
    note: "Dual-ToR 无法在本 lab 的 docker-sonic-vs 上复现：内容取自 sonic-swss 源码与 SONiC HLD",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "为什么要双 ToR", "Y-cable 拓扑\nactive-standby 与 active-active", "P3 – P5", "LuNetwork"],
    ["B", "控制面闭环", "linkmgrd、ycabled、orchagent\n与 MUX 相关的 DB 表", "P6 – P9", "LuRefreshCw"],
    ["C", "MuxOrch 内部", "隧道、状态机、standby 时\n邻居与路由怎么变", "P10 – P15", "LuCpu"],
    ["D", "排障与速查", "典型问题、命令速查、\n切换时看哪几张表", "P16 – P18", "LuWrench"],
  ], "本讲依据 sonic-swss 源码（e1aa62a5）、tests/test_mux.py 与 doc/dualtor 下的 HLD，每页右上角标注来源；lab 中只做了只读核对。", 2);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  WHY DUAL-ToR", "为什么要双 ToR", "一个网卡口、两台交换机、同一个网关");

  // 4 TOPOLOGY
  {
    const s = k.content("PART A  ·  01  ·  TOPOLOGY", "单网卡服务器如何同时接两台 ToR");
    tag(s, "来源：dualtor_active_standby_hld.md · 示意图");
    node(s, { x: 1.35, y: 1.5, w: 2.5, h: 0.55, title: "T1（上联层）", sub: "ECMP 到两台 ToR", dark: true, fill: C.navy });
    node(s, { x: 0.6, y: 2.45, w: 1.6, h: 0.65, title: "ToR A", sub: "active", fill: C.tealBg });
    node(s, { x: 3.0, y: 2.45, w: 1.6, h: 0.65, title: "ToR B", sub: "standby" });
    k.line(s, 2.2, 2.05, 1.4, 2.45, C.tealD, 1.25);
    k.line(s, 3.0, 2.05, 3.8, 2.45, C.tealD, 1.25);
    k.arrow(s, 3.0, 2.95, 2.22, 2.95, C.tealD, 1.25, "dash");
    lbl(s, "IPinIP", 2.2, 2.68, 0.8, "center");
    node(s, { x: 1.85, y: 3.5, w: 1.5, h: 0.5, title: "Y-cable", sub: "内置 MUX", dark: true, fill: C.teal, size: 9.5 });
    k.line(s, 1.4, 3.1, 2.2, 3.5, C.teal, 2.5);
    k.line(s, 3.8, 3.1, 3.0, 3.5, "94A3B8", 1.25, "dash");
    node(s, { x: 1.85, y: 4.4, w: 1.5, h: 0.6, title: "Server", sub: "单 NIC 口" });
    k.line(s, 2.6, 4.0, 2.6, 4.4, C.teal, 2.5);
    k.rows(s, [
      ["同一个身份", "两台 ToR 共用 VLAN、网关 IP 和虚拟 MAC，向 T1 通告同一网段。"],
      ["上行复制，下行二选一", "NIC 发出的帧经 Y-cable 同时到两台 ToR；下行只有 active 一路接通。"],
      ["standby 不丢下行", "T1 把流量 ECMP 到 standby ToR 时，它经 IPinIP 隧道把包转给 active ToR。"],
    ], { x: 4.9, y: 1.5, w: 4.55, rowH: 0.8, gap: 0.1, hot: [2], titleSize: 10.5, bodySize: 8.5 });
    k.punch(s, { x: 4.9, y: 4.3, w: 4.55, h: 0.75, label: "目的", labelW: 0.6, size: 11, text: "任何一台 ToR 故障或升级，服务器都不断网。" });
  }

  // 5 TWO MODES
  {
    const s = k.content("PART A  ·  02  ·  TWO MODES", "active-standby 与 active-active");
    tag(s, "来源：active_active_hld.md 3.1.4 · muxorch.cpp");
    k.table(s, [
      ["", "active-standby", "active-active"],
      ["线缆", "smart Y-cable，内置 MUX 芯片", "两根普通 DAC，NIC 有两个口"],
      ["上行", "复制到两台 ToR", "NIC 按五元组只发给一边"],
      ["下行", "只有 active 一路能到 NIC", "两台 ToR 都能直接下发"],
      ["带宽", "最多 1 条链路", "最多 2 条链路"],
      ["线缆控制", "ycabled 经 I2C 拨动 MUX", "ycabled 经 gRPC 设置 NIC 转发状态"],
      ["standby 侧 drop ACL", "安装，丢弃复制来的那份上行", "跳过（cable_type 为 ACTIVE_ACTIVE）"],
      ["MUX_CABLE 配置", "cable_type 缺省即为此模式", "cable_type = active-active"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.0, 3.45, 3.45], rowH: 0.36, fontSize: 8.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9.5, text: [t("两种模式相同的部分：", { bold: true, color: C.tealD }), t("服务器只有一个 IP 和 MAC；standby 侧收到的下行都走 IPinIP 隧道；两台 T0 向 T1 通告同一组路由。")] });
  }

  // 6 DIVIDER B
  k.divider("div_loop.jpg", "PART B  ·  CONTROL PLANE", "三个进程一个闭环", "linkmgrd 决策，orchagent 执行，ycabled 拨线");

  // 7 STATE LOOP
  {
    const s = k.content("PART B  ·  01  ·  STATE LOOP", "状态闭环：谁写哪张表");
    tag(s, "来源：muxorch.cpp · dualtor_active_standby_hld.md");
    k.rect(s, { x: 0.55, y: 1.5, w: 1.45, h: 2.45, fill: C.navy, line: null });
    s.addText([br("linkmgrd", { bold: true, fontSize: 11, color: C.white, fontFace: B }), t("mux 容器\nsonic-linkmgrd", { fontSize: 7.5, fontFace: M, color: C.tealL })],
      { x: 0.55, y: 1.5, w: 1.45, h: 2.45, align: "center", valign: "middle", margin: 0 });
    k.rect(s, { x: 8.0, y: 1.5, w: 1.45, h: 2.45, fill: C.navy, line: null });
    s.addText([br("ycabled", { bold: true, fontSize: 11, color: C.white, fontFace: B }), t("pmon 容器\nI2C / gRPC", { fontSize: 7.5, fontFace: M, color: C.tealL })],
      { x: 8.0, y: 1.5, w: 1.45, h: 2.45, align: "center", valign: "middle", margin: 0 });
    node(s, { x: 2.3, y: 1.6, w: 1.75, h: 0.75, title: "APPL_DB", sub: "MUX_CABLE_TABLE\nstate: active", fill: C.tealBg, size: 9 });
    node(s, { x: 4.35, y: 1.6, w: 1.4, h: 0.75, title: "MuxCableOrch", sub: "setState()", dark: true, fill: C.teal, size: 9 });
    node(s, { x: 6.05, y: 1.6, w: 1.65, h: 0.75, title: "APPL_DB", sub: "HW_MUX_CABLE_TABLE\nstate: active", fill: C.tealBg, size: 9 });
    node(s, { x: 6.05, y: 3.1, w: 1.65, h: 0.75, title: "STATE_DB", sub: "HW_MUX_CABLE_TABLE\n硬件实际状态", fill: C.tealBg, size: 9 });
    node(s, { x: 4.35, y: 3.1, w: 1.4, h: 0.75, title: "MuxStateOrch", sub: "比较两者", dark: true, fill: C.teal, size: 9 });
    node(s, { x: 2.3, y: 3.1, w: 1.75, h: 0.75, title: "STATE_DB", sub: "MUX_CABLE_TABLE\nactive / unknown", fill: C.tealBg, size: 9 });
    k.arrow(s, 2.0, 1.975, 2.28, 1.975); k.arrow(s, 4.05, 1.975, 4.33, 1.975);
    k.arrow(s, 5.75, 1.975, 6.03, 1.975); k.arrow(s, 7.7, 1.975, 7.98, 1.975);
    k.arrow(s, 7.98, 3.475, 7.72, 3.475); k.arrow(s, 6.03, 3.475, 5.77, 3.475);
    k.arrow(s, 4.33, 3.475, 4.07, 3.475); k.arrow(s, 2.28, 3.475, 2.02, 3.475);
    lbl(s, "1 决定", 2.0, 2.4, 1.0); lbl(s, "2 改转发后写", 4.35, 2.4, 1.5); lbl(s, "3 拨线缆", 6.9, 2.4, 1.0);
    lbl(s, "4 回报", 6.9, 2.85, 1.0); lbl(s, "5 写结果", 2.0, 2.85, 1.0);
    k.strip(s, { x: 0.55, y: 4.15, w: 8.9, h: 0.9, size: 9, text: [br("先软件，后硬件", { bold: true, color: C.tealD }), t("MuxCableOrch 先在芯片里改好路由、邻居和 ACL，最后才写 HW_MUX_CABLE_TABLE 让 ycabled 拨线缆。MuxStateOrch 收到回报后比较两边：一致写原值，不一致写 unknown，切换失败过则写 error。")] });
  }

  // 8 CONFIG TABLES
  {
    const s = k.content("PART B  ·  02  ·  CONFIG_DB", "配置：三张表缺一不可");
    tag(s, "来源：tests/test_mux.py · muxorch.cpp handleMuxCfg()");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 2.45, size: 7.5, file: "CONFIG_DB（取自 test_mux.py 的测试配置）", src: `
"TUNNEL|[[MuxTunnel0]]": {
    "tunnel_type": "IPINIP",
    "dst_ip": "10.1.0.32",        // 本机 loopback，解封地址
    "src_ip": "10.1.0.33",
    "dscp_mode": "pipe", "ecn_mode": "standard", "ttl_mode": "pipe" },
"[[PEER_SWITCH]]|peer_switch_hostname": {
    "address_ipv4": "10.1.0.33" },  // 对端 ToR 的 loopback
"[[MUX_CABLE]]|Ethernet0": {
    "server_ipv4": "192.168.0.100/32",
    "server_ipv6": "fc02:1000::100/128",
    "soc_ipv4":    "192.168.0.103/32",
    "cable_type":  "active-active" }` });
    k.table(s, [
      ["MUX_CABLE 字段", "作用"],
      ["state", "auto / manual / active / standby，由 linkmgrd 读取"],
      ["server_ipv4/6", "该口下服务器的地址，邻居据此归到这个 mux 口"],
      ["soc_ipv4/6", "NIC 自身地址（active-active），加入 skip 列表"],
      ["cable_type", "缺省 active-standby，或 active-active"],
      ["neighbor_mode", "缺省 host-route，或 prefix-route"],
    ], { x: 6.15, y: 1.45, w: 3.3, colW: [1.15, 2.15], rowH: 0.4, fontSize: 7.5, firstColAccent: true, monoCols: [0] });
    k.punch(s, { x: 0.55, y: 4.1, w: 8.9, h: 0.95, label: "依赖顺序", labelW: 1.0, size: 10, italic: false, text: "MuxTunnel0 先建出解封隧道，PEER_SWITCH 才能建封装隧道；PEER_SWITCH 到达前 MUX_CABLE 一直重试。整套服务由 DEVICE_METADATA 的 subtype = DualToR 启用（HLD）。" });
  }

  // 9 LINKMGRD
  {
    const s = k.content("PART B  ·  03  ·  LINKMGRD", "linkmgrd：用心跳决定谁是 active");
    tag(s, "来源：dualtor_active_standby_hld.md 6.1 · 未在 lab 复现");
    k.rows(s, [
      ["LinkProber", "按 ToR 自身 ID 发 ICMP 心跳。收到自己的回包记 Active，收到对端的记 Standby，都收不到记 Unknown。"],
      ["LinkState", "端口链路 up / down。"],
      ["MuxState", "orchagent 写在 STATE MUX_CABLE_TABLE 里的当前状态。"],
    ], { x: 0.55, y: 1.5, w: 4.3, rowH: 0.78, gap: 0.08, titleSize: 10, bodySize: 8.5 });
    s.addText("LinkUp 时的决策表（节选）", { x: 5.05, y: 1.45, w: 4.4, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, margin: 0 });
    k.table(s, [
      ["Mux \\ Prober", "Active", "Standby", "Unknown"],
      ["Active", "正常，不动作", "CHECK，进入 MuxWait", "CHECK，进入 LinkWait 并暂停心跳"],
      ["Standby", "CHECK，进入 MuxWait", "正常，不动作", "SWITCH，接管线缆"],
      ["MuxFailure", "线缆故障", "线缆故障", "线缆故障"],
    ], { x: 5.05, y: 1.75, w: 4.4, colW: [0.95, 1.0, 1.1, 1.35], rowH: 0.52, fontSize: 7.5, firstColAccent: true });
    k.punch(s, { x: 0.55, y: 4.25, w: 8.9, h: 0.8, label: "关键约定", labelW: 1.0, size: 10.5, italic: false, text: "从 standby 切到 active 只由 standby ToR 发起，避免两台 ToR 同时去拨线缆。" });
  }

  // 10 DIVIDER C
  k.divider("div_core.jpg", "PART C  ·  ORCHAGENT", "MuxOrch 内部", "隧道、状态机、邻居与路由、ACL");

  // 11 ORCH FAMILY
  {
    const s = k.content("PART C  ·  01  ·  ORCHS", "四个 Orch，各管一张表");
    tag(s, "来源：orchdaemon.cpp · muxorch.cpp · tunneldecaporch.cpp");
    k.table(s, [
      ["Orch", "订阅的表", "职责"],
      ["TunnelDecapOrch", "APPL TUNNEL_DECAP_TABLE", "建 MuxTunnel0 的解封隧道与 TERM 条目（tunnelmgrd 写入）"],
      ["MuxOrch", "CONFIG MUX_CABLE · PEER_SWITCH", "建 MuxCable 对象，以及到对端 ToR 的 IPinIP 封装隧道"],
      ["MuxCableOrch", "APPL MUX_CABLE_TABLE", "调用 setState；写 HW_MUX_CABLE_TABLE、TUNNEL_ROUTE_TABLE"],
      ["MuxStateOrch", "STATE HW_MUX_CABLE_TABLE", "比较硬件与软件状态，写 STATE MUX_CABLE_TABLE"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.55, 2.65, 4.7], rowH: 0.42, fontSize: 8, firstColAccent: true, monoCols: [1] });
    k.code(s, { x: 0.55, y: 3.75, w: 5.6, h: 1.3, size: 7.5, file: "orchagent/orchdaemon.cpp  OrchDaemon::init()", src: `
gMuxOrch = new [[MuxOrch]](m_configDb, mux_tables, gTunneldecapOrch,
                       gNeighOrch, gFdbOrch);
MuxCableOrch *mux_cb_orch = new [[MuxCableOrch]](m_applDb, m_stateDb,
                                            APP_MUX_CABLE_TABLE_NAME);
MuxStateOrch *mux_st_orch = new [[MuxStateOrch]](m_stateDb,
                                            STATE_HW_MUX_CABLE_TABLE_NAME);` });
    k.strip(s, { x: 6.35, y: 3.75, w: 3.1, h: 1.3, size: 8.5, text: [br("新口默认 standby", { bold: true, color: C.tealD }), t("每个 mux 口一个 MuxCable 对象。非 warm boot 时构造函数直接调用 stateStandby()。")] });
  }

  // 12 TUNNELS
  {
    const s = k.content("PART C  ·  02  ·  TUNNELS", "两条隧道：先解封，再封装，最后 mux 口");
    tag(s, "来源：muxorch.cpp handlePeerSwitch() / create_tunnel()");
    const steps = [
      ["TUNNEL|MuxTunnel0", "TunnelDecapOrch", "解封隧道 + TERM\ndst = 本机 loopback"],
      ["PEER_SWITCH", "MuxOrch", "封装隧道 IPINIP · P2P\nsrc 本机，dst 对端"],
      ["MUX_CABLE|EthernetX", "MuxOrch", "new MuxCable\n进入 standby"],
    ];
    steps.forEach(([a, b, c], i) => {
      const x = 0.55 + i * 3.05;
      node(s, { x, y: 1.5, w: 2.75, h: 0.95, title: a, sub: b + "\n" + c, fill: i === 1 ? C.navy : C.white, dark: i === 1, size: 9.5, subSize: 7.5 });
      if (i < 2) k.arrow(s, x + 2.77, 1.975, x + 3.03, 1.975);
    });
    k.code(s, { x: 0.55, y: 2.65, w: 5.4, h: 2.4, size: 7.5, file: "muxorch.cpp  MuxOrch::handlePeerSwitch()（节选）", src: `
IpAddresses dst_ips = decap_orch_->getDstIpAddresses(MUX_TUNNEL);
if (!dst_ips.getSize())
{
    SWSS_LOG_INFO("Mux tunnel not yet created for '%s' ...");
    return false;                              // 等 MuxTunnel0
}
const IpAddress& dst_ip = *dst_ips.getIpAddresses().begin();
string dscp_mode_name = decap_orch_->getDscpMode(MUX_TUNNEL);
...
mux_tunnel_id_ = [[create_tunnel]](&peer_ip, &dst_ip, ...);
//                            封装 dst      封装 src` });
    k.table(s, [
      ["SAI_TUNNEL_ATTR_*", "值"],
      ["TYPE", "IPINIP"],
      ["PEER_MODE", "P2P"],
      ["OVERLAY_INTERFACE", "LOOPBACK 类型 RIF"],
      ["ENCAP / DECAP_TTL_MODE", "PIPE_MODEL"],
      ["DSCP / ECN", "取自 MuxTunnel0"],
    ], { x: 6.15, y: 2.65, w: 3.3, colW: [1.65, 1.65], rowH: 0.34, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1] });
    s.addText("复用解封隧道的参数，保证两个方向的 QoS 行为一致", { x: 6.15, y: 4.75, w: 3.3, h: 0.3, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
  }

  // 13 STATE MACHINE
  {
    const s = k.content("PART C  ·  03  ·  STATE MACHINE", "MuxCable 状态机：四种转换四个 handler");
    tag(s, "来源：muxorch.cpp MuxCable::setState()");
    node(s, { x: 0.6, y: 2.55, w: 1.2, h: 0.6, title: "INIT", sub: "warm boot", size: 10 });
    node(s, { x: 3.2, y: 1.55, w: 1.5, h: 0.6, title: "ACTIVE", sub: "直接转发", fill: C.teal, dark: true, size: 10 });
    node(s, { x: 3.2, y: 3.55, w: 1.5, h: 0.6, title: "STANDBY", sub: "走隧道", fill: C.navy, dark: true, size: 10 });
    k.arrow(s, 1.8, 2.7, 3.18, 1.9); k.arrow(s, 1.8, 3.0, 3.18, 3.8);
    k.arrow(s, 3.6, 2.17, 3.6, 3.53, C.tealD, 1.5); k.arrow(s, 4.3, 3.53, 4.3, 2.17, C.tealD, 1.5);
    lbl(s, "stateInitActive", 1.2, 1.95, 1.4, "center");
    lbl(s, "stateStandby", 1.2, 3.55, 1.3, "center");
    lbl(s, "stateStandby", 2.4, 2.75, 1.15, "right");
    lbl(s, "stateActive", 4.38, 2.75, 1.0);
    s.addText("unknown 按 standby 处理；PENDING / FAILED 不在转换表里", { x: 0.55, y: 4.4, w: 4.6, h: 0.5, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.rows(s, [
      ["查转换表", "没有这对新旧状态时：相同则打印 Maintaining，不同则报 ERR；两种情况都照写 HW 表。"],
      ["记开始时间", "STATE MUX_METRICS_TABLE 写入 orch_switch_<state>_start。"],
      ["执行 handler", "失败则恢复 state_ 并 throw，MuxCableOrch 捕获后调用 rollbackStateChange()。"],
      ["收尾", "写 _end 时间戳，再把新状态写入 APPL HW_MUX_CABLE_TABLE。"],
    ], { x: 5.4, y: 1.45, w: 4.05, rowH: 0.8, gap: 0.07, hot: [2], titleSize: 9.5, bodySize: 8 });
  }

  // 14 STANDBY EFFECTS
  {
    const s = k.content("PART C  ·  04  ·  STANDBY", "切到 standby 时，芯片里变了什么");
    tag(s, "来源：muxorch.cpp stateStandby() / MuxNbrHandler");
    k.table(s, [
      ["对象", "active", "standby"],
      ["服务器的 NEIGHBOR_ENTRY", "在芯片中，直接下发", "disableNeighbors() 移出芯片"],
      ["服务器 /32 或 /128 路由", "没有，靠邻居转发", "新建，下一跳为到对端的隧道 NH"],
      ["以该邻居为下一跳的路由", "下一跳是邻居", "改指隧道 NH，ECMP 成员同步替换"],
      ["ingress drop ACL", "没有", "绑定到该口（仅 active-standby）"],
      ["内核路由", "没有", "TUNNEL_ROUTE_TABLE，tunnelmgrd 加到隧道口"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.5, 2.6, 3.8], rowH: 0.42, fontSize: 8.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.1, w: 4.35, h: 0.95, size: 8.5, text: [br("顺序", { bold: true, color: C.tealD }), t("stateStandby 先改邻居与路由再加 ACL；stateActive 反过来，先删 ACL 再恢复邻居。")] });
    k.strip(s, { x: 5.1, y: 4.1, w: 4.35, h: 0.95, size: 8.5, text: [br("prefix-route 模式", { bold: true, color: C.tealD }), t("邻居常驻芯片，只切换 /32 前缀路由的下一跳，所以更快。")] });
  }

  // 15 CODE
  {
    const s = k.content("PART C  ·  05  ·  CODE", "关键代码：邻居下线与失败回滚");
    tag(s, "来源：muxorch.cpp（节选）");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 2.15, size: 7.5, file: "muxorch.cpp  MuxNbrHandler::disable(tnh)", src: `
while (it != neighbors_.end())
{
    it->second = tnh;                                              // 邻居的 NH 换成隧道 NH
    gRouteOrch->updateNextHopRoutes(nh_key, num_routes);           // 经此邻居的路由改指隧道
    gRouteOrch->invalidnexthopinNextHopGroup(nh_key, nh_removed);
    gRouteOrch->validnexthopinNextHopGroup(nh_key, nh_added);
    updateTunnelRoute(nh_key, true);                               // 写 APPL TUNNEL_ROUTE_TABLE
    route_ctx_list.push_back(MuxRouteBulkContext(pfx, it->second));
    ...
}
[[addRoutes]](route_ctx_list);                    // /32 路由指向隧道 NH（bulk）
gNeighOrch->[[disableNeighbors]](neigh_ctx_list);  // 从芯片移除邻居` });
    k.code(s, { x: 0.55, y: 3.75, w: 5.4, h: 1.3, size: 7.5, file: "muxorch.cpp  MuxCableOrch::addOperation()", src: `
try { mux_obj->setState(state); }
catch (const std::runtime_error& e)
{
    SWSS_LOG_ERROR("Mux Error setting state %s for port %s ...");
    mux_obj->[[rollbackStateChange]]();
    return true;
}` });
    k.strip(s, { x: 6.15, y: 3.75, w: 3.3, h: 1.3, size: 8.5, text: [br("MuxStateOrch 的重试", { bold: true, color: C.tealD }), t("切换仍在进行时返回 false，下一轮再比较硬件与软件的状态。")] });
  }

  // 16 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  PLAYBOOK", "排障与速查", "多数问题出在依赖顺序和状态不一致");

  // 17 ISSUES
  {
    const s = k.content("PLAYBOOK  ·  01  ·  ISSUES", "典型问题：现象、原因、怎么查");
    tag(s, "来源：muxorch.cpp 日志字符串 · HLD");
    k.table(s, [
      ["现象", "原因", "怎么查（syslog 关键字或命令）"],
      ["MUX_CABLE 不生效", "PEER_SWITCH 还没配，handleMuxCfg 返回 false 重试", "Mux Peer switch addr not yet configured"],
      ["到对端的隧道没建", "MuxTunnel0 解封隧道尚未就绪", "Mux tunnel not yet created"],
      ["linkmgrd 下发 state 没反应", "该口没有 MUX_CABLE 配置", "Mux entry for port … doesn't exist"],
      ["状态显示 unknown / error", "硬件与 orchagent 不一致；error 表示切换失败过", "show muxcable status"],
      ["切换后又回到原状态", "handler 失败（端口不存在、隧道 NH 为空等）", "Failed to handle state transition"],
      ["改 neighbor_mode 不生效", "运行中不允许在两种模式之间切换", "muxorch 的 neighbor_mode 报错"],
      ["active-active 切 standby 丢上行", "drop ACL 早于 NIC 收到 gRPC 生效", "新版本已跳过该 ACL（HLD 3.8.4）"],
      ["T0 刚起 BGP 时下行黑洞", "T1 先学到 T0 路由，T0 还没有默认路由", "BGP update-delay 10 s（HLD 3.8.3）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.3, 3.5, 3.1], rowH: 0.39, fontSize: 7.5, firstColAccent: true, monoCols: [2] });
  }

  // 18 CHEAT SHEET
  {
    const s = k.content("PLAYBOOK  ·  02  ·  CHEAT SHEET", "命令速查与切换时看哪几张表");
    tag(s, "来源：sonic-utilities show/config muxcable");
    k.table(s, [
      ["想看", "命令"],
      ["每口状态与健康", "show muxcable status"],
      ["server IP 与 peer", "show muxcable config"],
      ["切换耗时", "show muxcable metrics <port>"],
      ["standby 口的隧道路由", "show muxcable tunnel-route"],
      ["手工切换", "config muxcable mode active|standby|auto <port>"],
      ["原始表项", "redis-cli -n 0 keys '*MUX*' · -n 6 keys '*MUX*'"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [1.6, 4.0], rowH: 0.42, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    k.rows(s, [
      ["APPL MUX_CABLE_TABLE", "linkmgrd 的决定"],
      ["syslog：Set MUX state", "orchagent 开始切换"],
      ["STATE MUX_METRICS_TABLE", "start / end 时间戳"],
      ["STATE MUX_CABLE_TABLE", "最终结果"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.62, gap: 0.08, hot: [2], titleSize: 8.5, bodySize: 8.5 });
    s.addText("lab 只读核对（leaf1，04:53）：没有 MUX_CABLE / PEER_SWITCH / TUNNEL 表项，subtype 为空，容器里也没有 linkmgrd 和 ycabled", { x: 0.55, y: 4.55, w: 8.9, h: 0.45, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 19 TAKEAWAYS
  k.takeaways([
    ["一个身份，两台 ToR", "两台 ToR 共用 VLAN、网关和 MAC；standby 侧收到的下行经 IPinIP 隧道转给对端。"],
    ["三方分工", "linkmgrd 做决定，orchagent 改转发，ycabled 拨线缆或设置 NIC。"],
    ["先软件后硬件", "路由、邻居和 ACL 都改完，才写 HW_MUX_CABLE_TABLE。"],
    ["standby 的本质", "邻居移出芯片，/32 路由指向隧道 NH，再加 drop ACL（仅 active-standby）。"],
    ["配置有顺序", "MuxTunnel0、PEER_SWITCH、MUX_CABLE 依次就绪，否则一直重试。"],
  ]);

  // 20 Q&A
  k.qa("cover_mux.jpg", "下一讲", "16 SRv6 / DASH", "SRv6 把转发指令写进 IPv6 地址；DASH 把 SDN 流水线下沉到 SmartSwitch 的 DPU。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
