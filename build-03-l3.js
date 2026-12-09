const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "03-L3-Chain-Training.pptx");
const k = createKit({ title: "L3 转发链 Training", foot: "L3 转发链  —  Training" });
const { pres } = k;

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_l3.jpg", eyebrow: "SONiC TRAINING  ·  ORCHAGENT DEEP DIVE", title: "L3 转发链", sub: "从接口到路由：四个 Orch 的接力",
    quote: [br("RIF、邻居、下一跳、路由 ——"), t("缺一环，"), t("这条路由就进不了芯片", { bold: true, color: C.tealL }), t("。")],
    tags: "Router Interface  ·  Neighbor  ·  Next Hop  ·  ECMP Group  ·  Route  ·  Observer",
    note: "代码基于 sonic-swss master；示例数据采集自 SONiC Lab leaf1（docker-sonic-vs 202511）",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "全景", "需要哪些 SAI 对象、谁写谁读、依赖顺序", "P4 – P6", "LuMap"],
    ["B", "IntfsOrch", "INTF_TABLE、RIF\nIP2ME 等隐藏表项", "P8 – P11", "LuCable"],
    ["C", "NeighOrch", "NEIGH_TABLE、邻居与下一跳、主动解析", "P13 – P16", "LuUsers"],
    ["D", "RouteOrch / NhgOrch", "ROUTE_TABLE、addRoute 决策、bulk、ECMP 组", "P18 – P23", "LuRoute"],
    ["E", "联动与收敛", "Observer、链路 down 的真实时间线、速查", "P25 – P28", "LuZap"],
  ], "前置：《orchagent 培训》中的 Orch / Consumer / m_toSync，以及《SAI 入门》中的对象模型。", 3);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  THE BIG PICTURE", "全景", "一条三层路由要进芯片，需要准备好哪些东西？");

  // 4 OBJECTS NEEDED
  {
    const s = k.content("PART A  ·  01  ·  OBJECTS", "一条 ECMP 路由背后的 5 类 SAI 对象");
    const objs = [
      ["ROUTER_INTERFACE", "RIF：三层出入口", "IntfsOrch", 6],
      ["NEIGHBOR_ENTRY", "邻居：IP → MAC", "NeighOrch", 6],
      ["NEXT_HOP", "下一跳：IP + RIF", "NeighOrch", 5],
      ["NEXT_HOP_GROUP (+MEMBER)", "ECMP 组", "RouteOrch / NhgOrch", "1 + 4"],
      ["ROUTE_ENTRY", "路由：前缀到下一跳", "RouteOrch", 25],
    ];
    objs.forEach(([o, d, orch, n], i) => {
      const x = 0.55 + i * 1.79, w = 1.65;
      k.rect(s, { x, y: 1.45, w, h: 2.35, fill: i === 4 ? C.navy : C.white });
      k.num(s, x + 0.15, 1.6, i + 1);
      s.addText(o, { x: x + 0.12, y: 2.05, w: w - 0.24, h: 0.55, fontFace: M, fontSize: 8.5, bold: true, color: i === 4 ? C.tealL : C.tealD, margin: 0, valign: "top" });
      s.addText(d, { x: x + 0.12, y: 2.62, w: w - 0.24, h: 0.5, fontFace: B, fontSize: 9.5, color: i === 4 ? C.white : C.ink, margin: 0, valign: "top" });
      s.addText([t("由 ", { color: i === 4 ? "CBD5E1" : C.muted }), t(orch, { bold: true, color: i === 4 ? C.tealL : C.tealD })], { x: x + 0.12, y: 3.15, w: w - 0.24, h: 0.25, fontFace: B, fontSize: 8.5, margin: 0 });
      s.addText(`lab：${n} 个`, { x: x + 0.12, y: 3.45, w: w - 0.24, h: 0.25, fontFace: B, fontSize: 8.5, color: i === 4 ? "CBD5E1" : C.muted, margin: 0 });
      if (i < 4) k.arrow(s, x + w + 0.01, 2.6, x + w + 0.13, 2.6, C.teal, 1.5);
    });
    k.punch(s, { x: 0.55, y: 4.0, w: 8.9, h: 1.05, label: "依赖方向", size: 12.5, text: "从左到右依次依赖：没有 RIF 就建不了邻居，没有邻居就没有下一跳，没有下一跳就装不上路由。" });
  }

  // 5 WHO WRITES WHAT
  {
    const s = k.content("PART A  ·  02  ·  DATA FLOW", "谁写、谁读：三条输入流水线");
    const lanes = [
      ["接口", ["CONFIG_DB\nINTERFACE", "intfmgrd", "APPL_DB\nINTF_TABLE", "IntfsOrch"]],
      ["邻居", ["kernel\nARP / NDP", "neighsyncd", "APPL_DB\nNEIGH_TABLE", "NeighOrch"]],
      ["路由", ["FRR\nzebra", "fpmsyncd", "APPL_DB\nROUTE_TABLE", "RouteOrch"]],
    ];
    lanes.forEach(([n, nodes], i) => {
      const y = 1.5 + i * 0.95;
      s.addText(n, { x: 0.55, y, w: 0.6, h: 0.65, fontFace: H, fontSize: 13, bold: true, color: C.tealD, valign: "middle", margin: 0 });
      nodes.forEach((nd, j) => {
        const x = 1.2 + j * 1.6, isOrch = j === 3, isDb = j === 2;
        k.box(s, { x, y, w: 1.35, h: 0.65, text: nd, font: M, size: 8, bold: true, fill: isOrch ? C.navy : isDb ? C.tealBg : C.white, color: isOrch ? C.tealL : isDb ? C.tealD : C.ink, line: isOrch || isDb ? null : C.line });
        if (j < 3) k.arrow(s, x + 1.37, y + 0.325, x + 1.58, y + 0.325, C.teal, 1.5);
      });
    });
    k.code(s, { x: 7.7, y: 1.45, w: 1.75, h: 2.65, size: 7.5, file: "leaf1$ ps", src: `
intfmgrd
neighsyncd
nbrmgrd
fpmsyncd
zebra
bgpd
[[orchagent]]
[[syncd]]` });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, text: [t("orchagent 只读 APPL_DB，不直接碰内核和 FRR；"), mono("nbrmgrd", { bold: true }), t(" 负责反方向：替 orchagent 去内核触发 ARP 解析。")] });
  }

  // 6 DEPENDENCY TIMELINE
  {
    const s = k.content("PART A  ·  03  ·  ORDER", "真实启动顺序：Ethernet0 这条链路如何建立");
    k.table(s, [
      ["时间（11-30）", "来源", "事件", "谁"],
      ["03:34:28.469", "swss.rec", "INTF_TABLE:Ethernet0  SET", "→ IntfsOrch"],
      ["03:34:28.470", "sairedis.rec", "c  ROUTER_INTERFACE …5e9（Ethernet0）", "IntfsOrch"],
      ["03:34:28.479", "sairedis.rec", "c  ROUTE 10.0.1.1/32 → CPU 端口（IP2ME）", "IntfsOrch"],
      ["03:34:32.371", "sairedis.rec", "C  ROUTE 10.0.1.0/31 → RIF …5e9（直连网段）", "RouteOrch"],
      ["03:34:35.486", "swss.rec", "NEIGH_TABLE:Ethernet0:10.0.1.0  SET", "→ NeighOrch"],
      ["03:34:35.487", "sairedis.rec", "c  NEIGHBOR_ENTRY 10.0.1.0 → 72:98:2F:41:C2:CC", "NeighOrch"],
      ["03:34:35.493", "sairedis.rec", "c  NEXT_HOP …5f5（10.0.1.0 via RIF …5e9）", "NeighOrch"],
      ["03:34:43.969", "swss.rec", "ROUTE_TABLE:192.168.2.0/24  SET（4 个下一跳）", "→ RouteOrch"],
      ["03:34:43.970", "sairedis.rec", "c  NEXT_HOP_GROUP …5f7  →  C 4 个 MEMBER  →  C ROUTE", "RouteOrch"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.35, 1.2, 5.0, 1.35], rowH: 0.31, fontSize: 8.5, firstColAccent: true, monoCols: [0, 2] });
    s.addText("RIF → 邻居 → 下一跳 → ECMP 组 → 路由，与上一页的依赖方向完全一致", { x: 0.55, y: 4.65, w: 8.9, h: 0.3, fontFace: B, fontSize: 10, bold: true, italic: true, color: C.tealD, margin: 0 });
  }

  // 7 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  INTFSORCH", "IntfsOrch", "给端口「装上」三层：创建 RIF，并生成几条隐藏表项");

  // 8 INTF INPUT
  {
    const s = k.content("PART B  ·  04  ·  INPUT", "输入：一个接口在三张表里的样子");
    k.code(s, { x: 0.55, y: 1.45, w: 2.85, h: 2.3, size: 8, file: "CONFIG_DB（4）", src: `
INTERFACE|Ethernet0
INTERFACE|[[Ethernet0|10.0.1.1/31]]
VLAN_INTERFACE|Vlan101
VLAN_INTERFACE|Vlan101|
    192.168.1.1/24
LOOPBACK_INTERFACE|Loopback0` });
    k.code(s, { x: 3.575, y: 1.45, w: 2.85, h: 2.3, size: 8, file: "APPL_DB（0）", src: `
INTF_TABLE:Ethernet0
INTF_TABLE:[[Ethernet0:10.0.1.1/31]]
INTF_TABLE:Vlan101
INTF_TABLE:Vlan101:
    192.168.1.1/24
INTF_TABLE:Loopback0` });
    k.code(s, { x: 6.6, y: 1.45, w: 2.85, h: 2.3, size: 8, file: "STATE_DB（6）", src: `
INTERFACE_TABLE|Ethernet0
INTERFACE_TABLE|
    Ethernet4|10.0.2.1/31
INTERFACE_TABLE|
    Vlan101|192.168.1.1/24
// intfmgrd 配置完内核后写` });
    k.arrow(s, 3.42, 2.6, 3.56, 2.6, C.teal, 1.75);
    k.arrow(s, 6.44, 2.6, 6.58, 2.6, C.teal, 1.75);
    k.strip(s, { x: 0.55, y: 3.95, w: 8.9, h: 1.1, size: 9.5, text: [
      br("同一个接口总有两条 key：", { bold: true }),
      t("不带 IP 的 "), mono("INTF_TABLE:Ethernet0", { color: C.tealD, bold: true }), t(" 让 IntfsOrch 创建 RIF；带 IP 的 "), mono("INTF_TABLE:Ethernet0:10.0.1.1/31", { color: C.tealD, bold: true }), t(" 给这个 RIF 加地址。分隔符：CONFIG_DB 用 |，APPL_DB 用 :。"),
    ] });
  }

  // 9 setIntf
  {
    const s = k.content("PART B  ·  05  ·  setIntf()", "IntfsOrch::setIntf()：两步走");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "orchagent/intfsorch.cpp  setIntf()（精简）", src: `
auto it_intfs = m_syncdIntfses.find(alias);
if (it_intfs == m_syncdIntfses.end()) {
    // 第一次见到这个接口：先建 RIF
    if (!ip_prefix && [[addRouterIntfs]](vrf_id, port, ...)) {
        m_syncdIntfses[alias] = intfs_entry;
    } else {
        return false;          // RIF 没建好，留在 m_toSync 重试
    }
}
if (!ip_prefix || ...count(*ip_prefix))
    return true;               // 只建 RIF，或重复的 IP
// 同一 VRF 内与其他接口地址重叠 → 打 ERR 并丢弃
[[addIp2MeRoute]](port.m_vr_id, *ip_prefix);
if (port.m_type == Port::VLAN)
    [[addDirectedBroadcast]](port, *ip_prefix);
m_syncdIntfses[alias].ip_addresses.insert(*ip_prefix);` });
    k.rows(s, [
      ["不带 IP 的 key", "addRouterIntfs()：创建 ROUTER_INTERFACE"],
      ["带 IP 的 key", "检查地址重叠，然后加 IP2ME 路由"],
      ["VLAN 接口", "再加一条子网广播邻居"],
      ["返回 false", "任务留在 m_toSync，下一轮再试"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.82, gap: 0.1, hot: [3], titleSize: 10.5, bodySize: 9 });
  }

  // 10 RIF TYPES
  {
    const s = k.content("PART B  ·  06  ·  RIF TYPES", "lab 中的 6 个 RIF");
    k.table(s, [
      ["RIF OID", "接口", "TYPE", "绑定对象", "SRC_MAC", "MTU"],
      ["…5e9", "Ethernet0", "PORT", "PORT oid:0x1000000000004", "9A:76:F1:B8:0E:7A", "9100"],
      ["…5ea", "Ethernet4", "PORT", "PORT oid:0x1000000000002", "9A:76:F1:B8:0E:7A", "9100"],
      ["…5eb", "Ethernet8", "PORT", "PORT oid:0x1000000000005", "9A:76:F1:B8:0E:7A", "9100"],
      ["…5ec", "Ethernet12", "PORT", "PORT oid:0x1000000000006", "9A:76:F1:B8:0E:7A", "9100"],
      ["…5f2", "Vlan101", "VLAN", "VLAN oid:0x260000000005ed", "9A:76:F1:B8:0E:7A", "9100"],
      ["…137", "（系统 loopback）", "LOOPBACK", "—", "—", "9100"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.85, 1.55, 1.05, 2.6, 1.95, 0.9], rowH: 0.34, fontSize: 9, firstColAccent: true, monoCols: [0, 2, 3, 4, 5] });
    k.strip(s, { x: 0.55, y: 4.05, w: 4.35, h: 1.0, size: 9.5, text: "所有 RIF 的 SRC_MAC 都是交换机自己的 MAC，也就是 orchagent 启动参数里的 -m 9a:76:f1:b8:0e:7a" });
    k.strip(s, { x: 5.1, y: 4.05, w: 4.35, h: 1.0, size: 9.5, text: "…137 是 orchagent 启动时在 main.cpp 里建的 loopback RIF，供隧道使用；Loopback0 的 IP 只装一条 IP2ME 路由" });
  }

  // 11 HIDDEN ENTRIES
  {
    const s = k.content("PART B  ·  07  ·  HIDDEN ENTRIES", "配一个 IP，芯片里多出好几条表项");
    const items = [
      ["IP2ME 路由", "addIp2MeRoute()", "192.168.1.1/32 → CPU 端口", "发给本机 IP 的包（ping、BGP）全部上送 CPU", `ROUTE_ENTRY {"dest":"192.168.1.1/32"}
 PACKET_ACTION  FORWARD
 NEXT_HOP_ID    [[oid:0x1000000000001]]  // CPU`],
      ["子网广播", "addDirectedBroadcast()", "192.168.1.255 → ff:ff:ff:ff:ff:ff", "只对 VLAN 接口且掩码 ≤ /30 才加", `NEIGHBOR_ENTRY {"ip":"192.168.1.255",
                 "rif":"…5f2"}
 DST_MAC  [[FF:FF:FF:FF:FF:FF]]`],
      ["直连网段路由", "RouteOrch（来自 kernel 路由）", "10.0.1.0/31 → RIF …5e9", "ROUTE_TABLE 中 nexthop = 0.0.0.0、ifname = Ethernet0", `ROUTE_ENTRY {"dest":"10.0.1.0/31"}
 NEXT_HOP_ID  [[oid:0x60000000005e9]]  // RIF`],
    ];
    items.forEach(([ttl, fn, what, why, code], i) => {
      const y = 1.45 + i * 1.22;
      k.rect(s, { x: 0.55, y, w: 4.5, h: 1.1 });
      s.addText([br(ttl, { bold: true, fontSize: 11.5, color: C.ink }), br(fn, { fontFace: M, fontSize: 8.5, color: C.tealD }), br(what, { fontFace: M, fontSize: 8.5, color: C.ink }), t(why, { fontSize: 8.5, color: C.body })],
        { x: 0.75, y, w: 4.2, h: 1.1, fontFace: B, valign: "middle", margin: 0 });
      k.code(s, { x: 5.2, y, w: 4.25, h: 1.1, size: 7.5, src: code });
    });
  }

  // 12 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  NEIGHORCH", "NeighOrch", "邻居与下一跳：把「IP」变成「从哪个口、发给哪个 MAC」");

  // 13 NEIGH INPUT
  {
    const s = k.content("PART C  ·  08  ·  INPUT", "邻居从哪来：内核 ARP 表 → NEIGH_TABLE");
    const nodes = [["spine1 回 ARP", C.white], ["Linux 内核\n邻居表", C.white], ["neighsyncd", C.white], ["APPL_DB\nNEIGH_TABLE", C.tealBg], ["NeighOrch", C.navy]];
    nodes.forEach(([n, fill], i) => {
      const x = 0.55 + i * 1.8;
      k.box(s, { x, y: 1.5, w: 1.55, h: 0.7, text: n, font: M, size: 8.5, bold: true, fill, color: fill === C.navy ? C.tealL : fill === C.tealBg ? C.tealD : C.ink, line: fill === C.white ? C.line : null });
      if (i < 4) k.arrow(s, x + 1.57, 1.85, x + 1.78, 1.85, C.teal, 1.5);
    });
    k.code(s, { x: 0.55, y: 2.45, w: 4.35, h: 1.4, size: 8, file: "leaf1$ ip neigh show dev Ethernet0", src: `
10.0.1.0 lladdr [[72:98:2f:41:c2:cc]] REACHABLE` });
    k.code(s, { x: 5.1, y: 2.45, w: 4.35, h: 1.4, size: 8, file: "swss.rec", src: `
03:34:35.486684|NEIGH_TABLE:[[Ethernet0:10.0.1.0]]
  |SET|neigh:72:98:2f:41:c2:cc|family:IPv4` });
    k.strip(s, { x: 0.55, y: 4.05, w: 8.9, h: 1.0, size: 9.5, text: [t("key 格式 "), mono("NEIGH_TABLE:<接口>:<IP>", { bold: true, color: C.tealD }), t("；lab 中共 5 条：4 个 spine 互联地址 + host1。eth0、lo、docker0 上的邻居在 NeighOrch::doTask() 里直接丢弃。")] });
  }

  // 14 addNeighbor
  {
    const s = k.content("PART C  ·  09  ·  addNeighbor()", "一个邻居 = 两个 SAI 对象");
    k.box(s, { x: 0.55, y: 1.5, w: 2.4, h: 0.75, text: "NEIGH_TABLE:\nEthernet0:10.0.1.0", font: M, size: 8.5, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.arrow(s, 2.97, 1.875, 3.4, 1.875, C.teal, 2);
    k.box(s, { x: 3.45, y: 1.5, w: 1.6, h: 0.75, text: "addNeighbor()", font: M, size: 9, bold: true, fill: C.navy, color: C.tealL, line: null });
    k.arrow(s, 5.07, 1.7, 5.5, 1.6, C.teal, 1.75);
    k.arrow(s, 5.07, 2.05, 5.5, 2.75, C.teal, 1.75);
    k.code(s, { x: 5.55, y: 1.35, w: 3.9, h: 1.05, size: 7.5, file: "① NEIGHBOR_ENTRY：给芯片「IP → MAC」", src: `
{"ip":"10.0.1.0","rif":"oid:0x60000000005e9"}
 DST_MAC_ADDRESS  [[72:98:2F:41:C2:CC]]` });
    k.code(s, { x: 5.55, y: 2.5, w: 3.9, h: 1.05, size: 7.5, file: "② NEXT_HOP：给路由用的「下一跳」", src: `
NEXT_HOP:[[oid:0x40000000005f5]]
 TYPE IP · IP 10.0.1.0 · RIF oid:0x60000000005e9` });
    k.table(s, [
      ["NeighOrch 的两张内存表", "存什么", "谁来查"],
      ["m_syncdNeighbors", "邻居 → MAC", "NeighOrch 自己"],
      ["m_syncdNextHops", "下一跳 → NEXT_HOP OID、引用计数、标志", "RouteOrch：hasNextHop() / getNextHopId()"],
    ], { x: 0.55, y: 3.75, w: 8.9, colW: [2.4, 3.4, 3.1], rowH: 0.36, fontSize: 9, firstColAccent: true, monoCols: [0] });
  }

  // 15 NEIGH doTask
  {
    const s = k.content("PART C  ·  10  ·  doTask()", "NeighOrch::doTask() 的几道关卡");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "orchagent/neighorch.cpp  doTask()（精简）", src: `
if (op == SET_COMMAND) {
    if (!gPortsOrch->getPort(alias, p)) {
        it++; continue;                  // 端口还不存在：等
    }
    if ([[!p.m_rif_id]]) {
        SWSS_LOG_INFO("Router interface doesn't exist on %s", ...);
        it++; continue;                  // RIF 还没建：等
    }
    if (!mac_address) { ... }            // 零 MAC：未解析的邻居
    else if ([[addNeighbor]](ctx)) {
        it = consumer.m_toSync.erase(it); // 成功才出队
    } else {
        it++; continue;
    }
}` });
    k.rows(s, [
      ["端口存在吗", "否 → it++，任务留在队列"],
      ["RIF 建好了吗", "否 → 等 IntfsOrch"],
      ["MAC 有效吗", "零 MAC 单独处理"],
      ["addNeighbor 成功？", "成功才 erase 出队"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.82, gap: 0.1, hot: [1], titleSize: 10.5, bodySize: 9 });
  }

  // 16 RESOLVE
  {
    const s = k.content("PART C  ·  11  ·  RESOLVE", "反方向：RouteOrch 缺下一跳时，主动去解析");
    const steps = [
      ["RouteOrch", "路由要用 192.168.1.50，但 hasNextHop() 为假"],
      ["NeighOrch", "resolveNeighbor()：写 APPL_DB NEIGH_RESOLVE_TABLE"],
      ["nbrmgrd", "读到请求，让内核对该 IP 发 ARP"],
      ["内核", "收到回应 → 邻居表更新 → neighsyncd → NEIGH_TABLE"],
      ["NeighOrch", "建邻居与下一跳；RouteOrch 下一轮重试成功"],
    ];
    steps.forEach(([who, d], i) => {
      const y = 1.45 + i * 0.6;
      k.box(s, { x: 0.55, y, w: 1.3, h: 0.5, text: who, font: M, size: 8.5, bold: true, fill: i === 0 || i === 4 ? C.navy : C.tealBg, color: i === 0 || i === 4 ? C.tealL : C.tealD, line: null });
      s.addText(d, { x: 2.0, y, w: 3.6, h: 0.5, fontFace: B, fontSize: 9.5, color: C.ink, valign: "middle", margin: 0 });
    });
    k.code(s, { x: 5.8, y: 1.45, w: 3.65, h: 2.4, size: 7.5, file: "lab：静态路由指向不存在的 192.168.1.50", src: `
$ redis-cli -n 0 keys 'NEIGH_RESOLVE*'
[[NEIGH_RESOLVE_TABLE:Vlan101:192.168.1.50]]
$ ip neigh show 192.168.1.50
192.168.1.50 dev Vlan101 [[FAILED]]
$ ... ASIC_DB 中找不到 172.16.50.0/24
// 解析不成功，路由一直留在 m_toSync` });
    k.strip(s, { x: 5.8, y: 4.0, w: 3.65, h: 1.05, size: 9, text: "完整排查过程见《排障实战》案例 1。这个场景下 orchagent 只打 INFO 日志，默认级别看不到。" });
  }

  // 17 DIVIDER D
  k.divider("div_l3.jpg", "PART D  ·  ROUTEORCH & NHGORCH", "RouteOrch 与 NhgOrch", "把 ROUTE_TABLE 的一行，变成 ROUTE_ENTRY 和 ECMP 组");

  // 18 ROUTE_TABLE
  {
    const s = k.content("PART D  ·  12  ·  ROUTE_TABLE", "ROUTE_TABLE：fpmsyncd 写进来的样子");
    k.table(s, [
      ["字段", "含义", "lab 例子"],
      ["nexthop", "下一跳 IP 列表（逗号分隔）", "10.0.1.0,10.0.2.0,10.0.3.0,10.0.4.0"],
      ["ifname", "对应的出接口列表", "Ethernet0,Ethernet4,Ethernet8,Ethernet12"],
      ["weight", "每个下一跳的权重", "1,1,1,1"],
      ["protocol", "来源协议", "bgp · kernel · 0xc4（静态）"],
      ["nexthop_group", "引用 NEXTHOP_GROUP_TABLE 的索引", "lab 未启用"],
      ["blackhole", "丢弃路由", "—"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.5, 3.0, 4.4], rowH: 0.33, fontSize: 9, firstColAccent: true, monoCols: [0, 2] });
    const kinds = [["ECMP", "多个下一跳", "192.168.2.0/24"], ["直连", "nexthop 0.0.0.0 + ifname", "10.0.1.0/31"], ["单下一跳", "一个 IP", "静态路由"], ["统计", "lab 共 16 条", "10 bgp · 6 kernel"]];
    kinds.forEach(([a, b, c], i) => {
      const x = 0.55 + i * 2.25;
      k.rect(s, { x, y: 3.95, w: 2.1, h: 1.1, fill: i === 0 ? C.navy : C.white });
      s.addText([br(a, { bold: true, fontSize: 11.5, color: i === 0 ? C.tealL : C.ink }), br(b, { fontSize: 9, color: i === 0 ? "E2E8F0" : C.body }), t(c, { fontFace: M, fontSize: 8.5, color: i === 0 ? C.white : C.tealD })], { x: x + 0.15, y: 3.95, w: 1.85, h: 1.1, fontFace: B, valign: "middle", margin: 0 });
    });
  }

  // 19 addRoute DECISION
  {
    const s = k.content("PART D  ·  13  ·  addRoute()", "RouteOrch::addRoute()：按下一跳数量分流");
    k.box(s, { x: 0.55, y: 1.5, w: 2.0, h: 0.6, text: "addRoute(ctx, nextHops)", font: M, size: 8.5, bold: true, fill: C.navy, color: C.tealL, line: null });
    const br_ = [
      ["有 nhg_index", "NhgOrch 管的组：直接取其 OID"],
      ["0 个下一跳", "blackhole：丢弃路由"],
      ["1 个，接口型", "直连：NEXT_HOP_ID = RIF"],
      ["1 个，IP 型", "hasNextHop()？没有就\nresolveNeighbor()，返回 false"],
      ["多个", "已有相同的组就复用，否则 addNextHopGroup()"],
    ];
    k.line(s, 2.55, 1.8, 2.72, 1.8, C.teal, 1.25);
    k.line(s, 2.72, 1.75, 2.72, 1.45 + 4 * 0.72 + 0.3, C.teal, 1.25);
    br_.forEach(([c, d], i) => {
      const y = 1.45 + i * 0.72;
      k.arrow(s, 2.72, y + 0.3, 2.88, y + 0.3, C.teal, 1.25);
      k.box(s, { x: 2.9, y, w: 1.6, h: 0.6, text: c, size: 9, bold: true, fill: i === 4 ? C.teal : C.white, color: i === 4 ? C.white : C.ink, line: i === 4 ? null : C.line });
      s.addText(d, { x: 4.6, y, w: 2.5, h: 0.6, fontFace: B, fontSize: 9, color: C.body, valign: "middle", margin: 0 });
    });
    k.punch(s, { x: 7.25, y: 1.45, w: 2.2, h: 1.75, label: "返回 false", size: 11, text: "不是报错，而是「还没准备好」：任务留在 m_toSync，下次 doTask 再来。" });
    k.strip(s, { x: 7.25, y: 3.35, w: 2.2, h: 1.7, size: 9, text: [br("组建不出来时", { bold: true, color: C.tealD }), t("例如 ECMP 组数到上限：addTempRoute() 从可用下一跳里随机挑一个先顶上。")] });
  }

  // 20 BULK
  {
    const s = k.content("PART D  ·  14  ·  BULK", "两阶段：先攒、再一次性下发、最后逐条收尾");
    const ph = [
      ["阶段 1", "doTask 遍历 m_toSync", "对每条路由调用 addRoute()：查依赖、建组，把 create / set 放进 gRouteBulker"],
      ["阶段 2", "gRouteBulker.flush()", "一次 bulk 调用下发整批路由（sairedis.rec 中的大写 C / S / R）"],
      ["阶段 3", "addRoutePost()", "逐条检查结果，更新 m_syncdRoutes 与 CRM 计数；成功的才从 m_toSync 删除"],
    ];
    ph.forEach(([a, b, d], i) => {
      const x = 0.55 + i * 3.0;
      k.rect(s, { x, y: 1.45, w: 2.8, h: 2.1, fill: i === 1 ? C.navy : C.white });
      s.addText([br(a, { fontSize: 9, bold: true, color: i === 1 ? C.tealL : C.tealD, charSpacing: 2 }), br(b, { fontFace: M, fontSize: 10, bold: true, color: i === 1 ? C.white : C.ink }), br(" ", { fontSize: 5 }), t(d, { fontSize: 9.5, color: i === 1 ? "E2E8F0" : C.body })],
        { x: x + 0.2, y: 1.6, w: 2.4, h: 1.85, fontFace: B, valign: "top", margin: 0 });
      if (i < 2) k.arrow(s, x + 2.82, 2.5, x + 2.98, 2.5, C.teal, 2);
    });
    k.code(s, { x: 0.55, y: 3.75, w: 8.9, h: 1.3, size: 7.5, file: "orchagent/routeorch.cpp  doTask()  阶段 3（精简）", src: `
if (ctx.retry_cst != DUMMY_CONSTRAINT)
    rc_inserted = consumer.addToRetry(it_prev->second, ctx.retry_cst);   // 有约束的任务转去 RetryCache
if ([[addRoutePost]](ctx, nhg) || rc_inserted)
    it_prev = consumer.m_toSync.erase(it_prev);                          // 成功才出队` });
  }

  // 21 NHG MANAGEMENT
  {
    const s = k.content("PART D  ·  15  ·  NEXT HOP GROUP", "ECMP 组：按「下一跳集合」共享");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 2.15, size: 7.5, file: "sairedis.rec 03:34:43.975（同一个 bulk）", src: `
C|SAI_OBJECT_TYPE_ROUTE_ENTRY
 ||{"dest":"10.255.2.2/32",...}
   |NEXT_HOP_ID=[[oid:0x50000000005f7]]
 ||{"dest":"192.168.2.0/24",...}
   |NEXT_HOP_ID=[[oid:0x50000000005f7]]
// 下一跳集合相同 → 共用一个组` });
    k.table(s, [
      ["要点", "代码 / 数据"],
      ["组的 key = 下一跳集合", "NextHopGroupKey；hasNextHopGroup() 先查有没有"],
      ["引用计数", "最后一条路由不用了才删组"],
      ["数量上限", "由交换机属性决定（lab 剩余 400）"],
      ["组类型", "ECMP，lab 中显示为 DYNAMIC_UNORDERED_ECMP"],
    ], { x: 5.35, y: 1.45, w: 4.1, colW: [1.65, 2.45], rowH: 0.43, fontSize: 8.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 3.8, w: 8.9, h: 1.25, size: 9.5, text: [
      br("lab 里只有 1 个 ECMP 组：", { bold: true }),
      t("192.168.2/3/4.0/24 和 10.255.2.x 等路由的下一跳集合都是「10.0.1.0、10.0.2.0、10.0.3.0、10.0.4.0」，所以 CRM 显示 1 个组、4 个成员。"),
    ] });
  }

  // 22 NHGORCH
  {
    const s = k.content("PART D  ·  16  ·  NHGORCH", "NhgOrch：当组由 FRR 统一管理时");
    k.box(s, { x: 0.55, y: 1.5, w: 4.2, h: 0.5, text: "RouteOrch 自己管组（lab 当前方式）", size: 10.5, bold: true, fill: C.white, color: C.ink, line: C.line });
    k.code(s, { x: 0.55, y: 2.1, w: 4.2, h: 1.35, size: 7.5, src: `
ROUTE_TABLE:192.168.2.0/24
  nexthop = 10.0.1.0,10.0.2.0,...
// RouteOrch 按集合找组 / 建组` });
    k.box(s, { x: 5.25, y: 1.5, w: 4.2, h: 0.5, text: "NhgOrch 管组（FRR 下发 nexthop group）", size: 10.5, bold: true, fill: C.navy, color: C.tealL, line: null });
    k.code(s, { x: 5.25, y: 2.1, w: 4.2, h: 1.35, size: 7.5, src: `
NEXTHOP_GROUP_TABLE:<id>  nexthop=...
ROUTE_TABLE:192.168.2.0/24
  nexthop_group = <id>
// 路由只引用组的索引` });
    k.code(s, { x: 0.55, y: 3.65, w: 5.6, h: 1.4, size: 7.5, file: "routeorch.cpp  addRoute()", src: `
/* NhgOrch owns the NHG */
else if (!ctx.nhg_index.empty()) {
    const NhgBase& nhg = getNhg(ctx.nhg_index);
    next_hop_id = nhg.getId();   // 组不存在 → 返回 false 等待
}` });
    k.strip(s, { x: 6.35, y: 3.65, w: 3.1, h: 1.4, size: 9, text: "好处：上千条路由共用一个组时，下一跳变化只需改组一次，不用逐条改路由。lab 中 NEXTHOP_GROUP_TABLE 为空。" });
  }

  // 23 SAIREDIS VIEW
  {
    const s = k.content("PART D  ·  17  ·  END TO END", "一条路由的端到端：APPL_DB 进，SAI 对象出");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.0, size: 7.5, file: "swss.rec  ← fpmsyncd 写入", src: `
03:34:43.969191|ROUTE_TABLE:192.168.2.0/24|SET|protocol:bgp|nexthop:[[10.0.1.0,10.0.2.0,10.0.3.0,10.0.4.0]]|ifname:...|weight:1,1,1,1` });
    k.code(s, { x: 0.55, y: 2.6, w: 8.9, h: 2.45, size: 7.5, file: "sairedis.rec  → orchagent 下发（6 毫秒内完成）", src: `
03:34:43.969570|c|NEXT_HOP_GROUP:[[oid:0x50000000005f7]]|TYPE=SAI_NEXT_HOP_GROUP_TYPE_DYNAMIC_UNORDERED_ECMP
03:34:43.972577|C|NEXT_HOP_GROUP_MEMBER||…5f8|GROUP=…5f7|NEXT_HOP=…5f5||…5f9|…5f4||…5fa|…5f3||…5fb|…5f6
03:34:43.975144|C|ROUTE_ENTRY||{"dest":"10.255.2.2/32"}|NEXT_HOP_ID=…5f7||{"dest":"[[192.168.2.0/24]]"}|NEXT_HOP_ID=…5f7

// 4 个 NEXT_HOP（…5f3 – …5f6）早在 03:34:33 – 35 由 NeighOrch 建好，这里直接引用
// 对象类型名省略了 SAI_OBJECT_TYPE_ 前缀，属性名有缩写` });
  }

  // 24 DIVIDER E
  k.divider("div_adv.jpg", "PART E  ·  INTERPLAY", "联动与收敛", "端口一 down，三个 Orch 怎么配合，在毫秒级把流量切走？");

  // 25 OBSERVER CHAIN
  {
    const s = k.content("PART E  ·  18  ·  OBSERVER", "链路 down：从 PortsOrch 到 RouteOrch 的调用链");
    const chain = [
      ["PortsOrch", "收到 port_state_change：Ethernet0 oper down"],
      ["NeighOrch::ifChangeInformNextHop()", "找出这个口上的所有下一跳"],
      ["NeighOrch::setNextHopFlag(IFDOWN)", "给下一跳打上 IFDOWN 标志"],
      ["RouteOrch::invalidnexthopinNextHopGroup()", "遍历含该下一跳的组，删除对应成员"],
    ];
    k.rows(s, chain, { x: 0.55, y: 1.45, w: 4.6, rowH: 0.78, gap: 0.1, hot: [3], titleSize: 9.5, bodySize: 9 });
    k.code(s, { x: 5.35, y: 1.45, w: 4.1, h: 3.6, size: 7.5, file: "routeorch.cpp  invalidnexthopinNextHopGroup()", src: `
for (auto nhopgroup = m_syncdNextHopGroups.begin(); ...) {
    if (!nhopgroup->first.contains(nexthop))
        continue;
    nexthop_id = nhopgroup->second
        .nhopgroup_members[nexthop].next_hop_id;
    status = sai_next_hop_group_api->
        [[remove_next_hop_group_member]](nexthop_id);
    ...
    // 标记已删除，保留顺序信息，恢复时重新加回
    nhopgroup->second.nhopgroup_members[nexthop]
        .next_hop_id = SAI_NULL_OBJECT_ID;
    gCrmOrch->decCrmResUsedCounter(
        CrmResourceType::CRM_NEXTHOP_GROUP_MEMBER);
}` });
  }

  // 26 LAB TIMELINE
  {
    const s = k.content("PART E  ·  19  ·  LAB TIMELINE", "实测：shutdown Ethernet0 之后的 200 毫秒");
    k.table(s, [
      ["时间（12-08 03:26）", "记录", "事件", "谁做的"],
      ["49.053", "swss.rec", "PORT_TABLE:Ethernet0  admin_status:down", "portmgrd"],
      ["49.055", "sairedis", "s  PORT …004  ADMIN_STATE=false", "PortsOrch"],
      ["49.075", "sairedis", "n  port_state_change  OPER_STATUS_DOWN", "芯片通知"],
      ["49.088", "sairedis", "r  NEXT_HOP_GROUP_MEMBER …5f8（10.0.1.0）", "RouteOrch（本地快切）"],
      ["49.236", "swss.rec", "ROUTE_TABLE:192.168.3.0/24 等  nexthop 只剩 3 个", "FRR → fpmsyncd"],
      ["49.237", "sairedis", "c  新 NEXT_HOP_GROUP …5fd  +  3 个 MEMBER", "RouteOrch"],
      ["49.243", "sairedis", "S  ROUTE_ENTRY 批量改指向 …5fd", "RouteOrch"],
      ["49.248", "sairedis", "r  旧组 …5f7  →  r NEXT_HOP …5f5  →  r NEIGHBOR 10.0.1.0", "RouteOrch / NeighOrch"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.35, 0.95, 4.6, 2.0], rowH: 0.33, fontSize: 8.5, firstColAccent: true, monoCols: [0, 2] });
    k.punch(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, label: "两段收敛", labelW: 1.0, size: 11, text: "oper down 后 13 ms 数据面先切走（orchagent），约 160 ms 后控制面收敛（BGP）" });
  }

  // 27 RECOVERY
  {
    const s = k.content("PART E  ·  20  ·  RECOVERY", "恢复：startup 之后发生了什么");
    k.rows(s, [
      ["端口 oper up", "PortsOrch 通知 NeighOrch：ifChangeInformNextHop(alias, true)"],
      ["清除 IFDOWN 标志", "clearNextHopFlag() → validnexthopinNextHopGroup() 把成员加回已有的组"],
      ["邻居重新学到", "内核 ARP → NEIGH_TABLE → 重建 NEIGHBOR_ENTRY 和 NEXT_HOP"],
      ["BGP 重新建立", "FRR 再次下发 4 个下一跳 → RouteOrch 建新组、改路由"],
    ], { x: 0.55, y: 1.45, w: 5.6, rowH: 0.8, gap: 0.1, hot: [3] });
    k.code(s, { x: 6.35, y: 1.45, w: 3.1, h: 2.1, size: 7.5, file: "lab：startup 后约 3 秒", src: `
nexthop = 10.0.1.0,10.0.2.0,
          10.0.3.0,10.0.4.0
NHG_MEMBER 数 = 4
BGP 10.0.1.0  Up 00:00:03  7` });
    k.strip(s, { x: 6.35, y: 3.7, w: 3.1, h: 1.35, size: 9, text: "NHG 的 OID 变了：…5f7 → …5fd → …602。写脚本时不要缓存 OID，每次重新查。" });
  }

  // 28 CHEAT SHEET
  {
    const s = k.content("PART E  ·  21  ·  CHEAT SHEET", "逐层检查：每一环用什么命令看");
    k.table(s, [
      ["环节", "APPL_DB（orchagent 的输入）", "ASIC_DB（orchagent 的输出）"],
      ["接口 / RIF", "redis-cli -n 0 keys 'INTF_TABLE:*'", "--scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTER_INTERFACE:*'"],
      ["邻居", "redis-cli -n 0 keys 'NEIGH_TABLE:*'", "--scan --pattern '…NEIGHBOR_ENTRY:*'"],
      ["下一跳", "（由邻居派生）", "--scan --pattern '…NEXT_HOP:*'"],
      ["ECMP 组", "NEXTHOP_GROUP_TABLE（若启用）", "--scan --pattern '…NEXT_HOP_GROUP*'"],
      ["路由", "redis-cli -n 0 hgetall 'ROUTE_TABLE:<前缀>'", "--scan --pattern '…ROUTE_ENTRY:*<前缀>*'"],
      ["历史", "grep '<key>' /var/log/swss/swss.rec", "grep '<OID 或前缀>' /var/log/swss/sairedis.rec"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.2, 3.5, 4.2], rowH: 0.42, fontSize: 8.5, firstColAccent: true, monoCols: [1, 2] });
    s.addText("ASIC_DB 列省略了 redis-cli -n 1 前缀；…代表 ASIC_STATE:SAI_OBJECT_TYPE_", { x: 0.55, y: 4.55, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["依赖链", "RIF → 邻居 → 下一跳 → ECMP 组 → 路由，缺一环就等。"],
    ["IntfsOrch", "建 RIF，并附带 IP2ME 路由与子网广播邻居。"],
    ["NeighOrch", "一个邻居 = NEIGHBOR_ENTRY + NEXT_HOP；缺下一跳时主动解析。"],
    ["RouteOrch", "按下一跳数量分流；bulk 两阶段；组按集合共享。"],
    ["快速收敛", "端口 down → IFDOWN → 删成员，先于 BGP 把流量切走。"],
  ]);

  // 30 Q&A
  k.qa("cover.jpg", "下一讲", "04 排障实战", "在真实 lab 上复现：路由不下发、链路故障、SAI 报错、资源告警 —— 用分层法从现象追到代码。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
