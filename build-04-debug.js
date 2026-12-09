const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "04-Troubleshooting-Training.pptx");
const k = createKit({ title: "排障实战 Training", foot: "排障实战  —  Training" });
const { pres } = k;

const OK = { text: "✔ 有", options: { bold: true, color: C.tealD } };
const NO = { text: "✘ 没有", options: { bold: true, color: "DC2626" } };

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_debug.jpg", eyebrow: "SONiC TRAINING  ·  HANDS-ON", title: "排障实战", sub: "从现象到根因：在真实 lab 上复现 4 个典型问题",
    quote: [br("别猜。"), t("先确定问题卡在"), t("哪一层", { bold: true, color: C.tealL }), t("，再去读那一层的代码。")],
    tags: "Layered Debugging  ·  swss.rec  ·  sairedis.rec  ·  syslog  ·  ASIC_DB  ·  CRM",
    note: "4 个案例均在 SONiC Lab leaf1 上实际执行（2026-12-08），执行后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "方法论", "分层定位、四类证据、日志级别、任务三态", "P4 – P7", "LuCompass"],
    ["B", "案例 1", "FRR 有，芯片没有", "P9 – P12", "LuRoute"],
    ["C", "案例 2", "链路断了，流量怎么切", "P14 – P17", "LuUnplug"],
    ["D", "案例 3", "刷屏的 SAI 错误日志", "P19 – P21", "LuTriangleAlert"],
    ["E", "案例 4 + 速查", "资源告警、更多典型问题、决策树", "P23 – P27", "LuListChecks"],
  ], "前三讲的知识在这里串起来：转发基础 → SAI 对象 → L3 转发链 → 定位问题。", 1);

  // 3 DIVIDER A
  k.divider("div_hands.jpg", "PART A  ·  METHOD", "排障方法论", "先分层、再取证、最后读代码");

  // 4 LAYERS
  {
    const s = k.content("PART A  ·  01  ·  LAYERS", "分层定位：一条路由要经过 7 层");
    const layers = [
      ["FRR", "vtysh -c \"show ip route <前缀>\"", "控制面算出来了吗？"],
      ["Linux 内核", "ip route / ip neigh", "内核装上了吗？邻居解析了吗？"],
      ["APPL_DB", "redis-cli -n 0 hgetall 'ROUTE_TABLE:<前缀>'", "orchagent 的输入到了吗？"],
      ["orchagent", "swss.rec · syslog", "收到了吗？处理成功了吗？"],
      ["ASIC_DB", "redis-cli -n 1 --scan --pattern '…<前缀>*'", "SAI 对象建出来了吗？"],
      ["syncd / SAI", "sairedis.rec · syslog", "厂商 SAI 接受了吗？"],
      ["硬件", "show interfaces counters · 厂商工具", "包真的按预期转发了吗？"],
    ];
    layers.forEach(([n, cmd, q], i) => {
      const y = 1.45 + i * 0.5, hot = i === 2 || i === 4;
      k.box(s, { x: 0.55, y, w: 1.4, h: 0.42, text: n, font: M, size: 9, bold: true, fill: hot ? C.teal : C.navy, color: C.white, line: null });
      k.rect(s, { x: 2.0, y, w: 4.55, h: 0.42, sh: false });
      s.addText([t(cmd, { fontFace: M, fontSize: 8, color: C.tealD }), t("   " + q, { fontSize: 8.5, color: C.body })], { x: 2.1, y, w: 4.4, h: 0.42, fontFace: B, valign: "middle", margin: 0 });
    });
    k.punch(s, { x: 6.75, y: 1.45, w: 2.7, h: 3.45, label: "先二分", size: 12, text: [br("先比 APPL_DB 和 ASIC_DB"), br(" ", { fontSize: 6 }), br("APPL 有、ASIC 无"), br("→ 问题在 orchagent"), br(" ", { fontSize: 6 }), br("APPL 也没有"), t("→ 往上查 FRR / fpmsyncd")] });
  }

  // 5 EVIDENCE
  {
    const s = k.content("PART A  ·  02  ·  EVIDENCE", "四类证据，各回答一个问题");
    const ev = [
      ["LuInbox", "swss.rec", "orchagent 收到了什么？", "/var/log/swss/swss.rec — APPL_DB 每一次 SET / DEL，带毫秒时间戳"],
      ["LuSend", "sairedis.rec", "orchagent 下发了什么？", "/var/log/swss/sairedis.rec — 每一次 SAI 调用、返回和通知"],
      ["LuScrollText", "syslog", "各进程说了什么？", "/var/log/syslog — ERR / WARN / NOTICE；按进程名和函数名过滤"],
      ["LuDatabase", "Redis 当前状态", "现在是什么样？", "APPL(0) · ASIC(1) · COUNTERS(2) · CONFIG(4) · STATE(6)"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, h1, q, d] = ev[i];
      await k.card(s, { x: i % 2 ? 5.075 : 0.55, y: i < 2 ? 1.45 : 3.3, w: 4.375, h: 1.7, ic, title: h1, titleSize: 13, bodySize: 9.5, body: [br(q, { bold: true, color: C.tealD }), t(d)] });
    }
  }

  // 6 LOG LEVELS
  {
    const s = k.content("PART A  ·  03  ·  LOG LEVEL", "默认日志级别下，很多关键线索是看不到的");
    k.table(s, [
      ["orchagent 里的日志（INFO 级别）", "出处"],
      ["Failed to get next hop %s for %s, resolving neighbor", "RouteOrch::addRoute"],
      ["Router interface doesn't exist on %s", "NeighOrch::doTask"],
      ["Failed to create new next hop group. Reaching maximum number of next hop groups", "RouteOrch::addNextHopGroup"],
      ["Interface down for NH %s, skip this NH", "RouteOrch"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [6.2, 2.7], rowH: 0.36, fontSize: 9, monoCols: [0, 1] });
    k.code(s, { x: 0.55, y: 3.45, w: 5.4, h: 1.6, size: 8, file: "临时调高 → 复现 → 调回", src: `
$ redis-cli -n 4 hget 'LOGGER|orchagent' LOGLEVEL
[[NOTICE]]                         // lab 默认值
$ swssloglevel -l INFO -c orchagent
$ swssloglevel -l NOTICE -c orchagent` });
    k.strip(s, { x: 6.15, y: 3.45, w: 3.3, h: 1.6, size: 9.5, text: "默认只输出 NOTICE 及以上。上面这些「还没准备好」的 INFO 日志恰恰最有用，复现前记得先调高级别。" });
  }

  // 7 TASK STATES
  {
    const s = k.content("PART A  ·  04  ·  TASK STATES", "回顾：orchagent 的任务去哪了");
    k.box(s, { x: 0.55, y: 1.5, w: 2.0, h: 0.6, text: "Consumer.m_toSync", font: M, size: 9, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.arrow(s, 2.57, 1.8, 2.95, 1.8, C.teal, 2);
    k.box(s, { x: 3.0, y: 1.5, w: 1.6, h: 0.6, text: "doTask()", font: M, size: 10, bold: true, fill: C.navy, color: C.tealL, line: null });
    const outs = [
      ["成功", "erase 出队", C.teal],
      ["返回 false / need_retry", "留在 m_toSync，下次 select 循环再试", C.navy],
      ["有明确约束", "转入 RetryCache，等约束满足再放回", C.navy],
      ["失败 / 非法", "erase 并打日志（可能就此丢失）", "DC2626"],
    ];
    outs.forEach(([a, b, c], i) => {
      const y = 1.45 + i * 0.72;
      k.arrow(s, 4.62, 1.8, 5.0, y + 0.3, C.line, 1.25);
      k.box(s, { x: 5.05, y, w: 1.9, h: 0.6, text: a, size: 9, bold: true, fill: c, color: C.white, line: null });
      s.addText(b, { x: 7.05, y, w: 2.4, h: 0.6, fontFace: B, fontSize: 9, color: C.body, valign: "middle", margin: 0 });
    });
    k.punch(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, label: "排障含义", labelW: 1.0, size: 11, text: "「APPL_DB 有、ASIC_DB 没有」，多半是任务一直卡在 m_toSync 里等依赖" });
    s.addText("APPL_DB 的一条 SET 进来后，会落到右边四种结局之一", { x: 0.55, y: 2.4, w: 4.1, h: 0.6, fontFace: B, fontSize: 9.5, italic: true, color: C.muted, margin: 0 });
  }

  // 8 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  CASE 1", "案例 1：FRR 有，芯片里没有", "静态路由的下一跳不存在，会发生什么？");

  // 9 CASE1 REPRO
  {
    const s = k.content("CASE 1  ·  REPRODUCE", "复现：加一条下一跳「不存在」的静态路由");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 8, file: "leaf1（12-08 03:26:17）", src: `
$ vtysh -c 'conf t' -c 'ip route [[172.16.50.0/24 192.168.1.50]]'

$ vtysh -c 'show ip route 172.16.50.0/24'
Routing entry for 172.16.50.0/24
  Known via "static", distance 1, metric 0, [[best]]
  Last update 00:00:06 ago
  * 192.168.1.50, via Vlan101, weight 1

// 192.168.1.50 在 Vlan101 网段内，但这台主机并不存在` });
    await k.card(s, { x: 6.35, y: 1.45, w: 3.1, h: 1.7, ic: "LuFlaskConical", title: "为什么这样设计", titleSize: 12, bodySize: 9.5, body: "下一跳在直连网段内，FRR 认为可达；但 ARP 永远解析不到" });
    await k.card(s, { x: 6.35, y: 3.3, w: 3.1, h: 1.75, ic: "LuEye", title: "表面现象", titleSize: 12, bodySize: 9.5, body: "FRR 显示 best，看起来一切正常；但发往 172.16.50.x 的流量不通" });
  }

  // 10 CASE1 LAYERS
  {
    const s = k.content("CASE 1  ·  LAYER BY LAYER", "逐层检查：断在哪一层？");
    k.table(s, [
      ["层", "检查命令", "结果", "证据"],
      ["FRR", "vtysh show ip route", OK, "best，via Vlan101"],
      ["内核", "ip route show 172.16.50.0/24", OK, "nhid 66 via 192.168.1.50 dev Vlan101 proto static"],
      ["APPL_DB", "hgetall ROUTE_TABLE:172.16.50.0/24", OK, "nexthop 192.168.1.50 · ifname Vlan101 · protocol 0xc4"],
      ["swss.rec", "grep 172.16.50", OK, "03:26:17.934693 ROUTE_TABLE:172.16.50.0/24 SET"],
      ["ASIC_DB", "--scan --pattern '…ROUTE_ENTRY:*172.16.50.0*'", NO, "（空）"],
      ["sairedis.rec", "grep -c 172.16.50", NO, "0"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.15, 3.1, 0.95, 3.7], rowH: 0.38, fontSize: 9, firstColAccent: true, monoCols: [1, 3] });
    k.punch(s, { x: 0.55, y: 4.2, w: 8.9, h: 0.85, label: "定位", labelW: 0.7, size: 12.5, text: "orchagent 收到了，却一次 SAI 调用都没发 → 问题卡在 RouteOrch 内部" });
  }

  // 11 CASE1 ROOT CAUSE
  {
    const s = k.content("CASE 1  ·  ROOT CAUSE", "读代码：单个 IP 下一跳的分支");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "orchagent/routeorch.cpp  addRoute()（节选）", src: `
else if (nextHops.getSize() == 1) {
    const NextHopKey& nexthop = *nextHops.getNextHops().begin();
    if (nexthop.isIntfNextHop()) { ... }      // 直连
    else {
        if (m_neighOrch->[[hasNextHop]](nexthop)) {
            next_hop_id = m_neighOrch->getNextHopId(nexthop);
            ...
        }
        else {
            SWSS_LOG_INFO("Failed to get next hop %s for %s, "
                          "resolving neighbor", ...);
            m_neighOrch->[[resolveNeighbor]](nexthop);
            return false;        // 留在 m_toSync，下次再试
        }
    }
}` });
    k.code(s, { x: 6.15, y: 1.45, w: 3.3, h: 2.35, size: 7.5, file: "旁证", src: `
$ redis-cli -n 0 hgetall \\
  NEIGH_RESOLVE_TABLE:Vlan101:192.168.1.50
mac  00:00:00:00:00:00
$ ip neigh show 192.168.1.50
192.168.1.50 dev Vlan101 [[FAILED]]
// swss.rec 03:26:21
NEIGH_TABLE:Vlan101:192.168.1.50|DEL` });
    k.strip(s, { x: 6.15, y: 3.95, w: 3.3, h: 1.1, size: 9, text: "NeighOrch 请求解析 → nbrmgrd 让内核发 ARP → 无人应答 → 下一跳永远不存在" });
  }

  // 12 CASE1 CONCLUSION
  {
    const s = k.content("CASE 1  ·  CONCLUSION", "结论与同类问题");
    k.punch(s, { x: 0.55, y: 1.45, w: 4.3, h: 1.6, label: "根因", size: 12, text: "下一跳的 ARP 解析失败，RouteOrch 拿不到 NEXT_HOP，路由一直挂在 m_toSync 里。" });
    k.strip(s, { x: 0.55, y: 3.2, w: 4.3, h: 1.85, size: 9.5, text: [br("怎么修", { bold: true, color: C.tealD }), br("确认下一跳主机在线、VLAN 成员正确、FDB 学到了它的 MAC；或改用正确的下一跳。"), br(" ", { fontSize: 4 }), t("lab 中 03:26:24 删除了这条路由，swss.rec 记录 DEL，环境已恢复。")] });
    k.table(s, [
      ["同样表现为「APPL 有、ASIC 无」", "原因"],
      ["下一跳邻居未解析", "本案例"],
      ["出接口的 RIF 还没建", "getRouterIntfsId() 返回空"],
      ["出接口 down", "NHFLAGS_IFDOWN，跳过"],
      ["NhgOrch 的组不存在", "nhg_index 找不到"],
      ["ECMP 组已满", "addTempRoute 随机单路径"],
    ], { x: 5.05, y: 1.45, w: 4.4, colW: [2.2, 2.2], rowH: 0.42, fontSize: 9, firstColAccent: true });
  }

  // 13 DIVIDER C
  k.divider("div_l3.jpg", "PART C  ·  CASE 2", "案例 2：一条链路断了", "shutdown 一个上联口，ECMP 怎么从 4 条变成 3 条？");

  // 14 CASE2 REPRO
  {
    const s = k.content("CASE 2  ·  REPRODUCE", "复现：shutdown leaf1 的 Ethernet0（连 spine1）");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "leaf1（12-08 03:26:48）", src: `
$ config interface [[shutdown]] Ethernet0
$ redis-cli -n 0 hget 'ROUTE_TABLE:192.168.2.0/24' nexthop
10.0.2.0,10.0.3.0,10.0.4.0                     // 少了 10.0.1.0

$ vtysh -c 'show ip route 192.168.2.0/24'
    10.0.1.0, via Ethernet0 [[inactive]], weight 1
  * 10.0.2.0, via Ethernet4, weight 1
  * 10.0.3.0, via Ethernet8, weight 1
  * 10.0.4.0, via Ethernet12, weight 1

$ vtysh -c 'show ip bgp summary'
10.0.1.0  4  65100 ... 00:00:09   [[Active]]       0` });
    k.table(s, [
      ["", "之前", "之后"],
      ["ECMP 成员（ASIC_DB）", "4", "3"],
      ["ROUTE_TABLE 下一跳", "4", "3"],
      ["BGP 10.0.1.0", "Established", "Active"],
      ["PORT_TABLE admin / oper", "up / up", "down / down"],
    ], { x: 6.35, y: 1.45, w: 3.1, colW: [1.5, 0.8, 0.8], rowH: 0.42, fontSize: 8.5, firstColAccent: true });
    s.addText("之后再 startup，约 3 秒恢复 4 条路径", { x: 6.35, y: 3.75, w: 3.1, h: 0.5, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 15 CASE2 RECONSTRUCT
  {
    const s = k.content("CASE 2  ·  TIMELINE", "从两个录制文件还原时间线");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.15, size: 7.5, file: "技巧：操作前记下行数，之后只看新增部分，并滤掉 get / 查询 / 计数器类记录", src: `
L0=$(wc -l < /var/log/swss/sairedis.rec)      # 操作前
tail -n +$((L0+1)) /var/log/swss/sairedis.rec | grep -vE '\\|[gGqQp]\\|'` });
    k.table(s, [
      ["时间", "记录", "事件"],
      ["49.053", "swss.rec", "PORT_TABLE:Ethernet0  admin_status:down"],
      ["49.055", "sairedis", "s  PORT …004  ADMIN_STATE=false"],
      ["49.071", "swss.rec", "ROUTE_TABLE:10.0.1.0/31  DEL（直连网段消失）"],
      ["49.075", "sairedis", "n  port_state_change  OPER_STATUS_DOWN"],
      ["49.088", "sairedis", "r  NEXT_HOP_GROUP_MEMBER …5f8（指向 10.0.1.0）"],
      ["49.236", "swss.rec", "ROUTE_TABLE 多条路由  nexthop 变为 3 个"],
      ["49.237 – 49.252", "sairedis", "c 新组 …5fd → S 路由改指向 → r 旧组 → r NEXT_HOP → r NEIGHBOR"],
    ], { x: 0.55, y: 2.75, w: 8.9, colW: [1.4, 1.1, 6.4], rowH: 0.29, fontSize: 8.5, firstColAccent: true, monoCols: [0, 2] });
  }

  // 16 CASE2 TWO-PHASE
  {
    const s = k.content("CASE 2  ·  ANALYSIS", "两段收敛：数据面先切，控制面后到");
    const x0 = 0.75, x1 = 9.25, t0 = 0, t1 = 240;
    const X = (ms) => x0 + (x1 - x0) * (ms - t0) / (t1 - t0);
    k.line(s, x0, 2.35, x1, 2.35, C.navy, 2);
    [0, 60, 120, 180, 240].forEach((m) => s.addText(`${m} ms`, { x: X(m) - 0.4, y: 2.42, w: 0.8, h: 0.2, fontFace: M, fontSize: 7.5, color: C.muted, align: "center", margin: 0 }));
    const marks = [
      [0, "SAI 端口 admin down", C.navy, 1.45],
      [20, "芯片通知 oper down", C.navy, 1.85],
      [33, "删除 ECMP 成员\n（数据面已切走）", C.teal, 2.7],
      [181, "BGP 下发 3 条下一跳", C.navy, 1.45],
      [197, "清理旧组 / 下一跳 / 邻居", C.navy, 2.7],
    ];
    marks.forEach(([m, label, c, y]) => {
      s.addShape(pres.shapes.OVAL, { x: X(m) - 0.08, y: 2.27, w: 0.16, h: 0.16, fill: { color: c }, line: { color: C.white, width: 1 } });
      const above = y < 2.35;
      k.line(s, X(m), above ? y + 0.38 : 2.43, X(m), above ? 2.27 : y, c, 1);
      s.addText(label, { x: Math.min(Math.max(X(m) - 0.9, 0.55), 7.65), y, w: 1.8, h: 0.38, fontFace: B, fontSize: 8.5, bold: true, color: c === C.teal ? C.tealD : C.ink, align: "center", valign: above ? "bottom" : "top", margin: 0 });
    });
    await k.card(s, { x: 0.55, y: 3.35, w: 4.375, h: 1.7, ic: "LuZap", title: "本地快切（orchagent）", titleSize: 12, bodySize: 9.5, body: "PortsOrch → NeighOrch 打 IFDOWN → RouteOrch 删成员。oper down 后约 13 ms" });
    await k.card(s, { x: 5.075, y: 3.35, w: 4.375, h: 1.7, ic: "LuNetwork", title: "控制面收敛（BGP）", titleSize: 12, bodySize: 9.5, body: "BGP 邻居断开，FRR 重算后下发新路由，约 160 ms 后到达。远端故障本端口不 down 时，要靠 BFD 或 hold timer" });
  }

  // 17 CASE2 PITFALLS
  {
    const s = k.content("CASE 2  ·  PITFALLS", "陷阱：不是所有命令都是实时的");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 1.9, size: 8, file: "shutdown 后 8 秒执行", src: `
$ crm show resources all
nexthop_group_member   [[4]]   16000
nexthop_group          1     400
// 实际 ASIC_DB 里只剩 3 个成员` });
    k.strip(s, { x: 0.55, y: 3.5, w: 4.6, h: 1.55, size: 9.5, text: [br("原因", { bold: true, color: C.tealD }), t("crm show 读的是 COUNTERS_DB 中周期刷新的数据（默认 300 秒），不是实时值。判断「现在」要直接查 ASIC_DB。")] });
    k.rows(s, [
      ["CRM 计数有延迟", "默认轮询周期 300 秒"],
      ["OID 会变", "恢复后 NHG 变成 …5fd、…602"],
      ["计数器全是 N/A", "lab 没开计数器轮询（见 09）"],
      ["别只看一层", "FRR 正常不代表芯片正常"],
    ], { x: 5.35, y: 1.45, w: 4.1, rowH: 0.82, gap: 0.1, hot: [0], titleSize: 10.5, bodySize: 9 });
  }

  // 18 DIVIDER D
  k.divider("div_pipe.jpg", "PART D  ·  CASE 3", "案例 3：syslog 里刷屏的 SAI 错误", "上千条一模一样的 ERR，真正的线索在哪？");

  // 19 CASE3 SYMPTOM
  {
    const s = k.content("CASE 3  ·  SYMPTOM", "现象：ERR 日志按函数统计");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "leaf1$ grep ' ERR ' /var/log/syslog | 按进程 + 函数统计（截至 12-08）", src: `
   [[2304]] #orchagent start
    130 #syncd processQuadEvent
     26 #syncd vs_create_hostif_tap_interface
     26 #syncd sendApiResponse
     26 #syncd ifup
     26 #syncd create
     26 #syncd bulkGet
     26 #orchagent initializePortMtuBulk
     26 #orchagent [[handleSaiFailure]]
     26 #orchagent create` });
    k.code(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.85, size: 7.5, file: "最多的那条", src: `
ERR #orchagent: :- start:
  Encountered failure in
  create operation,
  SAI API: SAI_API_HOSTIF,
  status: SAI_STATUS_FAILURE` });
    k.strip(s, { x: 6.15, y: 3.45, w: 3.3, h: 1.6, size: 9.5, text: [br("注意数字", { bold: true, color: C.tealD }), t("一连串 26 很整齐：同一批对象各失败一次。2304 条则是同一个错误被反复打印。")] });
  }

  // 20 CASE3 FIRST ERROR
  {
    const s = k.content("CASE 3  ·  FIND THE FIRST", "找「第一条」：11-30 03:32:30");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.6, size: 7.5, file: "按时间排序，看最早的几条", src: `
03:32:30.389819 ERR #orchagent: initializePortMtuBulk: Failed to get mtu value from SAI for Port 1000000000148
03:32:30.423253 ERR #syncd: ifup: ioctl SIOCGIFFLAGS on socket 129 [[vEthernet24]] failed, err -1
03:32:30.423321 ERR #syncd: vs_create_hostif_tap_interface: [[ifup failed on vEthernet24]]
03:32:30.425852 ERR #orchagent: create: create status: SAI_STATUS_FAILURE
03:32:30.425868 ERR #orchagent: handleSaiFailure: Encountered failure in create operation, SAI API: SAI_API_HOSTIF` });
    k.rows(s, [
      ["容器里只有 6 条数据链路", "ip link 只有 eth1 – eth6，对应已连线的 6 个端口"],
      ["其余 26 个端口无处可绑", "vs 为 Ethernet24 等建 tap 口时 ifup 失败"],
      ["syncd 返回 FAILURE", "orchagent 创建 HOSTIF 失败，每个端口一次，共 26 次"],
    ], { x: 0.55, y: 3.2, w: 5.4, rowH: 0.55, gap: 0.08, hot: [0], titleSize: 9.5, bodySize: 8.5 });
    k.code(s, { x: 6.15, y: 3.2, w: 3.3, h: 1.85, size: 7.5, file: "ASIC_DB 中成功的 HOSTIF", src: `
Ethernet0  Ethernet4  Ethernet8
Ethernet12 Ethernet16 Ethernet20
// 正好是连了线的 6 个口` });
  }

  // 21 CASE3 CODE
  {
    const s = k.content("CASE 3  ·  CODE", "为什么一条错误会重复 2304 次");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 2.5, size: 7.5, file: "saihelper.cpp  handleSaiFailure()（精简）", src: `
string errorString = "Encountered failure in " + oper
    + " operation, SAI API: " + s_api + ", status: " + s_status;
[[setSaiFailureStatus]](true, errorString);  // 记住这个错误
SWSS_LOG_ERROR("%s", errorString.c_str());
event_publish(..., "sai-operation-failure", ...);
attr.value.s32 = SAI_REDIS_NOTIFY_SYNCD_INVOKE_DUMP;
sai_switch_api->set_switch_attribute(...);  // 触发 SAI dump
if (abort_on_failure) abort();` });
    k.code(s, { x: 5.35, y: 1.45, w: 4.1, h: 2.5, size: 7.5, file: "orchdaemon.cpp  OrchDaemon::start()", src: `
if (diff.count() >= SELECT_TIMEOUT) {
    ...
    // 之前有过不可恢复的 SAI 失败，
    // 就周期性地再打一遍
    if ([[getSaiFailureStatus]](orchHealthError))
        SWSS_LOG_ERROR("%s", ...);
}` });
    k.punch(s, { x: 0.55, y: 4.1, w: 4.6, h: 0.95, label: "结论", size: 11, text: "lab 环境特性，不影响已连线的 6 个端口。" });
    k.strip(s, { x: 5.35, y: 4.1, w: 4.1, h: 0.95, size: 9, text: "在真实设备上：说明厂商 SAI 拒绝了请求，收集 /var/log/sai_failure_dump 和 techsupport 找厂商" });
  }

  // 22 DIVIDER E
  k.divider("div_adv.jpg", "PART E  ·  CASE 4 & PLAYBOOK", "案例 4：资源告警 + 速查", "硬件表快满了，orchagent 怎么提醒你？");

  // 23 CASE4 CRM
  {
    const s = k.content("CASE 4  ·  CRM THRESHOLD", "复现：把路由表告警阈值调到 20 条");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 2.15, size: 7.5, file: "leaf1（12-08 03:27:38，结束后已恢复）", src: `
$ redis-cli -n 4 hset 'CRM|Config' polling_interval 10 \\
    ipv4_route_threshold_type used \\
    ipv4_route_high_threshold 20 ipv4_route_low_threshold 10
// 10 秒后 syslog：
WARNING #orchagent: checkCrmThresholds: IPV4_ROUTE
  [[THRESHOLD_EXCEEDED]] for TH_USED 0% Used count 22
  free count 100000` });
    k.code(s, { x: 0.55, y: 3.75, w: 5.6, h: 1.3, size: 7.5, file: "crmorch.cpp", src: `
if ((utilization >= res.highThreshold) &&
    (cnt.exceededLogCounter < CRM_EXCEEDED_MSG_MAX))   // 最多告警 10 次
    SWSS_LOG_WARN("%s THRESHOLD_EXCEEDED for %s ...");` });
    k.punch(s, { x: 6.35, y: 1.45, w: 3.1, h: 1.95, label: "意外发现", size: 11, text: "改回阈值后没有 THRESHOLD_CLEAR：修改阈值类型会把告警计数清零，见 crmorch.cpp 约 500 行。" });
    k.strip(s, { x: 6.35, y: 3.55, w: 3.1, h: 1.5, size: 9, text: [br("生产建议", { bold: true, color: C.tealD }), t("用 percentage 类型监控各张表，85% 告警；看到 EXCEEDED 就要查是谁在涨。")] });
  }

  // 24 MORE ISSUES
  {
    const s = k.content("PLAYBOOK  ·  01  ·  MORE ISSUES", "更多典型问题：现象 → 日志关键字 → 代码位置");
    k.table(s, [
      ["现象", "日志关键字（级别）", "代码位置"],
      ["接口 IP 不生效", "Rejecting interface … overlaps with interface …（ERR）", "IntfsOrch::setIntf"],
      ["邻居进不了 ASIC", "Router interface doesn't exist on …（INFO）", "NeighOrch::doTask"],
      ["路由不下发", "Failed to get next hop … resolving neighbor（INFO）", "RouteOrch::addRoute"],
      ["ECMP 只走一条路径", "Reaching maximum number of next hop groups（INFO）", "RouteOrch::addNextHopGroup"],
      ["跳过某个下一跳", "Interface down for NH …（INFO）", "RouteOrch"],
      ["表满后一直重试", "SAI 返回 TABLE_FULL → task_need_retry", "handleSaiCreateStatus"],
      ["SAI 调用失败", "Encountered failure in … operation（ERR）", "handleSaiFailure"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.75, 4.6, 2.55], rowH: 0.38, fontSize: 8.5, firstColAccent: true, monoCols: [1, 2] });
    s.addText("这些场景未在 lab 中逐一复现，关键字取自 sonic-swss 源码", { x: 0.55, y: 4.6, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 25 DECISION TREE
  {
    const s = k.content("PLAYBOOK  ·  02  ·  DECISION TREE", "流量不通？按这个顺序问");
    const qs = ["FRR 有路由？", "APPL_DB 有？", "ASIC_DB 有？", "邻居 / 下一跳在 ASIC？", "端口 up？计数正常？"];
    const no = ["查 BGP、配置", "查 zebra / fpmsyncd", "orchagent 依赖、日志", "ARP / NDP、VLAN、FDB", "物理层、光模块"];
    qs.forEach((q, i) => {
      const x = 0.55 + i * 1.8;
      k.box(s, { x, y: 1.6, w: 1.6, h: 0.75, text: q, size: 9.5, bold: true, fill: C.navy, color: C.white, line: null });
      if (i < 4) k.arrow(s, x + 1.62, 1.975, x + 1.78, 1.975, C.teal, 2);
      k.arrow(s, x + 0.8, 2.35, x + 0.8, 2.85, "DC2626", 1.5);
      s.addText("否", { x: x + 0.85, y: 2.47, w: 0.3, h: 0.22, fontFace: B, fontSize: 8, bold: true, color: "DC2626", margin: 0 });
      k.box(s, { x, y: 2.85, w: 1.6, h: 0.8, text: no[i], size: 9, fill: C.white, color: C.ink, line: C.line });
    });
    s.addText([t("→ 是", { color: C.tealD, bold: true }), t("      ↓ 否", { color: "DC2626", bold: true })], { x: 7.45, y: 1.28, w: 2.0, h: 0.25, fontFace: B, fontSize: 9, align: "right", margin: 0 });
    k.punch(s, { x: 0.55, y: 3.95, w: 8.9, h: 1.1, label: "经验", size: 12, text: "大多数「配了不生效」卡在第 3 步：orchagent 收到了，但在等某个依赖。把日志调到 INFO，问题通常一眼可见。" });
  }

  // 26 COMMANDS
  {
    const s = k.content("PLAYBOOK  ·  03  ·  CHEAT SHEET", "排障命令速查");
    k.table(s, [
      ["想知道", "命令"],
      ["FRR 的路由", "vtysh -c \"show ip route <前缀>\""],
      ["orchagent 收到的", "redis-cli -n 0 hgetall 'ROUTE_TABLE:<前缀>' · grep '<key>' /var/log/swss/swss.rec"],
      ["orchagent 下发的", "redis-cli -n 1 --scan --pattern 'ASIC_STATE:*<关键字>*' · grep … sairedis.rec"],
      ["待解析的邻居", "redis-cli -n 0 keys 'NEIGH_RESOLVE_TABLE*' · ip neigh"],
      ["SAI 报错", "grep -E 'ERR #(orchagent|syncd)' /var/log/syslog | head"],
      ["资源水位", "crm show resources all（有延迟）· crm show thresholds all"],
      ["调日志级别", "swssloglevel -l INFO -c orchagent"],
      ["端口状态", "redis-cli -n 0 hmget PORT_TABLE:<口> admin_status oper_status"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.8, 7.1], rowH: 0.37, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
  }

  // 27 CHECKLIST
  {
    const s = k.content("PLAYBOOK  ·  04  ·  ESCALATION", "求助前，准备好这些");
    k.rows(s, [
      ["现象 + 精确时间点", "哪个前缀 / 端口不通，从几点开始；有了时间才能对齐日志"],
      ["逐层检查的结果", "像案例 1 那样列出 FRR / APPL / ASIC 各层有没有"],
      ["相关记录片段", "swss.rec、sairedis.rec、syslog 中该时间段的相关行"],
      ["show techsupport 打包", "包含日志、录制文件和各 Redis 库的转储"],
      ["复现步骤", "最小化的配置与操作序列，最好能在 vs 上复现"],
    ], { x: 0.55, y: 1.45, w: 6.0, rowH: 0.62, gap: 0.08, hot: [1] });
    k.punch(s, { x: 6.75, y: 1.45, w: 2.7, h: 3.42, label: "LAB 声明", size: 11.5, text: "本讲 4 个案例都在 leaf1 上实际执行：静态路由已删除、Ethernet0 已 startup、CRM 配置已清空，BGP 4 个邻居全部恢复。" });
  }

  // 28 TAKEAWAYS
  k.takeaways([
    ["先分层", "比较 APPL_DB 与 ASIC_DB，一步判断问题在 orchagent 前还是后。"],
    ["四类证据", "swss.rec 看输入、sairedis.rec 看输出、syslog 看报错、Redis 看现状。"],
    ["调日志级别", "「等依赖」类线索都是 INFO，默认看不到。"],
    ["找第一条", "重复上千次的错误只是回声，最早那条才指向根因。"],
    ["不轻信汇总", "CRM、show 命令可能有延迟，实时状态以 ASIC_DB 为准。"],
  ]);

  // 29 Q&A
  k.qa("cover_debug.jpg", "下一讲", "05 PortsOrch", "主线到此结束，进入深入篇：端口从平台配置到 SAI 对象的完整生命周期，以及 LAG、VLAN 和 oper status 通知。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
