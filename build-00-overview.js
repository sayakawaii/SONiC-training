const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "00-SONiC-Overview-Training.pptx");
const k = createKit({ title: "SONiC 总览 Training", foot: "SONiC 总览  —  Training" });
const { pres } = k;

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_overview.jpg", eyebrow: "SONiC TRAINING  ·  LESSON 0", title: "SONiC 总览", sub: "容器、Redis 与配置路径：一台 SONiC 交换机的全貌",
    quote: [br("先看懂地图，再走进每条街。"), t("记住一句话：所有模块都只和 "), t("Redis", { bold: true, color: C.tealL }), t(" 说话。")],
    tags: "Disaggregation  ·  Containers  ·  Redis DBs  ·  CONFIG → APPL → ASIC  ·  Boot  ·  CLI  ·  Logs",
    note: "lab 数据均为 leaf1 只读采集（2026-12-08），未做任何配置变更",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "SONiC 是什么", "解耦、Redis 为中心、\n软硬件栈", "P3 – P6", "LuPuzzle"],
    ["B", "容器与进程", "每个容器做什么；\nlab 里为什么只有一个", "P7 – P10", "LuBoxes"],
    ["C", "Redis 数据库", "库编号、谁写谁读、\n同一个端口的四种样子", "P11 – P15", "LuDatabase"],
    ["D", "配置路径与启动", "一行配置怎么进芯片；\n开机按什么顺序拉起", "P16 – P22", "LuWorkflow"],
    ["E", "动手与速查", "CLI 家族、日志位置、\n逛一遍 leaf1、速查表", "P23 – P27", "LuTerminal"],
  ], "这是系列第 0 讲：先建立全局地图，下一讲再进入二层 / 三层转发的细节。", 2);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  WHAT IS SONiC", "SONiC 是什么", "为什么数据中心要把交换机「拆开」来做？");

  // 4 WHY
  {
    const s = k.content("PART A  ·  01  ·  DISAGGREGATION", "为什么要 SONiC：把交换机拆开");
    const colW = 3.75;
    const left = [["功能 / 协议", "厂商实现，按版本发布"], ["网络操作系统", "厂商私有，闭源"], ["芯片驱动", "只适配自家硬件"], ["交换机硬件", "与软件绑定销售"]];
    const right = [["应用容器", "bgp · lldp · snmp …（开源）"], ["SONiC NOS", "Debian Linux + 容器（开源）"], ["SAI", "标准化的芯片编程接口"], ["白盒硬件", "Broadcom / NVIDIA / … 任选"]];
    k.label(s, "传统交换机：一家厂商，整体交付", 0.55, 1.45);
    k.label(s, "SONiC：每一层都可以单独替换", 5.7, 1.45);
    left.forEach(([a, b], i) => {
      const y = 1.75 + i * 0.56;
      k.box(s, { x: 0.55, y, w: colW, h: 0.5, fill: "E2E8F0", line: null });
      s.addText([t(a + "   ", { bold: true, color: C.ink }), t(b, { color: C.muted, fontSize: 9 })], { x: 0.7, y, w: colW - 0.3, h: 0.5, fontFace: B, fontSize: 10.5, valign: "middle", margin: 0 });
    });
    right.forEach(([a, b], i) => {
      const y = 1.75 + i * 0.56;
      k.box(s, { x: 5.7, y, w: colW, h: 0.5, fill: i === 2 ? C.teal : C.navy, line: null });
      s.addText([t(a + "   ", { bold: true, color: C.white }), t(b, { color: i === 2 ? C.white : C.ice, fontSize: 9 })], { x: 5.85, y, w: colW - 0.3, h: 0.5, fontFace: B, fontSize: 10.5, valign: "middle", margin: 0 });
    });
    k.arrow(s, 4.45, 2.85, 5.6, 2.85, C.teal, 2.5);
    s.addText("解耦", { x: 4.45, y: 2.5, w: 1.15, h: 0.3, fontFace: H, fontSize: 13, bold: true, color: C.tealD, align: "center", margin: 0 });
    const pts = [["硬件可替换", "换芯片厂商，上层软件不用改"], ["软件可定制", "源码开放，可以自己修 bug、加功能"], ["像服务器一样运维", "Linux + 容器，自动化工具直接可用"]];
    pts.forEach(([a, b], i) => k.strip(s, { x: 0.55 + i * 3.0, y: 4.15, w: 2.9, h: 0.9, size: 9.5, label: a, stack: true, text: b }));
  }

  // 5 REDIS-CENTRIC
  {
    const s = k.content("PART A  ·  02  ·  REDIS-CENTRIC", "Redis 为中心：进程之间不直接对话");
    k.box(s, { x: 0.55, y: 2.75, w: 5.4, h: 0.6, text: "Redis（database 容器）· CONFIG_DB · APPL_DB · ASIC_DB · STATE_DB …", font: B, size: 10.5, bold: true, fill: C.teal, color: C.white, line: null });
    const top = ["config / sonic-cfggen", "fpmsyncd（bgp）", "xcvrd（pmon）"];
    const bot = ["*mgrd（swss）", "orchagent（swss）", "syncd"];
    top.forEach((n, i) => {
      const x = 0.55 + i * 1.85;
      k.box(s, { x, y: 1.55, w: 1.7, h: 0.55, text: n, size: 9, bold: true, fill: C.navy, color: C.white, line: null });
      k.arrow(s, x + 0.85, 2.12, x + 0.85, 2.73, C.navy, 1.5);
    });
    s.addText("写入", { x: 4.3, y: 2.25, w: 1.0, h: 0.3, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
    bot.forEach((n, i) => {
      const x = 0.55 + i * 1.85;
      k.box(s, { x, y: 4.0, w: 1.7, h: 0.55, text: n, size: 9, bold: true, fill: C.navy, color: C.white, line: null });
      k.arrow(s, x + 0.7, 3.37, x + 0.7, 3.98, C.tealD, 1.5);
      k.arrow(s, x + 1.0, 3.98, x + 1.0, 3.37, C.tealD, 1.5);
    });
    s.addText("订阅 + 写入", { x: 0.55, y: 4.62, w: 5.4, h: 0.3, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, align: "center", margin: 0 });
    k.rows(s, [
      ["解耦", "写的一方不关心谁来读，新功能加个进程订阅表即可"],
      ["可重启", "状态都在库里，进程重启后从库里恢复"],
      ["可观测", "redis-cli 就能看到每一层的「当前真相」"],
    ], { x: 6.15, y: 1.45, w: 3.3, rowH: 0.85, gap: 0.1, titleSize: 11, bodySize: 9 });
    k.strip(s, { x: 6.15, y: 4.35, w: 3.3, h: 0.7, size: 9, text: "lab：leaf1 的 redis-server 当前有 1119 个客户端连接" });
  }

  // 6 STACK
  {
    const s = k.content("PART A  ·  03  ·  STACK", "软硬件栈：从芯片到容器");
    const layers = [
      ["CLI / 管理", "show · config · vtysh · gNMI / REST", false],
      ["Docker 容器", "database · swss · syncd · bgp · teamd · pmon …", true],
      ["SAI + 厂商 SDK", "运行在 syncd 容器里，直接操作 ASIC", true],
      ["Linux 内核", "Debian 发行版；netdev、路由表、驱动", false],
      ["ONIE", "白盒交换机出厂自带的安装环境，用来装 NOS", false],
      ["硬件", "ASIC 转发芯片 · x86 / ARM CPU · 端口 · 光模块", false],
    ];
    layers.forEach(([a, b, hot], i) => {
      const y = 1.45 + i * 0.6;
      k.box(s, { x: 0.55, y, w: 1.45, h: 0.52, text: a, size: 9.5, bold: true, fill: hot ? C.teal : C.navy, color: C.white, line: null });
      k.rect(s, { x: 2.05, y, w: 3.35, h: 0.52, sh: false });
      s.addText(b, { x: 2.15, y, w: 3.2, h: 0.52, fontFace: B, fontSize: 9, color: C.body, valign: "middle", margin: 0 });
    });
    k.code(s, { x: 5.6, y: 1.45, w: 3.85, h: 2.35, size: 7.5, file: "leaf1（只读）", src: `
$ cat /etc/sonic/sonic_version.yml
asic_type: [[vs]]
commit_id: '199608ef8'
branch: '202511'
build_date: Sat Nov 28 14:55:42 UTC 2026
sonic_os_version: 13
$ head -1 /etc/os-release
PRETTY_NAME="Debian GNU/Linux 12
             (bookworm)"
$ uname -r
6.8.0-147-generic     // 宿主 VM 的内核` });
    k.strip(s, { x: 5.6, y: 3.95, w: 3.85, h: 1.1, size: 9, text: "lab 是 docker-sonic-vs：没有 ONIE，也没有真 ASIC。asic_type 为 vs，SAI 由软件模拟，内核与宿主共用。" });
  }

  // 7 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  CONTAINERS", "容器与进程", "每个功能一个容器：谁负责什么？");

  // 8 CONTAINERS
  {
    const s = k.content("PART B  ·  01  ·  CONTAINERS", "主要容器一览");
    k.table(s, [
      ["容器", "主要进程", "职责"],
      ["database", "redis-server", "承载所有 Redis 数据库"],
      ["swss", "orchagent · portsyncd · neighsyncd · fdbsyncd · 10 个 *mgrd", "把配置和内核状态翻译成 ASIC_DB"],
      ["syncd", "syncd（链接厂商 SAI 库）", "把 ASIC_DB 变成真正的 SAI 调用"],
      ["bgp", "zebra · bgpd · staticd · bfdd · fpmsyncd · bgpcfgd", "FRR 路由协议栈，路由写进 APPL_DB"],
      ["teamd", "teammgrd · teamsyncd（teamd 由 teammgrd 拉起）", "LAG / LACP"],
      ["pmon", "xcvrd · psud · thermalctld · ledd · syseepromd", "光模块、电源、风扇、温度"],
      ["lldp", "lldpd · lldp-syncd · lldpmgrd", "LLDP 邻居发现"],
      ["snmp", "snmpd · snmp-subagent", "SNMP 监控"],
      ["radv", "radvd", "IPv6 路由通告"],
      ["mgmt-framework / gnmi", "rest-server · gnmi-native", "REST / gNMI 北向管理接口"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.75, 4.25, 2.9], rowH: 0.29, fontSize: 8.5, firstColAccent: true });
    s.addText("进程列表取自 sonic-buildimage（master）各容器的 supervisord.conf；lab 中这些进程都跑在同一个容器里", { x: 0.55, y: 4.8, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 9 SWSS INTERNALS
  {
    const s = k.content("PART B  ·  02  ·  INSIDE SWSS", "swss 容器里的三类进程");
    const db = (x, y, w, txt) => k.box(s, { x, y, w, h: 0.55, text: txt, font: M, size: 9, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    const pr = (x, y, w, txt) => k.box(s, { x, y, w, h: 0.55, text: txt, font: M, size: 9.5, bold: true, fill: C.navy, color: C.white, line: null });
    db(0.55, 1.55, 1.4, "CONFIG_DB");
    k.box(s, { x: 0.55, y: 3.0, w: 1.4, h: 0.55, text: "Linux 内核", size: 9.5, bold: true, fill: C.white, color: C.ink, line: C.line });
    pr(2.35, 1.55, 1.7, "*mgrd");
    pr(2.35, 3.0, 1.7, "*syncd");
    db(4.45, 2.27, 1.3, "APPL_DB");
    pr(6.1, 2.27, 1.4, "orchagent");
    db(7.85, 2.27, 1.3, "ASIC_DB");
    k.arrow(s, 1.97, 1.825, 2.33, 1.825);
    k.arrow(s, 4.07, 1.825, 4.43, 2.42);
    k.arrow(s, 2.7, 2.12, 1.6, 2.98, C.line, 1.25, "dash");
    s.addText("ip / bridge 命令", { x: 0.6, y: 2.33, w: 1.6, h: 0.25, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.arrow(s, 1.97, 3.275, 2.33, 3.275);
    s.addText("netlink", { x: 1.95, y: 3.33, w: 0.6, h: 0.2, fontFace: B, fontSize: 7.5, italic: true, color: C.muted, margin: 0 });
    k.arrow(s, 4.07, 3.275, 4.43, 2.72);
    k.arrow(s, 5.77, 2.545, 6.08, 2.545);
    k.arrow(s, 7.52, 2.545, 7.83, 2.545);
    s.addText("经 sairedis", { x: 7.35, y: 2.88, w: 1.0, h: 0.22, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.strip(s, { x: 0.55, y: 3.8, w: 2.9, h: 1.25, size: 8.5, stack: true, label: "*mgrd：配置 → 内核 + APPL_DB", text: "vlanmgrd · intfmgrd · portmgrd · buffermgrd · nbrmgrd · vrfmgrd · vxlanmgrd · tunnelmgrd · coppmgrd …" });
    k.strip(s, { x: 3.55, y: 3.8, w: 2.9, h: 1.25, size: 8.5, stack: true, label: "*syncd：内核 → APPL_DB", text: "portsyncd · neighsyncd · fdbsyncd。同类的 teamsyncd 在 teamd 容器，fpmsyncd 在 bgp 容器" });
    k.strip(s, { x: 6.55, y: 3.8, w: 2.9, h: 1.25, size: 8.5, stack: true, label: "orchagent：APPL_DB → ASIC_DB", text: "一个进程里有几十个 Orch（PortsOrch、RouteOrch …），统一通过 sairedis 写 ASIC_DB" });
  }

  // 10 LAB VS REAL
  {
    const s = k.content("PART B  ·  03  ·  LAB VS REAL", "lab 里的 SONiC：一个容器装下所有");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 1.45, size: 7.5, file: "VM$ docker ps（节选）", src: `
clab-fabric-leaf1    docker-sonic-vs:202511
clab-fabric-spine1   docker-sonic-vs:202511
clab-fabric-host1    sfl-host:1
...                  // 8 台 SONiC + 8 台主机` });
    k.code(s, { x: 0.55, y: 3.0, w: 4.6, h: 2.05, size: 7.5, file: "leaf1（节选）", src: `
$ ps -o pid,args -p 1
    1 /bin/bash               // 没有 systemd
$ supervisorctl status
orchagent     RUNNING  pid 197, uptime 8 days
redis-server  RUNNING  pid 137, uptime 8 days
syncd         RUNNING  pid 170, uptime 8 days
start.sh      [[EXITED]]   Nov 30 03:33 AM` });
    k.table(s, [
      ["", "真机", "lab（docker-sonic-vs）"],
      ["进程管理", "systemd + 每容器一个 supervisord", "一个 supervisord"],
      ["容器", "database、swss、syncd、bgp … 各一个", "全部在一个容器里"],
      ["启动编排", "systemd 依赖 + swss.sh", "start.sh 依次 supervisorctl start"],
      ["Redis", "database 容器", "同容器 127.0.0.1:6379"],
      ["SAI", "厂商 SAI + 真 ASIC", "软件模拟（vs）"],
      ["内核", "SONiC 镜像自带", "与宿主 VM 共用"],
    ], { x: 5.35, y: 1.45, w: 4.1, colW: [0.85, 1.65, 1.6], rowH: 0.4, fontSize: 8.5, firstColAccent: true });
    k.punch(s, { x: 5.35, y: 4.4, w: 4.1, h: 0.65, label: "放心", labelW: 0.6, size: 10, text: "库、表名、进程行为一样，命令在真机上照样能用" });
  }

  // 11 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  REDIS DATABASES", "Redis 数据库", "一个 Redis 实例，十几个编号的库，各有主人");

  // 12 DB TABLE
  {
    const s = k.content("PART C  ·  01  ·  DATABASES", "库编号：来自 database_config.json");
    k.table(s, [
      ["数据库", "ID", "分隔符", "存什么", "leaf1 key 数"],
      ["APPL_DB", "0", ":", "应用层期望状态，orchagent 的输入", "213"],
      ["ASIC_DB", "1", ":", "SAI 对象，orchagent 的输出、syncd 的输入", "1534"],
      ["COUNTERS_DB", "2", ":", "计数器、CRM、名字到 OID 的映射", "20"],
      ["CONFIG_DB", "4", "|", "用户配置，config_db.json 加载到这里", "324"],
      ["FLEX_COUNTER_DB", "5", ":", "告诉 syncd 轮询哪些计数器（与 PFC_WD_DB 同号）", "24"],
      ["STATE_DB", "6", "|", "各模块回报的运行状态：端口就绪、FDB、能力", "150"],
      ["SNMP_OVERLAY_DB", "7", "|", "SNMP 使用", "0"],
      ["APPL_STATE_DB", "14", ":", "orchagent 对 APPL_DB 请求的处理结果", "16"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.75, 0.5, 0.7, 4.75, 1.2], rowH: 0.33, fontSize: 9, firstColAccent: true, monoCols: [1, 2, 4] });
    k.code(s, { x: 0.55, y: 4.5, w: 4.3, h: 0.55, size: 7.5, src: `$ cat /var/run/redis/sonic-db/database_config.json` });
    k.strip(s, { x: 5.05, y: 4.5, w: 4.4, h: 0.55, size: 9, text: [t("CONFIG / STATE 用 "), mono("|", { bold: true }), t("，其余用 "), mono(":", { bold: true }), t("，例如 PORT|Ethernet0 与 PORT_TABLE:Ethernet0")] });
  }

  // 13 WRITERS / READERS
  {
    const s = k.content("PART C  ·  02  ·  OWNERSHIP", "谁写、谁读：每个库都有明确的主人");
    k.table(s, [
      ["数据库", "主要写入者", "主要读取者"],
      ["CONFIG_DB", "config 命令 · sonic-cfggen（开机加载）· gNMI / REST", "*mgrd · orchagent（部分表）· bgpcfgd"],
      ["APPL_DB", "*mgrd · portsyncd · neighsyncd · teamsyncd · fpmsyncd", "orchagent"],
      ["ASIC_DB", "orchagent（经 sairedis）", "syncd"],
      ["STATE_DB", "*mgrd · orchagent · pmon（xcvrd 等）", "*mgrd（等依赖就绪）· show 命令"],
      ["FLEX_COUNTER_DB", "orchagent", "syncd"],
      ["COUNTERS_DB", "syncd（周期写计数）· orchagent（名字映射）", "show · SNMP · telemetry"],
      ["APPL_STATE_DB", "orchagent（ResponsePublisher）", "fpmsyncd（向 zebra 回告 offload）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.75, 4.15, 3.0], rowH: 0.37, fontSize: 9, firstColAccent: true });
    k.punch(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, label: "主线", labelW: 0.7, size: 11.5, text: "CONFIG_DB → APPL_DB → ASIC_DB 是下发主线；STATE_DB 用来回报「做完了没有」" });
  }

  // 14 KEY SAMPLES
  {
    const s = k.content("PART C  ·  03  ·  WHAT'S INSIDE", "leaf1 的各个库里到底有什么");
    k.code(s, { x: 0.55, y: 1.45, w: 4.35, h: 2.95, size: 7.5, file: "redis-cli -n N --scan，按表名统计（整理）", src: `
# db 4  CONFIG_DB
 96 BUFFER_QUEUE   92 LOGGER   32 PORT
  8 INTERFACE       8 FEATURE   1 VLAN
# db 0  APPL_DB
 96 BUFFER_QUEUE_TABLE   34 PORT_TABLE
 16 ROUTE_TABLE   12 INTF_TABLE
  6 NEIGH_TABLE
# db 6  STATE_DB
 32 PORT_TABLE   16 WARM_RESTART_TABLE
 12 INTERFACE_TABLE   2 FDB_TABLE
# db 2  COUNTERS_DB
 11 CRM   1 COUNTERS_PORT_NAME_MAP ...
# db 14  APPL_STATE_DB
 16 ROUTE_TABLE` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.95, size: 7.5, file: "db 1  ASIC_DB 对象类型（节选，共 1534 个 key）", src: `
672 SAI_OBJECT_TYPE_QUEUE
416 SAI_OBJECT_TYPE_SCHEDULER_GROUP
256 SAI_OBJECT_TYPE_INGRESS_PRIORITY_GROUP
 33 SAI_OBJECT_TYPE_PORT
 [[25 SAI_OBJECT_TYPE_ROUTE_ENTRY]]
  6 SAI_OBJECT_TYPE_ROUTER_INTERFACE
  6 SAI_OBJECT_TYPE_NEIGHBOR_ENTRY
  5 SAI_OBJECT_TYPE_NEXT_HOP
  4 SAI_OBJECT_TYPE_NEXT_HOP_GROUP_MEMBER
  1 SAI_OBJECT_TYPE_NEXT_HOP_GROUP
  1 SAI_OBJECT_TYPE_SWITCH
...` });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, size: 9.5, text: "APPL_DB 只有 16 条 ROUTE_TABLE，ASIC_DB 却有 25 个 ROUTE_ENTRY：多出来的是 orchagent 自己加的（接口 IP 的 /32、默认路由等）" });
  }

  // 15 ONE PORT, FOUR DBS
  {
    const s = k.content("PART C  ·  04  ·  ONE PORT, FOUR DBS", "同一个端口，在四个库里的样子");
    const blocks = [
      [0.55, 1.45, "redis-cli -n 4 hgetall 'PORT|Ethernet0'", `
alias  fortyGigE0/0     lanes  25,26,27,28
speed  100000           index  0
admin_status  [[up]]                // 意图`],
      [5.075, 1.45, "redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet0'", `
admin_status  up    oper_status  [[up]]
mtu  9100    speed  100000    flap_count  5
last_up_time  Tue Dec 08 03:26:57 2026`],
      [0.55, 2.95, "redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0'", `
state  [[ok]]              // 端口已就绪
netdev_oper_status  up
admin_status  up    mtu  9100`],
      [5.075, 2.95, "ASIC_DB：先查 COUNTERS_PORT_NAME_MAP 得到 OID", `
Ethernet0 = oid:0x1000000000004
SAI_PORT_ATTR_ADMIN_STATE  true
SAI_PORT_ATTR_SPEED        100000
SAI_PORT_ATTR_MTU          [[9122]]`],
    ];
    blocks.forEach(([x, y, file, src]) => k.code(s, { x, y, w: 4.375, h: 1.4, size: 7.5, file, src }));
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9, text: [br("CONFIG_DB 是意图；APPL_DB 多了 oper_status、mtu 等运行信息；STATE_DB 的 state ok 表示端口就绪。"), t("ASIC_DB 的 MTU 比配置多 22 字节：以太网头 14 + FCS 4 + VLAN 4（portsorch.cpp）")] });
  }

  // 16 DIVIDER D
  k.divider("div_pipe.jpg", "PART D  ·  CONFIG PATH & BOOT", "配置路径与启动", "一行配置怎么走进芯片？开机时谁先谁后？");

  // 17 CONFIG PATH
  {
    const s = k.content("PART D  ·  01  ·  CONFIG PATH", "配置路径：从一行配置到芯片表项");
    const row = [
      ["config_db.json\nconfig 命令", "src"], ["CONFIG_DB", "db"], ["*mgrd", "p"], ["APPL_DB", "db"],
      ["orchagent", "p"], ["ASIC_DB", "db"], ["syncd\n+ SAI", "p"], ["ASIC", "src"],
    ];
    const bw = 0.95, gap = 0.18, X = (i) => 0.55 + i * (bw + gap);
    row.forEach(([n, ty], i) => {
      const fill = ty === "db" ? C.teal : ty === "p" ? C.navy : C.white;
      k.box(s, { x: X(i), y: 1.7, w: bw, h: 0.75, text: n, font: ty === "src" ? B : M, size: ty === "src" ? 8.5 : 8.5, bold: true, fill, color: ty === "src" ? C.ink : C.white, line: ty === "src" ? C.line : null });
      if (i < row.length - 1) k.arrow(s, X(i) + bw + 0.01, 2.075, X(i + 1) - 0.01, 2.075, C.teal, 1.75);
    });
    const sub = [[1, "bgpd"], [2, "zebra"], [3, "fpmsyncd"]];
    sub.forEach(([i, n]) => k.box(s, { x: X(i), y: 3.0, w: bw, h: 0.55, text: n, font: M, size: 8.5, bold: true, fill: C.navy2, color: C.white, line: null }));
    k.arrow(s, X(1) + bw + 0.01, 3.275, X(2) - 0.01, 3.275, C.navy2, 1.5);
    k.arrow(s, X(2) + bw + 0.01, 3.275, X(3) - 0.01, 3.275, C.navy2, 1.5);
    k.arrow(s, X(3) + bw / 2, 2.98, X(3) + bw / 2, 2.47, C.navy2, 1.5);
    s.addText("另一个入口：\nFRR 路由", { x: X(0) - 0.05, y: 3.0, w: 1.05, h: 0.55, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, valign: "middle", margin: 0 });
    k.box(s, { x: X(4), y: 3.0, w: bw, h: 0.55, text: "STATE_DB", font: M, size: 8.5, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.box(s, { x: X(6), y: 3.0, w: bw, h: 0.55, text: "COUNTERS_DB", font: M, size: 7.5, bold: true, fill: C.tealBg, color: C.tealD, line: null });
    k.arrow(s, X(4) + bw / 2, 2.47, X(4) + bw / 2, 2.98, C.tealD, 1.25, "dash");
    k.arrow(s, X(6) + bw / 2, 2.47, X(6) + bw / 2, 2.98, C.tealD, 1.25, "dash");
    s.addText("回报状态", { x: X(5) - 0.05, y: 3.0, w: 1.05, h: 0.55, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, valign: "middle", align: "center", margin: 0 });
    const pts = [["CONFIG_DB", "「我想要什么」：用户意图，贴近配置文件"], ["APPL_DB", "「整理好的需求」：补全默认值，依赖已就绪"], ["ASIC_DB", "「要对芯片做的 SAI 调用」：对象 + 属性"]];
    pts.forEach(([a, b], i) => k.strip(s, { x: 0.55 + i * 3.0, y: 3.95, w: 2.9, h: 1.1, size: 9, label: a, stack: true, text: b }));
  }

  // 18 LAB TRACE
  {
    const s = k.content("PART D  ·  02  ·  LAB TRACE", "lab 追踪：Ethernet0 的 IP 怎么进芯片");
    k.table(s, [
      ["", "位置", "leaf1 上的真实内容"],
      ["1", "CONFIG_DB（4）", "INTERFACE|Ethernet0|10.0.1.1/31    （值为 NULL:NULL）"],
      ["2", "intfmgrd → APPL_DB（0）", "INTF_TABLE:Ethernet0:10.0.1.1/31    scope global · family IPv4"],
      ["3", "intfmgrd → STATE_DB（6）", "INTERFACE_TABLE|Ethernet0|10.0.1.1/31    state ok"],
      ["4", "swss.rec", "11-30 03:34:28.478825 | INTF_TABLE:Ethernet0:10.0.1.1/31 | SET"],
      ["5", "sairedis.rec", "03:34:28.479267 | c | ROUTE_ENTRY dest 10.0.1.1/32 → NEXT_HOP_ID oid:0x1000000000001"],
      ["6", "ASIC_DB（1）", "ROUTER_INTERFACE …5e9  TYPE_PORT · PORT_ID oid:0x1000000000004（Ethernet0）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.35, 2.0, 6.55], rowH: 0.4, fontSize: 8.5, firstColAccent: true, monoCols: [2] });
    k.punch(s, { x: 0.55, y: 4.4, w: 5.6, h: 0.65, label: "0.4 ms", labelW: 0.75, size: 10.5, text: "swss.rec 记下 SET 后，orchagent 随即创建 ip2me 路由" });
    k.strip(s, { x: 6.35, y: 4.4, w: 3.1, h: 0.65, size: 8.5, text: "/32 路由指向 CPU 端口：发给本机 IP 的包要上送 CPU（IntfsOrch::addIp2MeRoute）" });
  }

  // 19 CODE
  {
    const s = k.content("PART D  ·  03  ·  CODE", "代码视角：每个进程只认自己的输入输出");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 3.6, size: 7.5, file: "cfgmgr/intfmgr.cpp  IntfMgr::doIntfAddrTask()（节选）", src: `
// 端口还没就绪就先不处理，下次再试
if (!isIntfStateOk(alias) || !isIntfCreated(alias))
{
    return false;
}

[[setIntfIp]](alias, "add", ip_prefix);   // 配到内核

FieldValueTuple f("family", ip_prefix.isV4() ? ...);
...
    FieldValueTuple s("scope", "global");
    fvVector.push_back(s);
    fvVector.push_back(f);
    [[m_appIntfTableProducer]].set(appKey, fvVector);
    [[m_stateIntfTable]].hset(keys[0] + state_db_key_delimiter
                          + keys[1], "state", "ok");` });
    k.code(s, { x: 5.75, y: 1.45, w: 3.7, h: 2.0, size: 7.5, file: "orchagent/orchdaemon.cpp  init()", src: `
vector<table_name_with_pri_t> intf_tables = {
  { [[APP_INTF_TABLE_NAME]],
    IntfsOrch::intfsorch_pri },
  { APP_SAG_TABLE_NAME, ... }
};
gIntfsOrch = new IntfsOrch(m_applDb,
                 intf_tables, ...);` });
    k.strip(s, { x: 5.75, y: 3.6, w: 3.7, h: 1.45, size: 9, text: [br("看出分工", { bold: true, color: C.tealD }), t("intfmgrd 读 CONFIG_DB，写内核、APPL_DB 和 STATE_DB；IntfsOrch 只订阅 APPL_DB 的 INTF_TABLE。两者从不直接调用对方。")] });
  }

  // 20 CONFIG_DB.JSON
  {
    const s = k.content("PART D  ·  04  ·  PERSISTENCE", "config_db.json：开机加载，save 才写回");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 2.1, size: 7.5, file: "leaf1  /usr/bin/configdb-load.sh（节选）", src: `
# Wait until redis starts
until ... sonic-db-cli PING | grep -c PONG ...; do
  sleep 1;
done
if [ -r /etc/sonic/config_db.json ]; then
  ...
  sonic-cfggen -j /etc/sonic/config_db.json [[--write-to-db]]
fi
sonic-db-cli CONFIG_DB SET "CONFIG_DB_INITIALIZED" "1"` });
    k.box(s, { x: 5.4, y: 1.55, w: 1.5, h: 0.6, text: "config_db.json", font: M, size: 8.5, bold: true, fill: C.white, color: C.ink, line: C.line });
    k.box(s, { x: 7.95, y: 1.55, w: 1.5, h: 0.6, text: "CONFIG_DB", font: M, size: 9, bold: true, fill: C.teal, color: C.white, line: null });
    k.arrow(s, 6.92, 1.72, 7.93, 1.72, C.teal, 1.5);
    k.arrow(s, 7.93, 2.0, 6.92, 2.0, C.navy, 1.5);
    s.addText("开机加载", { x: 5.4, y: 2.25, w: 4.05, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.tealD, margin: 0 });
    s.addText("sonic-cfggen -j … --write-to-db", { x: 5.4, y: 2.47, w: 4.05, h: 0.22, fontFace: M, fontSize: 8, color: C.body, margin: 0 });
    s.addText("config save（sonic-utilities）", { x: 5.4, y: 2.8, w: 4.05, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.navy, margin: 0 });
    s.addText("sonic-cfggen -d --print-data > config_db.json", { x: 5.4, y: 3.02, w: 4.05, h: 0.22, fontFace: M, fontSize: 8, color: C.body, margin: 0 });
    k.code(s, { x: 0.55, y: 3.7, w: 4.6, h: 1.35, size: 7.5, file: "leaf1（只读）", src: `
$ redis-cli -n 4 keys 'INTERFACE|Ethernet0*'
INTERFACE|Ethernet0|10.0.1.1/31
INTERFACE|Ethernet0
$ python3 -c '... sorted(json.load(...).keys())'
['BREAKOUT_CFG', ..., 'PORT', ...]   // 没有 INTERFACE` });
    k.punch(s, { x: 5.4, y: 3.45, w: 4.05, h: 1.6, label: "LAB 发现", size: 10.5, text: "接口 IP 只在运行中的 CONFIG_DB 里，没有写回 config_db.json。重启前不做 config save，就不会从文件里恢复。" });
  }

  // 21 SYSTEMD BOOT
  {
    const s = k.content("PART D  ·  05  ·  BOOT (REAL SWITCH)", "真机启动：systemd 按依赖拉起容器");
    const sv = (x, y, w, txt, hot) => k.box(s, { x, y, w, h: 0.5, text: txt, font: M, size: 8.5, bold: true, fill: hot ? C.teal : C.navy, color: C.white, line: null });
    sv(0.55, 1.6, 1.45, "docker", false);
    sv(2.3, 1.6, 1.5, "database", true);
    sv(4.1, 1.6, 1.4, "swss", true);
    k.arrow(s, 2.02, 1.85, 2.28, 1.85);
    k.arrow(s, 3.82, 1.85, 4.08, 1.85);
    sv(4.1, 2.75, 1.4, "syncd", false);
    sv(2.3, 2.75, 1.5, "bgp", false);
    sv(0.55, 2.75, 1.45, "teamd", false);
    k.arrow(s, 4.8, 2.12, 4.8, 2.73);
    k.arrow(s, 4.5, 2.12, 3.05, 2.73);
    k.arrow(s, 4.3, 2.12, 1.28, 2.73);
    s.addText("After=swss", { x: 4.9, y: 2.3, w: 1.2, h: 0.22, fontFace: M, fontSize: 7.5, color: C.muted, margin: 0 });
    s.addText("pmon、lldp 等只依赖 database；全部 BindsTo=sonic.target", { x: 0.55, y: 3.35, w: 5.0, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
    k.strip(s, { x: 0.55, y: 3.75, w: 5.0, h: 1.3, size: 9, text: [br("swss.sh 的 PEER 与 DEPENDENT", { bold: true, color: C.tealD }), t("swss.sh 把 syncd 当作 PEER，把 bgp、radv、teamd 等当作依赖服务；swss 停止时会连带停掉它们，所以重启 swss 等于重启整条转发链。")] });
    k.code(s, { x: 5.75, y: 1.45, w: 3.7, h: 3.0, size: 7.5, file: "per_namespace/swss.service.j2（精简）", src: `
[Unit]
Description=switch state service
Requires=[[database]].service
After=database.service
Requires=config-setup.service
After=config-setup.service
BindsTo=sonic.target
[Service]
ExecStartPre=/usr/local/bin/swss.sh start
ExecStart=/usr/local/bin/swss.sh wait
// syncd.service 里还有 After=swss.service` });
    s.addText("vs 没有 systemd，本页未在 lab 复现，取自 sonic-buildimage master", { x: 5.75, y: 4.55, w: 3.7, h: 0.45, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 22 LAB BOOT TIMELINE
  {
    const s = k.content("PART D  ·  06  ·  BOOT (LAB)", "lab 启动：start.sh 按顺序拉起进程");
    const x0 = 0.75, x1 = 9.25, T = 92;
    const X = (sec) => x0 + (x1 - x0) * sec / T;
    k.line(s, x0, 2.45, x1, 2.45, C.navy, 2);
    [0, 30, 60, 90].forEach((v) => s.addText(`+${v}s`, { x: X(v) - 0.3, y: 2.5, w: 0.6, h: 0.18, fontFace: M, fontSize: 7, color: C.muted, align: "center", margin: 0 }));
    const marks = [
      [0, "start.sh / rsyslogd", 1.5, C.navy],
      [2.0, "redis-server", 2.85, C.teal],
      [7.9, "syncd", 1.95, C.teal],
      [11.0, "orchagent", 3.2, C.teal],
      [38.4, "zebra", 1.5, C.navy],
      [54.8, "fabricmgrd（最后一项）", 2.85, C.navy],
      [89.8, "bgpd", 1.5, C.navy],
    ];
    marks.forEach(([v, label, y, c]) => {
      s.addShape(pres.shapes.OVAL, { x: X(v) - 0.07, y: 2.38, w: 0.14, h: 0.14, fill: { color: c }, line: { color: C.white, width: 1 } });
      const above = y < 2.45;
      k.line(s, X(v), above ? y + 0.3 : 2.52, X(v), above ? 2.38 : y, c, 0.75);
      s.addText(label, { x: Math.min(Math.max(X(v) - 0.8, 0.55), 7.85), y, w: 1.6, h: 0.3, fontFace: B, fontSize: 8.5, bold: true, color: c === C.teal ? C.tealD : C.ink, align: "center", valign: above ? "bottom" : "top", margin: 0 });
    });
    k.code(s, { x: 0.55, y: 3.65, w: 5.6, h: 1.4, size: 7.5, file: "leaf1  /var/log/syslog（11-30，节选）", src: `
03:32:15.657 spawned: 'redis-server' with pid 137
03:32:21.568 spawned: '[[syncd]]' with pid 170
03:32:23.703 #syncd: performing hard reinit since COLD start
03:32:24.611 spawned: '[[orchagent]]' with pid 197
03:33:43.419 spawned: 'bgpd' with pid 605` });
    k.strip(s, { x: 6.35, y: 3.65, w: 3.1, h: 1.4, size: 8.5, text: [br("顺序就是依赖", { bold: true, color: C.tealD }), t("先 redis，再加载 CONFIG_DB，然后 syncd、orchagent，最后各 mgrd 和 FRR。bgpd 不在 start.sh 里，是之后单独拉起的。")] });
  }

  // 23 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  HANDS-ON", "动手与速查", "用哪些命令看？日志在哪？逛一遍 leaf1");

  // 24 CLI FAMILIES
  {
    const s = k.content("PART E  ·  01  ·  CLI FAMILIES", "CLI 家族：每个命令碰的是哪一层");
    k.table(s, [
      ["命令", "作用对象", "leaf1 示例"],
      ["show", "读 Redis / 内核，格式化输出", "show interfaces status"],
      ["config", "校验后写 CONFIG_DB", "config interface shutdown Ethernet0（本讲未执行）"],
      ["sonic-cfggen", "模板渲染；json 与 CONFIG_DB 互转", "sonic-cfggen -d --var-json PORT"],
      ["sonic-db-cli", "按库名访问 Redis", "sonic-db-cli CONFIG_DB hget 'DEVICE_METADATA|localhost' hwsku"],
      ["redis-cli", "按编号直接访问 Redis", "redis-cli -n 1 dbsize        →  1534"],
      ["vtysh", "FRR 路由协议", "vtysh -c 'show ip bgp summary'"],
      ["docker / supervisorctl", "看容器和进程", "真机 docker ps · lab supervisorctl status"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.75, 2.6, 4.55], rowH: 0.37, fontSize: 8.5, firstColAccent: true, monoCols: [2] });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, size: 9, text: "lab 里 show 会先报一行 sudo: not found，多数命令仍有输出；show version 会因缺少 debian_version 而失败，改看 sonic_version.yml" });
  }

  // 25 LOGS
  {
    const s = k.content("PART E  ·  02  ·  LOGS", "日志在哪：一个 syslog，两个录制文件");
    k.table(s, [
      ["路径", "内容", "leaf1"],
      ["/var/log/syslog", "所有进程的日志", "651767 行"],
      ["/var/log/swss/swss.rec", "orchagent 收到的 APPL_DB 变化", "414 行"],
      ["/var/log/swss/sairedis.rec", "orchagent 发出的 SAI 调用", "47536 行"],
      ["/var/log/sai_failure_dump/", "SAI 调用失败时的 dump", "空"],
      ["/var/log/frr/", "FRR 日志目录", "空"],
      ["/var/log/supervisor/", "lab 特有：进程启停记录", "supervisord.log"],
    ], { x: 0.55, y: 1.45, w: 6.2, colW: [2.35, 2.6, 1.25], rowH: 0.33, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    k.punch(s, { x: 6.95, y: 1.45, w: 2.5, h: 2.31, label: "真机", size: 10, text: [br("各容器里的 rsyslog"), br("通过 RELP（端口 2514）"), br("把日志转给宿主，"), br("统一写进 /var/log/syslog，"), t("并带上容器名。")] });
    k.code(s, { x: 0.55, y: 3.95, w: 8.9, h: 1.1, size: 7.5, file: "syslog 一行的格式", src: `
Nov 30 03:32:25.902422 leaf1 [[NOTICE]] [[#orchagent]]: :- [[main]]: --- Starting Orchestration Agent ---
// 时间                    主机   级别    进程          函数   消息；orchagent 默认级别 NOTICE` });
  }

  // 26 TOUR
  {
    const s = k.content("PART E  ·  03  ·  TOUR", "动手：5 分钟逛一遍 leaf1");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "leaf1（全部只读，输出为真实采集）", src: `
# 1 平台
$ sonic-db-cli CONFIG_DB hget 'DEVICE_METADATA|localhost' hwsku
Force10-S6000
# 2 各库规模
$ redis-cli -n 0 dbsize ; redis-cli -n 1 dbsize
213
1534
# 3 端口
$ show interfaces status
Ethernet0  25,26,27,28  10G  9100  N/A  fortyGigE0/0  routed  [[up]]  up
# 4 BGP 邻居
$ vtysh -c 'show ip bgp summary'
10.0.2.0  4  65100 ... 01w1d01h        7       12
# 5 一条 ECMP 路由
$ redis-cli -n 0 hget 'ROUTE_TABLE:192.168.2.0/24' nexthop
[[10.0.1.0,10.0.2.0,10.0.3.0,10.0.4.0]]` });
    k.label(s, "练习（都只需要读）", 6.35, 1.45, 3.1);
    k.rows(s, [
      ["Ethernet4 的 SAI OID？", "提示：COUNTERS_PORT_NAME_MAP"],
      ["有几个 ROUTER_INTERFACE？", "逐个对应到接口（提示：PORT_ID）"],
      ["Loopback0 的 IP 何时下发？", "在 swss.rec 里找 INTF_TABLE"],
      ["哪些配置没保存？", "对比 CONFIG_DB 与 config_db.json"],
    ], { x: 6.35, y: 1.75, w: 3.1, rowH: 0.75, gap: 0.08, titleSize: 9.5, bodySize: 8.5 });
  }

  // 27 CHEAT SHEET
  {
    const s = k.content("PART E  ·  04  ·  CHEAT SHEET", "速查表");
    k.table(s, [
      ["想知道", "命令"],
      ["有哪些容器 / 进程", "docker ps（真机）· supervisorctl status（lab）"],
      ["库编号", "cat /var/run/redis/sonic-db/database_config.json"],
      ["某个库有多大", "redis-cli -n <N> dbsize"],
      ["某张表有哪些 key", "redis-cli -n 4 --scan --pattern 'PORT|*'"],
      ["一条配置的内容", "redis-cli -n 4 hgetall 'INTERFACE|Ethernet0|10.0.1.1/31'"],
      ["端口的 SAI OID", "redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0"],
      ["芯片里的对象", "redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY*'"],
      ["版本", "cat /etc/sonic/sonic_version.yml"],
      ["路由协议", "vtysh -c 'show ip bgp summary' · vtysh -c 'show ip route'"],
      ["日志", "tail -f /var/log/syslog · /var/log/swss/swss.rec · sairedis.rec"],
      ["保存配置", "config save（把 CONFIG_DB 写回 config_db.json）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.0, 6.9], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
  }

  // 28 TAKEAWAYS
  k.takeaways([
    ["拆开的交换机", "白盒硬件 + SAI + 开源 Linux NOS，每一层都能换。"],
    ["一切经过 Redis", "进程之间不直接对话，只读写数据库。"],
    ["三个库一条线", "CONFIG_DB → APPL_DB → ASIC_DB，STATE_DB 回报状态。"],
    ["一个容器一件事", "swss 翻译，syncd 驱动芯片，bgp 算路由，database 存一切。"],
    ["先看库，再看日志", "redis-cli 看现状，syslog 和 *.rec 看过程。"],
  ]);

  // 29 Q&A
  k.qa("cover_overview.jpg", "下一讲", "01 交换机转发基础", "二层 MAC 表、VLAN、三层路由、ASIC 流水线：今天见到的这些表，到底在描述什么。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
