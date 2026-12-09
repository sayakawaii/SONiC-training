const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "07-Route-Path-Training.pptx");
const k = createKit({ title: "路由下发路径 Training", foot: "路由下发路径  —  Training" });
const { pres } = k;

const OK = { text: "✔", options: { bold: true, color: C.tealD, align: "center" } };
const NO = { text: "✘", options: { bold: true, color: "DC2626", align: "center" } };

function flowBox(s, x, y, w, h, text, dark = true, size = 9) {
  k.box(s, { x, y, w, h, text, font: M, size, bold: true, fill: dark ? C.navy : C.white, color: dark ? C.white : C.ink, line: dark ? null : C.line });
}

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_route.jpg", eyebrow: "SONiC TRAINING  ·  DEEP DIVE", title: "路由下发路径", sub: "从 bgpd 到 APPL_DB：FRR、FPM 与 fpmsyncd",
    quote: [br("FRR 里显示 offloaded，"), t("不等于", { bold: true, color: C.tealL }), t("芯片里已经有这条路由。")],
    tags: "zebra RIB  ·  dplane_fpm_sonic  ·  FPM / TCP 2620  ·  fpmsyncd  ·  ROUTE_TABLE  ·  offload",
    note: "源码：sonic-swss fpmsyncd/ · sonic-buildimage dplane_fpm_sonic.c；实验：SONiC Lab leaf3（2026-12-08，已恢复原状）",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "全景", "5 个进程、真实启动参数、FRR 关键配置", "P4 – P6", "LuMap"],
    ["B", "zebra 与 FPM", "dplane、FPM 格式、内核与 FPM 路由", "P8 – P11", "LuCable"],
    ["C", "fpmsyncd", "分发、字段、四张表、ZMQ、warm restart", "P13 – P19", "LuCpu"],
    ["D", "回执与时延", "两种 offload 回执，本机与跨 fabric 时延", "P21 – P24", "LuTimer"],
    ["E", "实战与速查", "leaf3 动手、典型问题、命令速查", "P26 – P28", "LuWrench"],
  ], "《L3 转发链》讲的是 APPL_DB 往下；本讲补上半程：路由是怎么进入 APPL_DB 的。", 2);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  OVERVIEW", "全景：上半程", "BGP 选出最佳路径之后，到 ROUTE_TABLE 出现一行");

  // 4 PIPELINE
  {
    const s = k.content("PART A  ·  01  ·  PIPELINE", "一条 BGP 路由的上半程：5 个环节");
    const names = ["bgpd\n选最佳路径", "zebra\nRIB / FIB 选择", "dplane_fpm_sonic\nzebra 内的模块", "fpmsyncd\nRouteSync", "APPL_DB\nROUTE_TABLE"];
    names.forEach((n, i) => {
      const x = 0.55 + i * 1.85;
      flowBox(s, x, 1.55, 1.5, 0.8, n, i !== 4, 8.5);
      if (i < 4) k.arrow(s, x + 1.52, 1.95, x + 1.83, 1.95, C.teal, 2);
    });
    s.addText("FPM · TCP 2620", { x: 5.35, y: 1.25, w: 1.2, h: 0.25, fontFace: M, fontSize: 7.5, bold: true, color: C.tealD, align: "center", margin: 0 });
    k.arrow(s, 3.15, 2.37, 3.15, 2.85, C.muted, 1.5);
    k.box(s, { x: 2.4, y: 2.85, w: 1.5, h: 0.6, text: "Linux 内核 FIB\nKernel provider", size: 8.5, fill: C.white, color: C.body, line: C.line });
    const low = [["RouteOrch", 8.3], ["ASIC_DB", 6.95], ["syncd", 5.6], ["ASIC", 4.25]];
    k.arrow(s, 8.7, 2.37, 8.7, 2.85, C.muted, 1.5);
    low.forEach(([n, x], i) => {
      k.box(s, { x, y: 2.85, w: 1.15, h: 0.6, text: n, font: M, size: 8.5, fill: "E2E8F0", color: C.muted, line: null });
      if (i < 3) k.arrow(s, x - 0.02, 3.15, x - 0.18, 3.15, C.muted, 1.25);
    });
    s.addText("下半程已在《L3 转发链》讲过，本讲不重复", { x: 4.25, y: 3.5, w: 5.2, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, align: "center", margin: 0 });
    k.punch(s, { x: 0.55, y: 4.0, w: 8.9, h: 1.05, label: "本讲范围", size: 13, text: "zebra 把同一份路由同时交给内核和 FPM；RouteOrch 只认 ROUTE_TABLE，它也是本讲的终点。" });
  }

  // 5 PROCESS ARGS
  {
    const s = k.content("PART A  ·  02  ·  PROCESSES", "lab 中的真实启动参数（leaf3）");
    k.table(s, [
      ["进程", "ps 中的参数", "含义"],
      ["zebra", "-A 127.0.0.1", "vty 只监听本机"],
      ["", "-s 90000000", "netlink 接收缓冲区约 90 MB（--nl-bufsize）"],
      ["", "-M dplane_fpm_sonic", "加载 SONiC 的 FPM dataplane 模块"],
      ["", "--asic-offload=notify_on_offload", "等到 offload 通知，才告诉上层协议路由已安装"],
      ["bgpd", "-A 127.0.0.1", "BGP 守护进程，选路后交给 zebra"],
      ["fpmsyncd", "（无参数）", "监听 127.0.0.1:2620，等 zebra 来连"],
      ["orchagent", "-d /var/log/swss -b 8192 -s -m <mac>", "没有 -F（FIB suppress）、也没有 -q（ZMQ）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.1, 3.4, 4.4], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    k.code(s, { x: 0.55, y: 4.0, w: 5.6, h: 1.05, size: 7.5, file: "leaf3$ ss -tnp | grep 2620 ; ss -tnlp | grep 2620", src: `
ESTAB  127.0.0.1:49976  127.0.0.1:2620  users:(("[[zebra]]",pid=524))
ESTAB  127.0.0.1:2620   127.0.0.1:49976 users:(("fpmsyncd",pid=348))
LISTEN 127.0.0.1:2620   backlog 2       users:(("[[fpmsyncd]]",pid=348))` });
    k.strip(s, { x: 6.35, y: 4.0, w: 3.1, h: 1.05, size: 9, text: "fpmsyncd 是服务端，zebra 是客户端；fpmsyncd 03:32:35 开始等，zebra 20 秒后连上" });
  }

  // 6 FRR CONFIG
  {
    const s = k.content("PART A  ·  03  ·  FRR CONFIG", "FRR 里和下发有关的 5 行配置");
    k.code(s, { x: 0.55, y: 1.45, w: 4.1, h: 2.45, size: 7.5, file: "leaf3$ vtysh -c 'show running-config'", src: `
[[zebra nexthop-group keep 1]]
[[fpm address 127.0.0.1]]
[[no fpm use-next-hop-groups]]
!
router bgp 65103
 address-family ipv4 unicast
  network 10.255.2.3/32
  [[network 192.168.3.0/24]]
  [[maximum-paths 8]]` });
    k.code(s, { x: 0.55, y: 4.0, w: 4.1, h: 1.05, size: 7.5, file: "dplane_fpm_sonic.c  fpm_write_config()", src: `
if (!fnc->use_nhg) {
    vty_out(vty, "no fpm use-next-hop-groups\\n");` });
    k.rows(s, [
      ["fpm address 127.0.0.1", "FPM 服务端地址；端口用默认 2620，所以配置里不出现"],
      ["no fpm use-next-hop-groups", "路由消息直接携带下一跳列表，不单独发 NHG 消息"],
      ["zebra nexthop-group keep 1", "不再使用的 NHG 只保留 1 秒（默认 180 秒）"],
      ["network / maximum-paths 8", "宣告本地网段；ECMP 最多 8 条，lab 实际 4 条"],
    ], { x: 4.85, y: 1.45, w: 4.6, rowH: 0.82, gap: 0.08, hot: [1], titleSize: 10, bodySize: 9 });
  }

  // 7 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  ZEBRA & FPM", "zebra 与 FPM", "一份路由，两个 dataplane");

  // 8 DPLANE PROVIDERS
  {
    const s = k.content("PART B  ·  01  ·  DPLANE", "zebra 的 dataplane：两个 provider 依次处理");
    flowBox(s, 0.55, 1.55, 1.6, 0.7, "zebra RIB\n路由变化", true, 8.5);
    k.arrow(s, 2.17, 1.9, 2.5, 1.9, C.teal, 2);
    flowBox(s, 2.55, 1.55, 1.6, 0.7, "dplane ctx\n队列", false, 8.5);
    k.arrow(s, 4.17, 1.9, 4.5, 1.9, C.teal, 2);
    flowBox(s, 4.55, 1.55, 1.6, 0.7, "Kernel (1)\nnetlink 到内核", true, 8.5);
    k.arrow(s, 6.17, 1.9, 6.5, 1.9, C.teal, 2);
    flowBox(s, 6.55, 1.55, 1.6, 0.7, "dplane_fpm_sonic (2)\nTCP 到 fpmsyncd", true, 8);
    k.arrow(s, 8.17, 1.9, 8.5, 1.9, C.teal, 2);
    k.box(s, { x: 8.55, y: 1.55, w: 0.9, h: 0.7, text: "结果\n回 zebra", size: 8.5, fill: C.tealBg, color: C.tealD, bold: true, line: null });
    k.code(s, { x: 0.55, y: 2.5, w: 5.0, h: 2.55, size: 7.5, file: "leaf3$ vtysh -c 'show zebra dplane providers' / 'show fpm counters'", src: `
Kernel (1): in: [[91]], q: 0, q_max: 11, out: [[91]]
dplane_fpm_sonic (2): in: [[91]], q: 0, q_max: 11, out: [[91]]
Route updates:            84
Nexthop updates:          17
Route update queue limit: 200
//  show fpm counters
Data plane items processed: 83
Connection closes: 0    Connection errors: 0
Port 2620   Connected Yes   Use Nexthop Groups No
Use Route Replace Semantics   Yes` });
    k.rows(s, [
      ["同一份 ctx", "两个 provider 的 in / out 都是 91"],
      ["Nexthop updates 17", "zebra 仍处理 NHG，FPM 模块把它们丢掉"],
      ["Connection closes 0", "lab 启动以来 FPM 连接从未断过"],
    ], { x: 5.75, y: 2.5, w: 3.7, rowH: 0.78, gap: 0.1, hot: [0], titleSize: 10, bodySize: 9 });
  }

  // 9 FPM ENQUEUE
  {
    const s = k.content("PART B  ·  02  ·  DPLANE_FPM_SONIC", "fpm_nl_enqueue()：哪些消息会发给 fpmsyncd");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "src/sonic-frr/dplane_fpm_sonic/dplane_fpm_sonic.c", src: `
static int fpm_nl_enqueue(struct fpm_nl_ctx *fnc,
                          struct zebra_dplane_ctx *ctx)
{
    // 没配 use-next-hop-groups：NHG 消息直接丢弃
    if ((![[fnc->use_nhg]]) &&
        (op == DPLANE_OP_NH_DELETE || op == DPLANE_OP_NH_INSTALL
         || op == DPLANE_OP_NH_UPDATE))
        return 0;
    // 管理口 down 时 zebra 会删掉 default 表路由
    if (dplane_ctx_get_table(ctx) == [[RT_TABLE_DEFAULT]])
        return 0;
    // UPDATE 改成带 NLM_F_REPLACE 的 INSTALL
    if (fnc->[[use_route_replace]] && op == DPLANE_OP_ROUTE_UPDATE)
        op = DPLANE_OP_ROUTE_INSTALL;

    switch (op) {
    case DPLANE_OP_ROUTE_DELETE:
        rv = netlink_route_multipath_msg_encode([[RTM_DELROUTE]], ...);
    case DPLANE_OP_ROUTE_INSTALL:
        rv = netlink_route_multipath_msg_encode([[RTM_NEWROUTE]], ...);` });
    k.rows(s, [
      ["NHG 消息", "use_nhg 关闭时直接 return 0，fpmsyncd 永远收不到 RTM_NEWNEXTHOP"],
      ["default 表的路由", "table 253 直接丢弃，防止管理口 down 时黑洞"],
      ["Route Replace", "lab 显示 Yes：更新用 REPLACE，不先删后加"],
      ["编码", "复用 zebra 内核路径的 netlink 编码函数"],
    ], { x: 6.15, y: 1.45, w: 3.3, rowH: 0.82, gap: 0.08, hot: [0], titleSize: 10, bodySize: 8.5 });
  }

  // 10 FPM WIRE
  {
    const s = k.content("PART B  ·  03  ·  WIRE FORMAT", "FPM 就是 TCP 上的 netlink");
    const seg = [["version", 0.9, "1 B"], ["msg_type", 0.9, "1 B · 1=netlink"], ["msg_len", 1.0, "2 B · 含头"], ["netlink 消息：nlmsghdr + rtmsg + RTA_DST / RTA_GATEWAY / RTA_MULTIPATH …", 6.1, ""]];
    let x = 0.55;
    seg.forEach(([n, w, d], i) => {
      k.box(s, { x, y: 1.55, w, h: 0.55, text: n, font: i < 3 ? M : B, size: 8.5, bold: true, fill: i < 3 ? C.navy : C.tealBg, color: i < 3 ? C.white : C.tealD, line: null, radius: 0 });
      if (d) s.addText(d, { x, y: 2.13, w, h: 0.22, fontFace: B, fontSize: 7.5, color: C.muted, align: "center", margin: 0 });
      x += w;
    });
    k.code(s, { x: 0.55, y: 2.5, w: 5.4, h: 2.55, size: 7.5, file: "fpmsyncd/fpmlink.cpp", src: `
FpmLink::FpmLink(RouteSync *rsync, unsigned short port) : ...
    addr.sin_port = htons(port);           // FPM_DEFAULT_PORT 2620
    addr.sin_addr.s_addr = htonl([[INADDR_LOOPBACK]]);
    listen(m_server_socket, 2);

void FpmLink::processFpmMessage(fpm_msg_hdr_t* hdr)
{
    if (hdr->msg_type != [[FPM_MSG_TYPE_NETLINK]])
        return;
    nl_hdr = (nlmsghdr *)fpm_msg_data(hdr);
    while (NLMSG_OK(nl_hdr, msg_len)) { ... }   // 一个 FPM 包可含多条` });
    k.rows(s, [
      ["只听本机", "绑定 127.0.0.1，外部无法直连 2620"],
      ["一包多条", "一个 FPM 包里可以有多条 netlink 消息"],
      ["双向", "offload 回执走同一条连接，见 Part D"],
    ], { x: 6.15, y: 2.5, w: 3.3, rowH: 0.78, gap: 0.1, titleSize: 10, bodySize: 9 });
  }

  // 11 KERNEL VS FPM
  {
    const s = k.content("PART B  ·  04  ·  KERNEL VS FPM", "内核路由表 ≠ ROUTE_TABLE");
    k.table(s, [
      ["路由（leaf3）", "内核 main 表", "ROUTE_TABLE", "说明"],
      ["0.0.0.0/0 via eth0", OK, NO, "管理口路由；fpmsyncd 对 eth0 / docker0 一律跳过"],
      ["172.31.254.0/24 dev eth0", OK, NO, "同上，管理网段不进 ASIC"],
      ["10.0.1.4/31 dev Ethernet0", OK, OK, "connected，protocol kernel，nexthop 0.0.0.0"],
      ["10.255.2.3（Loopback0）", NO, OK, "内核放在 local 表；FRR 当 connected 经 FPM 送下"],
      ["192.168.1.0/24（BGP ECMP）", OK, OK, "内核用 nhid 49；ROUTE_TABLE 展开成 4 个下一跳"],
      ["10.0.1.5/32 等本机地址", NO, NO, "SONiC 补丁 0013：local 路由不发 FPM，IP2ME 由 orchagent 自建"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.4, 1.1, 1.1, 4.3], rowH: 0.36, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    k.punch(s, { x: 0.55, y: 4.2, w: 8.9, h: 0.85, label: "排障含义", labelW: 1.0, size: 12, text: "ip route 看到的是内核那一份。判断芯片会装什么，要看 ROUTE_TABLE。" });
  }

  // 12 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  FPMSYNCD", "fpmsyncd 内部", "netlink 进，ROUTE_TABLE 出");

  // 13 MAIN LOOP
  {
    const s = k.content("PART C  ·  01  ·  MAIN LOOP", "main()：accept 一次，然后 select 循环");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "fpmsyncd/fpmsyncd.cpp  main()", src: `
RedisPipeline pipeline(&db, ROUTE_SYNC_PPL_SIZE);
RouteSync sync(&pipeline);
...
while (true) {
    FpmLink fpm(&sync);
    fpm.[[accept]]();                 // 阻塞到 zebra 连上
    s.addSelectable(&fpm);
    s.addSelectable(&netlink);        // RTM_NEWLINK：刷新接口缓存
    if (sync.isSuppressionEnabled())
        s.addSelectable(routeResponseChannel.get());
    bool warmStartEnabled =
        sync.getWarmStartHelper().checkAndStart();
    while (true) {
        s.select(&temps, gSelectTimeout);
        ...
        [[flushPipeline]](pipeline);
    }
}   // FpmConnectionClosedException：重新 accept` });
    await k.card(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.75, ic: "LuLayers", title: "攒批写 Redis", titleSize: 12, bodySize: 9, body: [br("写操作先进 RedisPipeline。"), br("积压少于 500 条：立即 flush"), t("否则：最多攒 500 ms 再发")] });
    await k.card(s, { x: 6.15, y: 3.3, w: 3.3, h: 1.75, ic: "LuPlug", title: "断线重连", titleSize: 12, bodySize: 9, body: "zebra 断开时抛 FpmConnectionClosedException，打印 Connection lost, reconnecting...，回到 accept。" });
  }

  // 14 DISPATCH
  {
    const s = k.content("PART C  ·  02  ·  DISPATCH", "一条 netlink 消息的分发路线");
    flowBox(s, 0.55, 1.5, 1.9, 0.6, "FpmLink::\nprocessFpmMessage", true, 8);
    k.arrow(s, 2.47, 1.8, 2.85, 1.8, C.teal, 2);
    k.box(s, { x: 2.9, y: 1.5, w: 1.5, h: 0.6, text: "isRawProcessing?", font: M, size: 8, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.arrow(s, 4.42, 1.65, 4.85, 1.65, C.muted, 1.5);
    k.box(s, { x: 4.9, y: 1.45, w: 4.55, h: 0.42, text: "是：RouteSync::onMsgRaw（EVPN、SRv6、RTM_NEWNEXTHOP …）", size: 8.5, fill: C.white, color: C.body, line: C.line, align: "left" });
    k.arrow(s, 4.42, 1.95, 4.85, 2.25, C.teal, 2);
    k.box(s, { x: 4.9, y: 2.05, w: 4.55, h: 0.42, text: "否：NetDispatcher 交给 RouteSync::onMsg", size: 8.5, bold: true, fill: C.navy, color: C.white, line: null, align: "left" });
    k.line(s, 7.15, 2.47, 7.15, 2.6, C.muted, 1.25);
    k.line(s, 1.95, 2.6, 7.95, 2.6, C.muted, 1.25);
    [1.95, 4.95, 7.95].forEach((x) => k.arrow(s, x, 2.6, x, 2.74, C.muted, 1.25));
    const sub = [["AF_MPLS", "onLabelRouteMsg"], ["master 设备名以 Vnet 开头", "onVnetRouteMsg"], ["其余（含 Vrf*）", "onRouteMsg"]];
    sub.forEach(([c, f], i) => {
      const x = 0.55 + i * 3.0;
      k.box(s, { x, y: 2.75, w: 2.8, h: 0.55, text: [br(c, { fontSize: 8, color: C.muted }), mono(f, { fontSize: 9, bold: true, color: i === 2 ? C.tealD : C.ink })], fill: C.white, line: i === 2 ? C.teal : C.line });
    });
    k.code(s, { x: 0.55, y: 3.5, w: 8.9, h: 1.55, size: 7.5, file: "leaf3$ grep fpmsyncd /var/log/syslog   （fpmsyncd 临时调到 INFO，加一条 blackhole 静态路由）", src: `
04:38:21.515040 INFO #fpmsyncd: :- isRawProcessing: Rx MsgType:[[24]] Encap:0      // 24 = RTM_NEWROUTE，不走 raw
04:38:21.515321 INFO #fpmsyncd: :- onRouteMsg: [[RouteTable set blackhole msg]]: 172.16.73.0/24
04:39:07.261356 INFO #fpmsyncd: :- isRawProcessing: Rx MsgType:[[25]] Encap:0      // 25 = RTM_DELROUTE
04:39:07.261448 INFO #fpmsyncd: :- onRouteMsg: RouteTable del msg: 172.16.73.0/24` });
  }

  // 15 ONROUTEMSG
  {
    const s = k.content("PART C  ·  03  ·  ONROUTEMSG", "onRouteMsg()：四个分支");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "fpmsyncd/routesync.cpp  RouteSync::onRouteMsg()", src: `
if (nlmsg_type == RTM_DELROUTE) {
    delWithWarmRestart(..., *m_routeTable);       // 1 删除
    return;
}
if (!isSuppressionEnabled())
    [[sendOffloadReply]](route_obj);   // 先回 offload，见 Part D
switch (rtnl_route_get_type(route_obj)) {
    case RTN_BLACKHOLE:                         // 2 黑洞
        fvw.blackhole = "true"; ...; return;
    case RTN_UNICAST: break;
    case RTN_MULTICAST: case RTN_BROADCAST: case RTN_LOCAL:
        return;                       // BUM routes aren't supported yet
}
if (nhg_id) { ... fvw.nexthop_group = nhg_id_key; }  // 3 NHG
else {
    getNextHopList(route_obj, gw_list, mpls_list, intf_list);
    if (alsv[0] == "eth0" || alsv[0] == "docker0") {
        ... return; }                 // 管理口路由：删掉，不写
}
[[setRouteWithWarmRestart]](fvw, *m_routeTable);    // 4 普通` });
    k.rows(s, [
      ["RTM_DELROUTE", "写 DEL；warm restart 期间先记在 refresh map"],
      ["RTN_BLACKHOLE", "只写 protocol + blackhole=true，没有下一跳"],
      ["带 nhg_id", "开了 use-next-hop-groups 才会出现；lab 不走"],
      ["普通单播", "展开下一跳列表；出口是 eth0 / docker0 就丢弃"],
    ], { x: 6.15, y: 1.45, w: 3.3, rowH: 0.82, gap: 0.08, hot: [3], titleSize: 10, bodySize: 8.5 });
  }

  // 16 FIELDS
  {
    const s = k.content("PART C  ·  04  ·  FIELDS", "ROUTE_TABLE 每个字段从哪来");
    k.table(s, [
      ["字段", "来源（libnl）", "lab 中的值"],
      ["key", "VRF 名 + \":\" + nl_addr2str(dst)", "ROUTE_TABLE:10.255.1.1（/32 不带掩码）"],
      ["protocol", "rtnl_route_proto2str(protocol)", "bgp · kernel · 0xc4（static，名字表里查不到）"],
      ["nexthop", "RTA_GATEWAY；没有网关填 0.0.0.0", "10.0.1.4,10.0.2.4,10.0.3.4,10.0.4.4"],
      ["ifname", "ifindex 经 link cache 转成名字", "Ethernet0,Ethernet4,Ethernet8,Ethernet12"],
      ["weight", "rtnl_route_nh_get_weight，0 按 1 算", "1,1,1,1"],
      ["blackhole", "RTN_BLACKHOLE", "true（实验用的 172.16.73.0/24）"],
      ["mpls_nh", "MPLS encap 标签栈", "lab 无"],
      ["nexthop_group", "rtnl_route_get_nh_id", "lab 无（no fpm use-next-hop-groups）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.3, 3.4, 4.2], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [0, 2] });
    k.punch(s, { x: 0.55, y: 4.3, w: 8.9, h: 0.75, label: "按位置对齐", labelW: 1.2, size: 11.5, text: "nexthop、ifname、weight 三列用逗号分隔，第 i 项属于同一个下一跳。" });
  }

  // 17 TABLES
  {
    const s = k.content("PART C  ·  05  ·  TABLES", "fpmsyncd 写哪几张表");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 2.75, size: 7.5, file: "fpmsyncd/routesync.cpp  RouteSync::RouteSync()", src: `
RouteSync::RouteSync(RedisPipeline *pipeline) :
    m_zmqClient(create_route_perf_zmq_client()),
    m_routeTable([[createProducerStateTable]](pipeline,
        APP_ROUTE_TABLE_NAME, true, m_zmqClient)),
    m_nexthop_groupTable(pipeline,
        APP_NEXTHOP_GROUP_TABLE_NAME, true),
    m_label_routeTable(createProducerStateTable(pipeline,
        APP_LABEL_ROUTE_TABLE_NAME, true, m_zmqClient)),
    ...
    m_warmStartHelper(pipeline, m_routeTable.get(),
        APP_ROUTE_TABLE_NAME, "bgp", "bgp"),` });
    k.table(s, [
      ["表", "何时写入", "lab"],
      ["ROUTE_TABLE", "单播；VRF 路由 key 带 Vrf 前缀", "16 条"],
      ["NEXTHOP_GROUP_TABLE", "RTM_NEWNEXTHOP 组", "空"],
      ["LABEL_ROUTE_TABLE", "AF_MPLS 路由", "空"],
      ["VNET_ROUTE_TABLE", "master 设备名以 Vnet 开头", "未启用"],
    ], { x: 5.7, y: 1.45, w: 3.75, colW: [1.55, 1.6, 0.6], rowH: 0.55, fontSize: 7.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, label: "先 DEL 再 SET", text: "非 ZMQ 模式下每次 SET 前先对同一个 key 发 DEL，清掉旧字段；Redis HSET 只覆盖、不删除多余字段。" });
  }

  // 18 ZMQ
  {
    const s = k.content("PART C  ·  06  ·  ZMQ", "可选的 ZMQ 通道：绕开 Redis 直达 orchagent");
    flowBox(s, 0.55, 1.5, 1.5, 0.55, "fpmsyncd", true, 9);
    k.arrow(s, 2.07, 1.7, 2.6, 1.7, C.muted, 1.5);
    k.box(s, { x: 2.65, y: 1.45, w: 2.5, h: 0.45, text: "ProducerStateTable（默认）", font: M, size: 8, fill: C.white, color: C.ink, line: C.line });
    k.arrow(s, 5.17, 1.67, 5.6, 1.67, C.muted, 1.5);
    k.box(s, { x: 5.65, y: 1.45, w: 1.6, h: 0.45, text: "Redis APPL_DB", font: M, size: 8, fill: C.white, color: C.ink, line: C.line });
    k.arrow(s, 7.27, 1.67, 7.7, 1.67, C.muted, 1.5);
    k.arrow(s, 2.07, 1.85, 2.6, 2.2, C.teal, 2);
    k.box(s, { x: 2.65, y: 2.0, w: 2.5, h: 0.45, text: "ZmqProducerStateTable", font: M, size: 8, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.arrow(s, 5.17, 2.22, 7.7, 2.22, C.teal, 2);
    s.addText("ZMQ TCP，本机 ORCH_ZMQ_PORT", { x: 5.3, y: 2.25, w: 2.3, h: 0.22, fontFace: B, fontSize: 7.5, color: C.tealD, align: "center", margin: 0 });
    flowBox(s, 7.75, 1.5, 1.7, 0.85, "orchagent\nRouteOrch", true, 9);
    k.code(s, { x: 0.55, y: 2.7, w: 5.4, h: 2.35, size: 7.5, file: "lib/orch_zmq_config.cpp  （master）", src: `
bool swss::get_route_perf_zmq_enabled()
{   // CONFIG_DB  SYSTEM_DEFAULTS|swss_zmq  status
    ...
    return status == "[[enabled]]";
}
createProducerStateTable(...) {
    if (zmqClient != nullptr) {
        SWSS_LOG_NOTICE("Create ZmqProducerStateTable : %s", ...);
        ... make_shared<ZmqProducerStateTable>(...);
    } else {
        SWSS_LOG_NOTICE("Create [[ProducerStateTable]] : %s", ...);` });
    k.strip(s, { x: 6.15, y: 2.7, w: 3.3, h: 1.35, size: 8.5, label: "LAB（202511）", stack: true, text: [br("fpmsyncd：Not found feature orch_northbond_route_zmq_enabled status"), t("Create ProducerStateTable : ROUTE_TABLE")] });
    k.strip(s, { x: 6.15, y: 4.15, w: 3.3, h: 0.9, size: 8.5, text: "orchagent：ZMQ channel on the northbound side … disabled。版本不同开关名也不同，以本机日志为准。" });
  }

  // 19 WARM RESTART
  {
    const s = k.content("PART C  ·  07  ·  WARM RESTART", "warm restart：先攒着，最后对账");
    const st = [["checkAndStart()", "读 WARM_RESTART 配置"], ["runRestoration()", "把现有 ROUTE_TABLE 读进缓存"], ["insertRefreshMap()", "zebra 新发的路由先不写"], ["EOIU + 3 秒 / 120 秒", "两个条件谁先到"], ["reconcile()", "旧的删、变的写、同的跳过"]];
    st.forEach(([f, d], i) => {
      const x = 0.55 + i * 1.8;
      k.box(s, { x, y: 1.5, w: 1.6, h: 0.5, text: f, font: M, size: 8, bold: true, fill: i === 4 ? C.teal : C.navy, color: C.white, line: null });
      s.addText(d, { x, y: 2.05, w: 1.6, h: 0.4, fontFace: B, fontSize: 8.5, color: C.body, align: "center", valign: "top", margin: 0 });
      if (i < 4) k.arrow(s, x + 1.62, 1.75, x + 1.78, 1.75, C.teal, 2);
    });
    k.code(s, { x: 0.55, y: 2.6, w: 5.4, h: 2.45, size: 7.5, file: "fpmsyncd/routesync.cpp  setTableWithWarmRestart()", src: `
if (!m_warmStartHelper.[[inProgress]]()) {
    ...
    table.set(fvw.KeyOpFieldsValuesTupleVector());
} else {
    m_warmStartHelper.[[insertRefreshMap]](tableName,
        fvw.KeyOpFieldsValuesTupleVector()[1]);
}
//  fpmsyncd.cpp：STATE_DB BGP_STATE_TABLE
//  IPv4|eoiu 与 IPv6|eoiu 都为 reached，再等 3 秒
//  或 DEFAULT_ROUTING_RESTART_INTERVAL 120 秒到期` });
    k.strip(s, { x: 6.15, y: 2.6, w: 3.3, h: 1.15, size: 9, label: "LAB", stack: true, text: "启动日志：bgp warm start state changed to disabled，冷启动，直接写库。" });
    k.strip(s, { x: 6.15, y: 3.9, w: 3.3, h: 1.15, size: 9, text: "未在 lab 复现（需要重启 bgp 容器），本页取自源码" });
  }

  // 20 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  FEEDBACK & TIMING", "回执与时延", "offloaded 到底是谁说的？");

  // 21 OFFLOAD DEFAULT
  {
    const s = k.content("PART D  ·  01  ·  OFFLOAD", "默认模式：fpmsyncd 收到就回 offload");
    const lanes = [["zebra", 0.55], ["fpmsyncd", 2.35], ["APPL_DB", 4.15], ["orchagent / ASIC", 5.95]];
    lanes.forEach(([n, x]) => {
      k.box(s, { x, y: 1.45, w: 1.55, h: 0.4, text: n, font: M, size: 9, bold: true, fill: C.navy, color: C.white, line: null });
      k.line(s, x + 0.775, 1.87, x + 0.775, 3.25, C.line, 1, "dash");
    });
    k.arrow(s, 1.325, 2.1, 3.105, 2.1, C.teal, 2);
    s.addText("① RTM_NEWROUTE", { x: 1.38, y: 1.88, w: 1.75, h: 0.2, fontFace: M, fontSize: 7.5, color: C.tealD, margin: 0 });
    k.arrow(s, 3.105, 2.5, 1.345, 2.5, "DC2626", 2);
    s.addText("② 立即回 RTM_F_OFFLOAD", { x: 1.38, y: 2.28, w: 1.75, h: 0.2, fontFace: M, fontSize: 7.5, color: "DC2626", margin: 0 });
    k.arrow(s, 3.145, 2.8, 4.905, 2.8, C.teal, 2);
    s.addText("③ SET ROUTE_TABLE", { x: 3.18, y: 2.58, w: 1.75, h: 0.2, fontFace: M, fontSize: 7.5, color: C.tealD, margin: 0 });
    k.arrow(s, 4.945, 3.1, 6.705, 3.1, C.teal, 2);
    s.addText("④ 稍后才进芯片", { x: 4.98, y: 2.88, w: 1.75, h: 0.2, fontFace: B, fontSize: 7.5, color: C.tealD, margin: 0 });
    s.addText("zebra 标记 offloaded，再通知 bgpd", { x: 0.55, y: 3.3, w: 3.0, h: 0.22, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.code(s, { x: 0.55, y: 3.65, w: 5.4, h: 1.4, size: 7.5, file: "fpmsyncd/routesync.cpp  sendOffloadReply(nlmsghdr*)", src: `
hdr->nlmsg_flags |= NLM_F_REQUEST;   // FRR fpm_read() 只认带它的消息
rtm->rtm_flags |= [[RTM_F_OFFLOAD]];
if (!m_fpmInterface) { "Cannot send offload reply to zebra: FPM is disconnected" }
m_fpmInterface->send(hdr);` });
    k.code(s, { x: 6.15, y: 3.65, w: 3.3, h: 1.4, size: 7.5, file: "show ip route 172.16.73.0/24 json", src: `
"protocol":"static",
"installed":true,
"[[offloaded]]":[[true]],
"blackhole":true` });
    k.punch(s, { x: 7.7, y: 1.45, w: 1.75, h: 2.05, label: "注意", size: 10.5, text: "② 在 ③ 之前。offloaded 只说明 fpmsyncd 收到了。" });
  }

  // 22 SUPPRESS
  {
    const s = k.content("PART D  ·  02  ·  SUPPRESS-FIB-PENDING", "真实回执：suppress-fib-pending 模式");
    const steps = [
      ["CONFIG_DB", "DEVICE_METADATA|localhost suppress-fib-pending = enabled，fpmsyncd 启动时读取"],
      ["fpmsyncd", "订阅 APPL_STATE_DB 通道 APPL_DB_ROUTE_TABLE_RESPONSE_CHANNEL，收到路由时不再立即回 offload"],
      ["orchagent -F", "RouteOrch::publishRouteState() 把每条路由的 SAI 结果发到该通道"],
      ["onRouteResponse()", "只有 err_str 为 SWSS_RC_SUCCESS 且带 protocol 时才 sendOffloadReply"],
      ["zebra / bgpd", "--asic-offload=notify_on_offload 加 bgp suppress-fib-pending：真进芯片后才通告"],
    ];
    steps.forEach(([h1, d], i) => {
      const y = 1.45 + i * 0.56;
      k.box(s, { x: 0.55, y, w: 1.75, h: 0.48, text: h1, font: M, size: 8.5, bold: true, fill: i === 3 ? C.teal : C.navy, color: C.white, line: null });
      k.rect(s, { x: 2.35, y, w: 4.2, h: 0.48, sh: false });
      s.addText(d, { x: 2.45, y, w: 4.05, h: 0.48, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
    });
    k.code(s, { x: 6.75, y: 1.45, w: 2.7, h: 1.95, size: 7.5, file: "routeorch.cpp", src: `
void RouteOrch::
  publishRouteState(...)
{
  if (![[gEnableFibSuppress]])
      return;   // -F
  ...
  m_routeStatePublisher
    .publishAsync(...);` });
    k.strip(s, { x: 6.75, y: 3.5, w: 2.7, h: 1.55, size: 8.5, label: "LAB", stack: true, text: "未启用：DEVICE_METADATA 无此字段，orchagent 无 -F。本页取自源码与 FRR 文档。lab 版本的 APPL_STATE_DB 仍写入 ROUTE_TABLE，与 master 不同。" });
    k.punch(s, { x: 0.55, y: 4.3, w: 6.0, h: 0.75, label: "代价", labelW: 0.7, size: 10.5, text: "通告要等 orchagent 处理完；新版 FRR 文档称默认再等 1000 ms 批量。" });
  }

  // 23 LOCAL TIMING
  {
    const s = k.content("PART D  ·  03  ·  TIMING  ·  LOCAL", "实测：fpmsyncd 到 SAI 只用了约 3 ms");
    k.table(s, [
      ["时间（12-08 04:38）", "出处", "事件", "间隔"],
      ["21.4628", "shell", "vtysh 下发 ip route 172.16.73.0/24 blackhole", "0"],
      ["21.5150", "fpmsyncd syslog", "isRawProcessing: Rx MsgType:24", "+52 ms"],
      ["21.5153", "fpmsyncd syslog", "RouteTable set blackhole msg", "+0.3 ms"],
      ["21.5170", "swss.rec", "ROUTE_TABLE:172.16.73.0/24|SET|protocol:0xc4|blackhole:true", "+1.7 ms"],
      ["21.5178", "sairedis.rec", "C|ROUTE_ENTRY … PACKET_ACTION=DROP", "+0.7 ms"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.5, 1.4, 5.0, 1.0], rowH: 0.32, fontSize: 8.5, firstColAccent: true, monoCols: [0, 2] });
    k.table(s, [
      ["删除（04:39）", "07.2243 vtysh", "07.2614 fpmsyncd del", "07.2627 swss.rec DEL", "07.2629 sairedis R"],
    ], { x: 0.55, y: 3.55, w: 8.9, colW: [1.5, 1.85, 1.85, 1.85, 1.85], rowH: 0.32, fontSize: 8.5, monoCols: [1, 2, 3, 4] });
    k.punch(s, { x: 0.55, y: 4.15, w: 8.9, h: 0.9, label: "读法", labelW: 0.7, size: 11, text: "52 ms 里大部分是 vtysh 启动、staticd 与 zebra；fpmsyncd 收到之后，到 SAI 调用只有约 2.7 ms。" });
  }

  // 24 FABRIC TIMING
  {
    const s = k.content("PART D  ·  04  ·  TIMING  ·  FABRIC", "实测：一条 BGP 宣告传到两跳之外");
    const x0 = 0.85, x1 = 9.15, t1 = 220;
    const X = (ms) => x0 + (x1 - x0) * ms / t1;
    k.line(s, x0, 2.5, x1, 2.5, C.navy, 2);
    [0, 50, 100, 150, 200].forEach((m) => s.addText(`${m} ms`, { x: X(m) - 0.4, y: 2.57, w: 0.8, h: 0.2, fontFace: M, fontSize: 7.5, color: C.muted, align: "center", margin: 0 }));
    const marks = [
      [0, "leaf3：network\n172.16.73.0/24", C.navy, 1.55],
      [146.4, "spine1 ROUTE_TABLE\n下一跳 10.0.1.5", C.navy, 1.55],
      [146.7, "spine1 sairedis C", C.teal, 2.85],
      [200.2, "leaf1 ROUTE_TABLE\n4 个下一跳", C.navy, 1.55],
      [200.5, "leaf1 sairedis C\n复用已有 NHG", C.teal, 2.85],
    ];
    marks.forEach(([m, label, c, y]) => {
      s.addShape(pres.shapes.OVAL, { x: X(m) - 0.08, y: 2.42, w: 0.16, h: 0.16, fill: { color: c }, line: { color: C.white, width: 1 } });
      const above = y < 2.5;
      k.line(s, X(m), above ? y + 0.5 : 2.58, X(m), above ? 2.42 : y, c, 1);
      s.addText(label, { x: Math.min(Math.max(X(m) - 0.85, 0.55), 7.75), y, w: 1.7, h: 0.5, fontFace: B, fontSize: 8, bold: true, color: c === C.teal ? C.tealD : C.ink, align: "center", valign: above ? "bottom" : "top", margin: 0 });
    });
    k.table(s, [
      ["节点", "swss.rec 时间（04:38）", "ROUTE_TABLE 内容"],
      ["spine1", "23.771190", "nexthop:10.0.1.5|ifname:Ethernet8"],
      ["leaf1", "23.825042", "nexthop:10.0.1.0,10.0.2.0,10.0.3.0,10.0.4.0"],
    ], { x: 0.55, y: 3.65, w: 5.6, colW: [0.9, 1.7, 3.0], rowH: 0.3, fontSize: 8, firstColAccent: true, monoCols: [1, 2] });
    k.strip(s, { x: 6.35, y: 3.65, w: 3.1, h: 1.4, size: 8.5, text: "撤销也一样：04:39:05.19 no network，leaf1 在 05.386 写 DEL，约 195 ms。起点含 vtysh 启动；lab 的 BGP timers 为 1 / 3。" });
  }

  // 25 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  HANDS-ON", "实战与速查", "在 leaf3 上把整条路走一遍");

  // 26 HANDS-ON
  {
    const s = k.content("PART E  ·  01  ·  HANDS-ON", "动手：一条静态路由穿过 4 层");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "leaf3  2026-12-08 04:38", src: `
$ swssloglevel -l INFO -c fpmsyncd
$ vtysh -c 'conf t' -c 'ip route 172.16.73.0/24 blackhole'
$ vtysh -c 'show ip route 172.16.73.0/24'
  Known via "static", distance 1, metric 0, best
  * unreachable (blackhole)
$ redis-cli -n 0 hgetall 'ROUTE_TABLE:172.16.73.0/24'
  protocol [[0xc4]]   blackhole [[true]]
$ ip route show 172.16.73.0/24
  blackhole 172.16.73.0/24 proto static metric 20
$ redis-cli -n 1 keys '*ROUTE_ENTRY*172.16.73*'
  ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:{"dest":"172.16.73.0/24",...}
//  恢复
$ vtysh -c 'conf t' -c 'no ip route 172.16.73.0/24 blackhole'
$ swssloglevel -l NOTICE -c fpmsyncd` });
    k.rows(s, [
      ["记录原状", "running-config、ROUTE_TABLE 16 个 key、日志级别 NOTICE"],
      ["四层都看", "FRR、APPL_DB、内核、ASIC_DB，每层一条命令"],
      ["再加 BGP network", "同一前缀宣告出去，在 spine1、leaf1 上只读观察"],
      ["恢复并核对", "配置 diff 一致、16 个 key、4 个邻居 Established"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.82, gap: 0.08, hot: [3], titleSize: 10, bodySize: 8.5 });
  }

  // 27 ISSUES
  {
    const s = k.content("PART E  ·  02  ·  ISSUES", "上半程的典型问题");
    k.table(s, [
      ["现象", "先看", "可能原因"],
      ["FRR 有路由，ROUTE_TABLE 没有", "show fpm counters · ss -tnp | grep 2620", "zebra 没连上 fpmsyncd（Connected No）"],
      ["ip route 有，ROUTE_TABLE 没有", "出接口", "eth0 / docker0 路由被 fpmsyncd 主动丢弃"],
      ["NextHop group id %d not found", "show running-config", "开了 use-next-hop-groups，但 NHG 消息没收到"],
      ["Invalid VRF name", "ip link show type vrf", "VRF 设备名不是 Vrf 开头"],
      ["offloaded 为 true，芯片里没有", "ASIC_DB · sairedis.rec", "默认模式下 offload 由 fpmsyncd 收到即回"],
      ["warm restart 后路由迟迟不变", "STATE_DB BGP_STATE_TABLE", "还在等 EOIU 或 120 秒计时器"],
      ["大批量变化时写库滞后", "swss.rec 时间戳", "pipeline 积压超过 500 条，最多攒 500 ms"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.75, 2.75, 3.4], rowH: 0.42, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
  }

  // 28 CHEAT SHEET
  {
    const s = k.content("PART E  ·  03  ·  CHEAT SHEET", "命令速查");
    k.table(s, [
      ["想知道", "命令"],
      ["FPM 连上没有", "vtysh -c 'show fpm counters' · ss -tnp | grep 2620"],
      ["zebra 两个 provider", "vtysh -c 'show zebra dplane providers'"],
      ["FRR 是否标了 offload", "vtysh -c 'show ip route <前缀> json' | grep offloaded"],
      ["fpmsyncd 收到什么", "swssloglevel -l INFO -c fpmsyncd · grep fpmsyncd /var/log/syslog"],
      ["写进 APPL_DB 没有", "redis-cli -n 0 hgetall 'ROUTE_TABLE:<前缀>' · grep <前缀> swss.rec"],
      ["启动参数", "ps -eo args | grep -E 'zebra|fpmsyncd|orchagent'"],
      ["FIB suppress 开关", "redis-cli -n 4 hget 'DEVICE_METADATA|localhost' suppress-fib-pending"],
      ["warm restart 进度", "redis-cli -n 6 keys 'BGP_STATE_TABLE*'"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.0, 6.9], rowH: 0.38, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["两份 FIB", "zebra 同时喂内核和 FPM；芯片装什么，看 ROUTE_TABLE。"],
    ["FPM 很朴素", "4 字节头加 netlink，跑在 127.0.0.1:2620 上。"],
    ["fpmsyncd 是翻译", "下一跳、接口、权重三列按位置对齐；管理口路由丢弃。"],
    ["offloaded 要打折", "默认是 fpmsyncd 收到即回；真回执要 suppress-fib-pending 加 -F。"],
    ["毫秒级", "fpmsyncd 到 SAI 约 3 ms，传到两跳外约 200 ms。"],
  ]);

  // 30 Q&A
  k.qa("cover_route.jpg", "下一讲", "08 syncd / sairedis 深入", "路由进了 ASIC_DB 之后：libsairedis 怎么把 SAI 调用送给 syncd，syncd 怎么翻译 VID 和 RID，又怎么处理通知与 APPLY_VIEW。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
