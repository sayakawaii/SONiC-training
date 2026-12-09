const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "05-PortsOrch-Training.pptx");
const k = createKit({ title: "PortsOrch Training", foot: "PortsOrch  —  Training" });
const { pres } = k;

function mini(s, { x, y, w, h, title, body, dark = false, size = 9 }) {
  k.rect(s, { x, y, w, h, fill: dark ? C.navy : C.white });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: 0.05, fill: { color: C.teal }, line: { type: "none" } });
  s.addText(title, { x: x + 0.15, y: y + 0.12, w: w - 0.3, h: 0.28, fontFace: B, fontSize: 10.5, bold: true, color: dark ? C.tealL : C.ink, valign: "middle", margin: 0 });
  s.addText(body, { x: x + 0.15, y: y + 0.44, w: w - 0.3, h: h - 0.52, fontFace: B, fontSize: size, color: dark ? "E2E8F0" : C.body, valign: "top", margin: 0 });
}

function node(s, x, y, w, h, text, kind) {
  const fill = kind === "orch" ? C.navy : kind === "db" ? C.tealBg : C.white;
  const color = kind === "orch" ? C.tealL : kind === "db" ? C.tealD : C.ink;
  k.box(s, { x, y, w, h, text, font: M, size: 8, bold: true, fill, color, line: kind ? null : C.line });
}

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_ports.jpg", eyebrow: "SONiC TRAINING  ·  DEEP DIVE 05", title: "PortsOrch", sub: "端口从平台文件到 SAI 对象的完整生命周期",
    quote: [br("端口是所有 orch 的地基。"), t("PortsOrch 没就绪，"), t("其他 orch 都在等", { bold: true, color: C.tealL }), t("。")],
    tags: "PortConfigDone  ·  PortInitDone  ·  hostif  ·  port_state_change  ·  LAG  ·  VLAN",
    note: "所有 lab 案例均在 SONiC Lab leaf2 上实际执行（2026-12-08），执行后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "端口从哪里来", "平台文件、两个写者、两个就绪信号", "P4 – P8", "LuCable"],
    ["B", "创建与初始化", "SAI 端口比对\n初始化与属性下发", "P10 – P14", "LuCpu"],
    ["C", "状态与通知", "oper 通知、观察者\n四个库对照", "P16 – P19", "LuBell"],
    ["D", "LAG 与 VLAN", "teamd、成员状态、bridge port", "P21 – P24", "LuGitMerge"],
    ["E", "排障与速查", "典型问题、动手练习、命令速查", "P26 – P28", "LuWrench"],
  ], "上一讲学了分层排障；这一讲把镜头对准最底层的 PortsOrch。", 0);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  ORIGIN", "端口从哪里来", "从平台文件到 APPL_DB 的第一跳");

  // 4 LIFECYCLE
  {
    const s = k.content("PART A  ·  01  ·  BIG PICTURE", "端口生命周期全景：谁在什么时候写");
    const xs = [0.55, 2.39, 4.23, 6.07, 7.91], w = 1.53, y1 = 1.5, h = 0.78, y2 = 2.75;
    const row1 = [
      ["平台文件\nport_config.ini\nplatform.json", null], ["CONFIG_DB\nPORT|EthernetX", "db"], ["portsyncd（启动）\nportmgrd（运行时）", null],
      ["APPL_DB\nPORT_TABLE", "db"], ["PortsOrch", "orch"],
    ];
    row1.forEach(([txt, kind], i) => {
      node(s, xs[i], y1, w, h, txt, kind);
      if (i < 4) k.arrow(s, xs[i] + w + 0.02, y1 + h / 2, xs[i + 1] - 0.03, y1 + h / 2);
    });
    node(s, xs[4], y2, w, h, "syncd\nSAI PORT / HOSTIF", null);
    node(s, xs[2], y2, w, h, "内核 netdev\nEthernetX", null);
    node(s, xs[0], y2, w, h, "STATE_DB\nPORT_TABLE", "db");
    k.arrow(s, xs[4] + w / 2, y1 + h + 0.02, xs[4] + w / 2, y2 - 0.03);
    k.arrow(s, xs[4] - 0.03, y2 + h / 2, xs[2] + w + 0.03, y2 + h / 2);
    s.addText("创建 hostif 即创建 netdev", { x: xs[2] + w + 0.1, y: y2 + 0.08, w: 2.2, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, margin: 0 });
    k.arrow(s, xs[2] - 0.03, y2 + h / 2, xs[0] + w + 0.03, y2 + h / 2);
    s.addText("portsyncd 写 state ok", { x: xs[0] + w + 0.1, y: y2 + 0.08, w: 2.0, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, margin: 0 });
    const cards = [
      ["启动：portsyncd 搬运", "开机时 portsyncd 把 CONFIG_DB 的 PORT 整表写入 APPL_DB，最后补一条 PortConfigDone。"],
      ["运行时：portmgrd 接管", "portmgrd 只处理 mtu 和 admin_status：先改内核 netdev，成功后再写 APPL_DB，其余字段直接透传。"],
      ["回路：STATE_DB 就绪信号", "netdev 出现后 portsyncd 写 state ok，portmgrd 等守护进程都靠它判断端口能否操作。"],
    ];
    cards.forEach(([ttl, body], i) => mini(s, { x: 0.55 + i * 3.02, y: 3.85, w: 2.86, h: 1.2, title: ttl, body, dark: i === 1 }));
  }

  // 5 PLATFORM FILES
  {
    const s = k.content("PART A  ·  02  ·  PLATFORM", "平台文件：端口的出生证明");
    k.code(s, { x: 0.55, y: 1.45, w: 4.5, h: 1.6, size: 7.5, file: "leaf2$ cat /usr/share/sonic/hwsku/port_config.ini", src: `
# name     lanes        alias          index  speed
Ethernet4  29,30,31,32  fortyGigE0/4   1      40000
Ethernet16 45,46,47,48  fortyGigE0/16  4      40000
Ethernet20 41,42,43,44  fortyGigE0/20  5      40000
Ethernet0  25,26,27,28  fortyGigE0/0   0      40000
Ethernet8  33,34,35,36  fortyGigE0/8   2      40000
Ethernet12 37,38,39,40  fortyGigE0/12  3      40000` });
    k.code(s, { x: 5.2, y: 1.45, w: 4.25, h: 1.6, size: 7.5, file: "leaf2$ cat lanemap.ini（vs 专用）", src: `
eth2:29,30,31,32
eth5:45,46,47,48
eth6:41,42,43,44
eth1:25,26,27,28
eth3:33,34,35,36
eth4:37,38,39,40` });
    k.table(s, [
      ["文件 / 表", "作用", "leaf2 现状"],
      ["port_config.ini", "端口名、lanes、alias、index、speed", "7 行（6 个口）；.orig 有 33 行（32 个口）"],
      ["platform.json + hwsku.json", "新式描述：breakout 模式与默认速率", "两个文件都存在"],
      ["lanemap.ini", "vs 专用：哪个 ethN 承载哪组 lanes", "6 行，对应 6 条实际连线"],
      ["CONFIG_DB PORT", "运行时真正的输入", "32 个 PORT 键（26 个是空闲口）"],
    ], { x: 0.55, y: 3.2, w: 8.9, colW: [2.1, 3.3, 3.5], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    s.addText("lab 启动脚本按实际连线裁剪了 port_config.ini 和 lanemap.ini，但 CONFIG_DB 仍保留 32 个口，PART B 会看到这个差异的后果。", { x: 0.55, y: 4.78, w: 8.9, h: 0.28, fontFace: B, fontSize: 9.5, italic: true, color: C.tealD, margin: 0 });
  }

  // 6 TWO WRITERS
  {
    const s = k.content("PART A  ·  03  ·  WRITERS", "两个写者：portsyncd 与 portmgrd");
    k.code(s, { x: 0.55, y: 1.45, w: 4.35, h: 2.85, size: 7.5, file: "portsyncd.cpp · handlePortConfigFromConfigDB", src: `
Table table(&cfgDb, CFG_PORT_TABLE_NAME);
table.getKeys(keys);
for ( auto &k : keys )
{
    table.get(k, ovalues);
    ...                    // 原样拷贝全部字段
    if (!warm)
    {
        [[p.set(k, attrs);]]   // APPL PORT_TABLE
    }
    g_portSet.insert(k);   // 等 netdev 出现
}
if (!warm)
{
    [[notifyPortConfigDone(p);]]  // count=端口数
}` });
    k.code(s, { x: 5.0, y: 1.45, w: 4.45, h: 2.85, size: 7.5, file: "portmgr.cpp · PortMgr::doTask", src: `
bool portOk = isPortStateOk(alias);
if (!configured)          // 第一次见到这个口
{
    admin_status = DEFAULT_ADMIN_STATUS_STR;
    mtu = DEFAULT_MTU_STR;
}
...                       // 其他字段透传 APPL
if (!portOk)              // netdev 未就绪
    { ...; it++; continue; }
if (!mtu.empty())
    [[setPortMtu(alias, mtu);]]       // ip link + APPL
if (!admin_status.empty())
    [[setPortAdminStatus(alias,]]
                       [[admin_status == "up");]]` });
    k.strip(s, { x: 0.55, y: 4.42, w: 8.9, h: 0.63, size: 9.5, label: "LAB", text: [
      t("改 MTU 时 swss.rec 出现三条 PORT_TABLE SET：先是 alias / lanes / speed 等透传字段，再是 "), mono("mtu:1500"), t("，最后 "), mono("admin_status:up"),
      t("，与 portmgrd 的代码顺序一致。默认值 down / 9100 定义在 portmgr.h。"),
    ] });
  }

  // 7 TWO SIGNALS
  {
    const s = k.content("PART A  ·  04  ·  SIGNALS", "两个就绪信号：PortConfigDone 与 PortInitDone");
    k.code(s, { x: 0.55, y: 1.45, w: 4.3, h: 2.85, size: 7.5, file: "portsorch.cpp · PortsOrch::doPortTask", src: `
if (key == "PortConfigDone")
{
    it = taskMap.erase(it);
    ...
    [[setPortConfigState(PORT_CONFIG_RECEIVED);]]
    it = taskMap.begin();   // 从头再处理一遍
    continue;
}
if (key == "PortInitDone")
{
    if (!m_initDone)
    {
        addSystemPorts();
        [[m_initDone = true;]]
    }
    it = taskMap.erase(it);
    continue;
}` });
    k.table(s, [
      ["时间（11-30）", "leaf2 启动时发生了什么"],
      ["03:32:27.011", "portsyncd 开始读取 CONFIG_DB PORT"],
      ["03:32:32.153", "orchagent：SAI 报告 Get 6 ports"],
      ["03:32:33.511", "swss.rec：PORT_TABLE × 32，PortConfigDone count:32"],
      ["03:32:33.650", "为 Ethernet0 创建 hostif"],
      ["03:32:35.162", "addPortBulk 补建 26 个端口"],
      ["03:32:37.707", "portsyncd 发出 PortInitDone"],
      ["03:32:39.100", "swss.rec：orchagent 收到 PortInitDone"],
    ], { x: 5.0, y: 1.45, w: 4.45, colW: [1.1, 3.35], rowH: 0.34, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    k.strip(s, { x: 0.55, y: 4.42, w: 8.9, h: 0.63, size: 9.5, text: [
      t("PortConfigDone", { bold: true }), t(" 之前，PORT_TABLE 的条目只暂存不处理，收到后才做一次性比对与创建。"),
      t("PortInitDone", { bold: true }), t(" 表示 g_portSet 已清空，即所有端口的 netdev 都已出现。"),
    ] });
  }

  // 8 WHY WAIT
  {
    const s = k.content("PART A  ·  05  ·  GATING", "为什么其他 orch 都要等 PortsOrch");
    k.code(s, { x: 0.55, y: 1.45, w: 4.45, h: 2.75, size: 7.5, file: "portsorch.cpp · allPortsReady / doTask(Consumer&)", src: `
bool PortsOrch::allPortsReady()
{
    return [[m_initDone && m_pendingPortSet.empty()]];
}

void PortsOrch::doTask(Consumer &consumer)
...
else
{
    /* Wait for all ports to be initialized */
    if (!allPortsReady())
    {
        return;
    }
    // VLAN / VLAN_MEMBER / LAG / LAG_MEMBER
}` });
    k.table(s, [
      ["门槛", "何时为真", "谁在用"],
      ["isConfigDone()", "PortConfigDone 处理完，SAI 端口已建齐", "BufferOrch"],
      ["isInitDone()", "收到 PortInitDone", "BufferOrch（voq 交换机）"],
      ["allPortsReady()", "initDone，且没有在等 buffer 的端口", "RouteOrch、NeighOrch、IntfsOrch、CoppOrch、FlexCounterOrch 等"],
    ], { x: 5.15, y: 1.45, w: 4.3, colW: [1.2, 1.55, 1.55], rowH: 0.5, fontSize: 8, firstColAccent: true, monoCols: [0] });
    k.punch(s, { x: 5.15, y: 3.65, w: 4.3, h: 0.55, label: "统计", labelW: 0.6, size: 11, italic: false, text: "orchagent 里除 PortsOrch 外有 28 个源文件调用这些门槛" });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, text: [
      t("BufferOrch 为什么只等 isConfigDone？", { bold: true }),
      t("因为 m_pendingPortSet 记录的正是「buffer 还没配好」的端口。如果 BufferOrch 也等 allPortsReady，双方会互相等待。"),
    ] });
  }

  // 9 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  CREATE", "创建与初始化", "把 APPL_DB 里的一行，变成芯片里的一个端口");

  // 10 PORT DIFF
  {
    const s = k.content("PART B  ·  01  ·  DIFF", "端口比对：SAI 已有的 vs 配置想要的");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 2.05, size: 7.5, file: "portsorch.cpp · PortsOrch::doPortTask（PORT_CONFIG_RECEIVED 分支，节选）", src: `
// Port remove comparison logic          m_portListLaneMap：SAI 启动时已有的端口（按 lanes 索引）
for (auto it = m_portListLaneMap.begin(); it != m_portListLaneMap.end();)
    if (m_lanesAliasSpeedMap.find(it->first) == m_lanesAliasSpeedMap.end())
        portsToRemoveList.push_back(it->second);
// Port add comparison logic             m_lanesAliasSpeedMap：APPL PORT_TABLE 里想要的端口
for (auto it = m_lanesAliasSpeedMap.begin(); it != m_lanesAliasSpeedMap.end();)
    if (m_portListLaneMap.find(it->first) == m_portListLaneMap.end())
        portsToAddList.push_back(it->second);
    else ... [[initExistingPort]](it->second) ...
[[removePortBulk]](portsToRemoveList);   [[addPortBulk]](portsToAddList, addedPorts);   [[initPortsBulk]](addedPorts);` });
    k.table(s, [
      ["leaf2 启动", "数量", "证据"],
      ["SAI 初始端口", "6", "initializePorts: Get 6 ports"],
      ["APPL PORT_TABLE", "32", "PortConfigDone count:32"],
      ["需要新建", "26", "addPortBulk: Created ports（26 个 oid）"],
    ], { x: 0.55, y: 3.65, w: 4.6, colW: [1.35, 0.55, 2.7], rowH: 0.34, fontSize: 8.5, firstColAccent: true, monoCols: [2] });
    k.code(s, { x: 5.3, y: 3.65, w: 4.15, h: 1.4, size: 7.5, file: "sairedis.rec 03:32:34.711", src: `
C|SAI_OBJECT_TYPE_PORT
||oid:0x1000000000148      // Ethernet24
  |SAI_PORT_ATTR_HW_LANE_LIST=4:1,2,3,4
  |SAI_PORT_ATTR_SPEED=100000
||oid:0x1000000000149|...  // 共 26 个` });
  }

  // 11 INIT STEPS
  {
    const s = k.content("PART B  ·  02  ·  INIT", "新端口的初始化：队列、MTU、hostif、计数器");
    k.rows(s, [
      ["PG / Queue / Scheduler Group", "initializePriorityGroupsBulk 等三个函数：读出 SAI 子对象"],
      ["MTU", "initializePortMtuBulk：读取端口当前 MTU"],
      ["hostif", "addHostIntfs：按 APPL oper_status 创建 NETDEV 类型 hostif"],
      ["registerPort", "加入 m_portList，写 COUNTERS_PORT_NAME_MAP，按需安装 flex counter"],
      ["postPortInit", "补充 buffer 参数、支持的速率等，然后打印 Initialized port"],
    ], { x: 0.55, y: 1.45, w: 5.3, rowH: 0.6, gap: 0.08, hot: [2] });
    k.code(s, { x: 6.0, y: 1.45, w: 3.45, h: 1.95, size: 7.5, file: "portsorch.cpp · registerPort", src: `
m_counterNameMapUpdater->
    setCounterNameMap(p.m_alias,
                      p.m_port_id);
// Install a flex counter ...
if (flex_counters_orch->
        getPortCountersState())
{
    [[port_stat_manager.setCounterIdList]](
        p.m_port_id, CounterType::PORT,
        port_counter_stats);
}` });
    k.punch(s, { x: 6.0, y: 3.55, w: 3.45, h: 1.22, label: "LEAF2", size: 10, italic: false, text: "COUNTERS_PORT_NAME_MAP 有 32 项，Ethernet0 对应 oid:0x1000000000005；PORT_STAT_COUNTER 组为 disable，所以 COUNTERS 里没有端口统计。" });
  }

  // 12 ATTR ORDER
  {
    const s = k.content("PART B  ·  03  ·  ATTRIBUTES", "属性下发顺序：doPortTask 里的讲究");
    k.table(s, [
      ["顺序", "APPL 字段", "SAI 属性", "特别处理"],
      ["1", "autoneg", "SAI_PORT_ATTR_AUTO_NEG_MODE", "改模式前先把端口 down"],
      ["2", "speed", "SAI_PORT_ATTR_SPEED", "先查 isSpeedSupported，不支持直接丢弃；autoneg 关且端口 up 时先 down"],
      ["3", "adv_speeds 等", "SAI_PORT_ATTR_ADVERTISED_SPEED", "同样可能先把端口 down"],
      ["4", "mtu", "SAI_PORT_ATTR_MTU", "加 22 字节；同步路由接口和子接口 MTU"],
      ["5", "fec", "SAI_PORT_ATTR_FEC_MODE", "先查 isFecModeSupported"],
      ["6", "admin_status", "SAI_PORT_ATTR_ADMIN_STATE", "最后一步；被临时 down 的口在这里恢复"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.5, 1.25, 2.75, 4.4], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [1, 2] });
    k.code(s, { x: 0.55, y: 3.7, w: 5.6, h: 1.35, size: 7.5, file: "portsorch.cpp · PortsOrch::doPortTask", src: `
// Restore admin status if the port was brought down
if (admin_status != p.m_admin_state_up &&
    pCfg.admin_status.is_set == false)
    { pCfg.admin_status.is_set = true; ... }
/* Last step set port admin status */` });
    k.code(s, { x: 6.3, y: 3.7, w: 3.15, h: 1.35, size: 7.5, file: "portsorch.cpp · setPortMtu", src: `
/* mtu + 14 + 4 + 4 = 22 bytes */
mtu += (uint32_t)(sizeof(
    struct ether_header)
    + FCS_LEN + VLAN_TAG_LEN);` });
  }

  // 13 LAB MTU
  {
    const s = k.content("PART B  ·  04  ·  LAB", "Lab：改一次 MTU，五个地方一起变");
    k.table(s, [
      ["04:40:41", "来源", "config interface mtu Ethernet0 1500"],
      [".962", "swss.rec", "PORT_TABLE SET alias … subport（透传字段）"],
      [".970", "portmgrd", "Configure Ethernet0 MTU to 1500"],
      [".971", "portsyncd", "Publish Ethernet0(ok:up)，STATE mtu=1500"],
      [".974", "swss.rec", "PORT_TABLE SET mtu:1500"],
      [".974", "sairedis", "s PORT …0005  SAI_PORT_ATTR_MTU=1522"],
      [".981", "sairedis", "s ROUTER_INTERFACE …5e9  MTU=1500"],
      [".983", "orchagent", "Set port Ethernet0 MTU to 1500"],
    ], { x: 0.55, y: 1.45, w: 5.75, colW: [0.7, 0.95, 4.1], rowH: 0.34, fontSize: 8.5, firstColAccent: true, monoCols: [0, 2] });
    const HOT = (v) => ({ text: v, options: { fontFace: M, bold: true, color: C.tealD } });
    k.table(s, [
      ["位置", "值"],
      ["CONFIG_DB PORT", "1500"],
      ["APPL_DB PORT_TABLE", "1500"],
      ["STATE_DB PORT_TABLE", "1500"],
      ["内核 Ethernet0", "1500"],
      ["ASIC PORT", HOT("1522")],
      ["ASIC RIF", "1500"],
    ], { x: 6.45, y: 1.45, w: 3.0, colW: [1.9, 1.1], rowH: 0.34, fontSize: 8.5, monoCols: [1] });
    k.strip(s, { x: 0.55, y: 4.38, w: 8.9, h: 0.67, size: 9.5, label: "恢复", text: [
      t("config interface mtu Ethernet0 9100，再删掉 CONFIG 中新增的 mtu 字段（原配置没有它）。ASIC 回到 9122，CONFIG_DB 指纹与改动前一致。"),
    ] });
  }

  // 14 HOSTIF
  {
    const s = k.content("PART B  ·  05  ·  HOSTIF", "hostif：SAI 端口在内核里的影子");
    k.code(s, { x: 0.55, y: 1.45, w: 4.4, h: 2.0, size: 7.5, file: "portsorch.cpp · PortsOrch::addHostIntfs", src: `
attr.id = SAI_HOSTIF_ATTR_TYPE;
attr.value.s32 = [[SAI_HOSTIF_TYPE_NETDEV]];
attr.id = SAI_HOSTIF_ATTR_OBJ_ID;
attr.value.oid = port.m_port_id;
attr.id = SAI_HOSTIF_ATTR_NAME;   // = alias
attr.id = SAI_HOSTIF_ATTR_OPER_STATUS;
attr.value.booldata = isUp;
sai_hostif_api->[[create_hostif]](&host_intfs_id, ...);` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.0, size: 7.5, file: "leaf2$ hgetall …HOSTIF:oid:0xd000000000142", src: `
SAI_HOSTIF_ATTR_TYPE  SAI_HOSTIF_TYPE_NETDEV
SAI_HOSTIF_ATTR_OBJ_ID  oid:0x1000000000005
SAI_HOSTIF_ATTR_NAME  Ethernet0
SAI_HOSTIF_ATTR_OPER_STATUS  true
$ ip -d link show Ethernet0
3: Ethernet0: <...,UP,LOWER_UP> mtu 9100
    tun type tap ...` });
    k.table(s, [
      ["", "Ethernet0 – 20（6 个已连线）", "Ethernet24 – 124（26 个空闲口）"],
      ["ASIC HOSTIF", "有（共 7 个，另 1 个不属于前面板口）", "没有"],
      ["syslog", "Create host interface for port Ethernet0", "Failed to create host interface for port Ethernet24"],
      ["之后", "正常", "不重试；orchdaemon 周期性重打这条失败记录（见 04 案例 3）"],
    ], { x: 0.55, y: 3.6, w: 8.9, colW: [1.2, 3.5, 4.2], rowH: 0.3, fontSize: 8.5, firstColAccent: true });
    s.addText("vs 只给 lanemap.ini 里的 6 组 lanes 配了 veth（syncd：ifup failed on vEthernet24）。这是 vs 的现象，与 PortsOrch 逻辑无关。", { x: 0.55, y: 4.8, w: 8.9, h: 0.25, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0 });
  }

  // 15 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  STATUS", "状态与通知", "链路一断，消息怎样从芯片传到各个 orch");

  // 16 OPER PATH
  {
    const s = k.content("PART C  ·  01  ·  NOTIFICATION", "oper status：从芯片到 APPL_DB 的通知路径");
    const xs = [0.55, 2.88, 5.21, 7.54], w = 1.9, y1 = 1.5, h = 0.7;
    [["syncd / SAI\nport_state_change", null], ["ASIC_DB\nNOTIFICATIONS 通道", "db"], ["PortsOrch\nhandleNotification", "orch"], ["PortsOrch\nupdatePortOperStatus", "orch"]].forEach(([txt, kind], i) => {
      node(s, xs[i], y1, w, h, txt, kind);
      if (i < 3) k.arrow(s, xs[i] + w + 0.02, y1 + h / 2, xs[i + 1] - 0.03, y1 + h / 2);
    });
    const outs = [
      ["APPL PORT_TABLE\noper_status\nflap_count", "db"], ["STATE PORT_TABLE\nspeed / fec", "db"], ["HOSTIF\nOPER_STATUS", null],
      ["NeighOrch\nifChangeInform\nNextHop", "orch"], ["Observer\nFdbOrch\nFgNhgOrch", "orch"],
    ];
    const bw = 1.66, by = 2.85;
    k.line(s, xs[3] + w / 2, y1 + h, xs[3] + w / 2, 2.6);
    k.line(s, 0.55 + bw / 2, 2.6, xs[3] + w / 2, 2.6);
    outs.forEach(([txt, kind], i) => {
      const x = 0.55 + i * 1.81;
      k.arrow(s, x + bw / 2, 2.6, x + bw / 2, by - 0.03);
      node(s, x, by, bw, 0.78, txt, kind);
    });
    mini(s, { x: 0.55, y: 3.85, w: 4.37, h: 1.2, title: "vs 上的触发方式（lab 观察）", body: "vs 没有真实 PHY。admin down 后 syncd 先把 eth1 置 down，再调用 send_port_oper_status_notification 自己发出 port_state_change。" });
    mini(s, { x: 5.08, y: 3.85, w: 4.37, h: 1.2, dark: true, title: "真实硬件（取自源码，未在硬件复现）", body: "由芯片 SDK 回调触发。从 NOTIFICATIONS 通道开始，orchagent 侧的处理与 vs 完全相同。" });
  }

  // 17 UPDATE OPER STATUS
  {
    const s = k.content("PART C  ·  02  ·  FAN-OUT", "updatePortOperStatus：一次状态变化做五件事");
    k.code(s, { x: 0.55, y: 1.45, w: 5.5, h: 3.0, size: 7.5, file: "portsorch.cpp · PortsOrch::updatePortOperStatus（节选）", src: `
if (status == port.m_oper_status)
    return;
[[updateDbPortOperStatus]](port, status);   // APPL oper_status
[[updateDbPortFlapCount]](port, status);    // flap_count 等
port.m_oper_status = status;
bool isUp = status == SAI_PORT_OPER_STATUS_UP;
[[setHostIntfsOperStatus]](port, isUp);     // 内核 carrier
[[gNeighOrch->ifChangeInformNextHop]](port.m_alias, isUp);
for (const auto &child_port : port.m_child_ports)
    gNeighOrch->ifChangeInformNextHop(child_port, isUp);
PortOperStateUpdate update = {port, status};
[[notify]](SUBJECT_TYPE_PORT_OPER_STATE_CHANGE,
       static_cast<void *>(&update));` });
    k.table(s, [
      ["接收者", "方式", "做什么"],
      ["内核", "HOSTIF", "netdev carrier 跟随 oper"],
      ["NeighOrch", "直接调用", "标记下一跳 IFDOWN，从 ECMP 组摘除"],
      ["FdbOrch", "Observer", "端口 down 时清空该口 FDB"],
      ["FgNhgOrch", "Observer", "调整细粒度 ECMP 成员"],
    ], { x: 6.2, y: 1.45, w: 3.25, colW: [0.95, 0.8, 1.5], rowH: 0.5, fontSize: 8, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.58, w: 8.9, h: 0.47, size: 9.5, text: [
      t("NeighOrch 是直接调用，不走 Observer；oper speed 和 fec 由 handleNotification 写 STATE_DB，不在这个函数里。"),
    ] });
  }

  // 18 LAB SHUTDOWN
  {
    const s = k.content("PART C  ·  03  ·  LAB", "Lab：shutdown Ethernet0 的 30 毫秒");
    k.table(s, [
      ["04:40:50", "来源", "config interface shutdown Ethernet0"],
      [".343", "portsyncd", "netlink：Ethernet0 admin:0 oper:0，写 STATE down"],
      [".347", "portmgrd", "Configure Ethernet0 admin status to down"],
      [".348", "sairedis", "s PORT …0005  SAI_PORT_ATTR_ADMIN_STATE=false"],
      [".357", "syncd", "send_port_oper_status_notification … SAI_PORT_OPER_STATUS_DOWN"],
      [".364", "sairedis", "n port_state_change … OPER_STATUS_DOWN（MAC_LOCAL_FAULT）"],
      [".364", "orchagent", "Port Ethernet0 oper state set from up to down"],
      [".365", "sairedis", "s HOSTIF …142  SAI_HOSTIF_ATTR_OPER_STATUS=false"],
      [".367", "sairedis", "r NEXT_HOP_GROUP_MEMBER …5f8（NeighOrch 摘除下一跳）"],
      [".371", "sairedis", "R ROUTE 10.0.1.2/31（内核直连路由消失，RouteOrch 删除）"],
      [".520", "sairedis", "c NEXT_HOP_GROUP …602（剩 3 个下一跳）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.7, 0.95, 7.25], rowH: 0.26, fontSize: 8, firstColAccent: true, monoCols: [0, 2] });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9.5, label: "恢复", text: [
      t("04:40:54 startup：oper up 后邻居和下一跳重建，04:40:56 路由恢复 4 个下一跳；APPL flap_count 从 4 变为 5，BGP 10.0.1.2 重新 Established。"),
    ] });
  }

  // 19 FOUR DBS
  {
    const s = k.content("PART C  ·  04  ·  FOUR DBS", "同一个端口，四个库里各存了什么");
    k.table(s, [
      ["Ethernet0", "CONFIG_DB", "APPL_DB", "STATE_DB", "ASIC_DB"],
      ["speed", "100000", "100000", "10000（oper）", "SPEED=100000"],
      ["mtu", "未配置（默认 9100）", "9100", "9100（内核）", "MTU=9122"],
      ["admin", "up", "up", "up（内核）", "ADMIN_STATE=true"],
      ["oper", "—", "oper_status up", "netdev_oper_status up", "—"],
      ["历史", "—", "flap_count 5、last_up/down_time", "—", "—"],
      ["就绪", "—", "—", "state ok", "—"],
      ["写入者", "用户 / CLI", "portsyncd、portmgrd、PortsOrch", "portsyncd、PortsOrch", "PortsOrch 经 syncd"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.9, 1.6, 2.4, 2.1, 1.9], rowH: 0.36, fontSize: 8.5, firstColAccent: true, monoCols: [1, 2, 3, 4] });
    k.punch(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, label: "观察", labelW: 0.7, size: 11, italic: false, text: "show interfaces status 中已连线口显示 10G、空闲口显示 100G，与 STATE_DB 有无 oper speed 一致" });
  }

  // 20 DIVIDER D
  k.divider("div_l2.jpg", "PART D  ·  LAG & VLAN", "LAG 与 VLAN", "两种「把端口组合起来」的方式");

  // 21 LAG PIPELINE
  {
    const s = k.content("PART D  ·  01  ·  LAG", "LAG：teamd 才是 LACP 的大脑");
    const nodes = [
      ["CONFIG_DB\nPORTCHANNEL\n_MEMBER", "db"], ["teammgrd", null], ["teamd 进程\nLACP", null], ["teamsyncd", null],
      ["APPL_DB\nLAG_TABLE\nLAG_MEMBER", "db"], ["PortsOrch", "orch"],
    ];
    nodes.forEach(([txt, kind], i) => {
      const x = 0.55 + i * 1.51;
      node(s, x, 1.5, 1.33, 0.75, txt, kind);
      if (i < 5) k.arrow(s, x + 1.35, 1.875, x + 1.48, 1.875);
    });
    k.code(s, { x: 0.55, y: 2.45, w: 5.4, h: 1.6, size: 7.5, file: "teamsync.cpp · TeamSync::TeamPortSync::onChange", src: `
team_get_port_enabled(m_team, ifindex, &enabled);
tmp_lag_members[string(ifname)] = enabled;
...
string key = m_lagName + ":" + it.first;
FieldValueTuple l("status", it.second ? "enabled" : "disabled");
[[m_lagMemberTable->set(key, v);]]    // APPL LAG_MEMBER_TABLE` });
    mini(s, { x: 6.1, y: 2.45, w: 3.35, h: 1.6, title: "teammgrd 做什么", body: "建 LAG：启动 teamd -r -t PortChannelX，runner 为 lacp。加成员：先 ip link set down，再 teamdctl port add，最后按 CONFIG 恢复成员的 admin 与 mtu。" });
    k.strip(s, { x: 0.55, y: 4.2, w: 8.9, h: 0.85, size: 9.5, text: [
      t("enabled 表示 teamd 允许该成员收发流量。", { bold: true }),
      t("LACP 协商完全在 teamd 里完成；teamsyncd 只是把结果翻译成 status 字段，PortsOrch 只认这个字段。LAG 本身另由 teamsyncd 写 LAG_TABLE 和 STATE LAG_TABLE state ok。"),
    ] });
  }

  // 22 LAB LAG
  {
    const s = k.content("PART D  ·  02  ·  LAB", "Lab：PortChannel99 的成员为什么不被选中");
    k.code(s, { x: 0.55, y: 1.45, w: 3.1, h: 3.15, size: 7.5, file: "leaf2$ teamdctl PortChannel99 state", src: `
setup:
  runner: lacp
ports:
  Ethernet24
    link watches:
      link summary: down
      instance[link_watch_0]:
        name: ethtool
        link: down
    runner:
      aggregator ID: 0
      [[selected: no]]
      [[state: disabled]]
runner:
  active: yes` });
    k.table(s, [
      ["时间", "来源", "事件"],
      ["41:58.052", "sairedis", "c LAG …60f（空 LAG）"],
      ["41:58.060", "teammgrd", "Start port channel PortChannel99 with teamd"],
      ["41:58.074", "swss.rec", "LAG_TABLE SET admin_status:up mtu:9100"],
      ["42:01.819", "swss.rec", "LAG_MEMBER_TABLE …Ethernet24 status:enabled"],
      ["42:01.825", "sairedis", "c LAG_MEMBER …610"],
      ["42:01.836", "sairedis", "s LAG_MEMBER INGRESS / EGRESS_DISABLE=false"],
      ["42:01.847", "swss.rec", "LAG_MEMBER_TABLE …Ethernet24 status:disabled"],
      ["42:01.847", "sairedis", "s LAG_MEMBER EGRESS / INGRESS_DISABLE=true"],
    ], { x: 3.8, y: 1.45, w: 5.65, colW: [0.85, 0.85, 3.95], rowH: 0.35, fontSize: 8, firstColAccent: true, monoCols: [0, 2] });
    k.strip(s, { x: 0.55, y: 4.72, w: 8.9, h: 0.33, size: 9, text: "Ethernet24 没有连线（link: down），对端也没有 LACP。成员刚加入时上报 enabled，28 ms 后变为 disabled。" });
  }

  // 23 LAG MEMBER CODE
  {
    const s = k.content("PART D  ·  03  ·  LAG MEMBER", "PortsOrch 侧：成员状态只决定收发开关");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "portsorch.cpp · doLagMemberTask / addLagMember（节选）", src: `
// doLagMemberTask
if (m_portVlanMember[port.m_alias].size() > 0)
    { it++; continue; }          // 仍是 VLAN 成员，先等
if (!addLagMember(lag, port, status))
    { it++; continue; }
if (status == "enabled")
    setCollectionOnLagMember(port, true) &&
    setDistributionOnLagMember(port, true);
else /* status == "disabled" */
    setDistributionOnLagMember(port, false) &&
    setCollectionOnLagMember(port, false);

// addLagMember
bool enableForwarding = (member_status == "enabled");
if (!enableForwarding && port.m_type != Port::SYSTEM)
    ... [[SAI_LAG_MEMBER_ATTR_EGRESS_DISABLE]] = true
    ... [[SAI_LAG_MEMBER_ATTR_INGRESS_DISABLE]] = true
sai_lag_api->create_lag_member(...);` });
    k.rows(s, [
      ["启用：先收后发", "先 collection 再 distribution，源码注释：Mellanox 不支持只发不收"],
      ["禁用：先停发再停收", "对象不删除，只把两个 DISABLE 置 true"],
      ["与 VLAN 互斥", "还在 VLAN 里不能进 LAG；还在 LAG 里也不能进 VLAN"],
      ["对象一直在", "not selected 的成员在 ASIC_DB 里照样能看到"],
    ], { x: 6.1, y: 1.45, w: 3.35, rowH: 0.82, gap: 0.08, titleSize: 10.5, bodySize: 9 });
  }

  // 24 VLAN
  {
    const s = k.content("PART D  ·  04  ·  VLAN", "VLAN：bridge port 是端口进 VLAN 的门票");
    k.table(s, [
      ["04:41", "记录", "谁"],
      ["43.979", "swss  VLAN_TABLE:Vlan300 SET", "vlanmgrd 写入"],
      ["43.983", "Create an empty VLAN Vlan300 vid:300", "addVlan"],
      ["46.352", "swss  VLAN_MEMBER_TABLE … untagged", "vlanmgrd 写入"],
      ["46.353", "c BRIDGE_PORT …60d  PORT_ID=Ethernet24", "addBridgePort"],
      ["46.357", "c VLAN_MEMBER …60e  UNTAGGED", "addVlanMember"],
      ["46.359", "s PORT  PORT_VLAN_ID=300", "setPortPvid"],
    ], { x: 0.55, y: 1.45, w: 5.35, colW: [0.65, 3.3, 1.4], rowH: 0.36, fontSize: 8, firstColAccent: true, monoCols: [0, 1] });
    k.code(s, { x: 6.05, y: 1.45, w: 3.4, h: 2.55, size: 7.5, file: "portsorch.cpp · doVlanMemberTask", src: `
/* Defer vlan member add while
   port is still a LAG member */
if (... port.m_lag_member_id
        != SAI_NULL_OBJECT_ID)
    { it++; continue; }

if ([[addBridgePort(port)]] &&
    [[addVlanMember(vlan, port,]]
                  [[tagging_mode)]])
    it = consumer.m_toSync.erase(it);
else
    it++;` });
    k.strip(s, { x: 0.55, y: 4.15, w: 8.9, h: 0.9, size: 9.5, text: [
      t("router port 进不了 VLAN：", { bold: true }), mono("Cannot create bridge port, interface %s is a router port", { fontSize: 8.5 }), br(""),
      t("删除顺序与创建相反（lab 实测）：删 VLAN_MEMBER，PVID 回到 1，FDB flush，BRIDGE_PORT 先置 admin false 再删除。"),
    ] });
  }

  // 25 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  PLAYBOOK", "排障与速查", "把前面的证据链变成排查顺序");

  // 26 ISSUES
  {
    const s = k.content("PLAYBOOK  ·  01  ·  ISSUES", "典型问题：先看哪里");
    k.table(s, [
      ["现象", "先看哪里", "常见原因", "关键日志"],
      ["端口 oper down", "APPL oper_status、STATE netdev_oper_status、sairedis 的 port_state_change", "admin down；对端或光模块；两端 speed / FEC / autoneg 不一致", "oper state set from"],
      ["speed 配不下去", "syslog ERR", "芯片不支持该速率，任务直接丢弃不重试", "Unsupported port %s speed"],
      ["MTU 不一致", "CONFIG / APPL / STATE / 内核 / ASIC 五处", "直接用 ip link 改了 netdev；LAG 成员的 MTU 被 teammgrd 改写", "Setting mtu to alias"],
      ["LAG 成员不被选中", "teamdctl <lag> state、LAG_MEMBER_TABLE status", "物理链路 down；对端没配 LACP 或参数不符", "status:disabled"],
      ["VLAN 成员没下发", "APPL VLAN_MEMBER_TABLE、ASIC VLAN_MEMBER", "端口是 router port；端口仍在 LAG 中", "is a router port"],
      ["启动后其他表都不动", "APPL PORT_TABLE:PortInitDone 是否存在", "有端口 netdev 没出现；有端口 buffer 未就绪", "allPortsReady()"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.35, 2.85, 2.95, 1.75], rowH: 0.44, fontSize: 8, firstColAccent: true, monoCols: [3] });
    s.addText("lab 已复现：oper down、MTU 变化、LAG 成员不被选中；其余三行取自源码，未在 lab 复现。", { x: 0.55, y: 4.8, w: 8.9, h: 0.25, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0 });
  }

  // 27 HANDS-ON
  {
    const s = k.content("PLAYBOOK  ·  02  ·  HANDS-ON", "动手练习：在 leaf2 上走一遍");
    k.rows(s, [
      ["只读：一个端口在四个库里", "redis-cli -n 4 / 0 / 6 / 1 分别查看 Ethernet0，对照第 19 页的表"],
      ["只读：启动时间线", "在 swss.rec 和 syslog 里找 PortConfigDone、PortInitDone，排出第 7 页的表"],
      ["写（仅 leaf2）：改 MTU", "config interface mtu Ethernet24 1500，看五处变化；恢复后删掉多出来的 mtu 字段"],
      ["写（仅 leaf2）：shutdown / startup", "对 Ethernet0 操作，按第 18 页逐行找证据；结束后确认 BGP 4 个邻居都是 Established"],
      ["写（仅 leaf2）：PortChannel + VLAN", "用空闲口 Ethernet24 建 PortChannel99 和 Vlan300，看 teamdctl state 与 BRIDGE_PORT，最后全部删除"],
    ], { x: 0.55, y: 1.45, w: 8.9, rowH: 0.6, gap: 0.08, hot: [2, 3, 4], titleSize: 10.5, bodySize: 9 });
  }

  // 28 CHEAT SHEET
  {
    const s = k.content("PLAYBOOK  ·  03  ·  CHEAT SHEET", "命令速查");
    k.table(s, [
      ["想看", "命令"],
      ["端口配置", "redis-cli -n 4 hgetall 'PORT|Ethernet0'"],
      ["orchagent 的输入", "redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet0'"],
      ["内核侧状态", "redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet0' · ip -d link show Ethernet0"],
      ["端口 oid", "redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0"],
      ["ASIC 端口属性", "redis-cli -n 1 hgetall ASIC_STATE:SAI_OBJECT_TYPE_PORT:oid:0x…"],
      ["就绪信号", "grep -E 'PortConfigDone|PortInitDone' /var/log/swss/swss.rec"],
      ["oper 通知", "grep port_state_change /var/log/swss/sairedis.rec"],
      ["LAG", "teamdctl PortChannel99 state · redis-cli -n 0 keys 'LAG_MEMBER_TABLE*'"],
      ["VLAN", "bridge vlan show · redis-cli -n 1 keys '*VLAN_MEMBER*'"],
      ["汇总", "show interfaces status"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.7, 7.2], rowH: 0.32, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["两个写者", "portsyncd 启动时整表搬运 PORT，portmgrd 运行时只管 mtu 和 admin_status。"],
    ["两个信号", "PortConfigDone 触发端口比对与创建；PortInitDone 后其他 orch 才开始干活。"],
    ["加 22 字节", "SAI 端口 MTU 是配置值加 22，路由接口 MTU 与配置值相同。"],
    ["一条通知链", "port_state_change 进来后依次更新 APPL、hostif、NeighOrch 和 Observer。"],
    ["看 enabled", "LAG 成员由 teamd 判定，PortsOrch 只开关收发；VLAN 成员先要有 bridge port。"],
  ]);

  // 30 Q&A
  k.qa("cover_ports.jpg", "下一讲", "06 cfgmgr", "CONFIG_DB 到 APPL_DB 的翻译层：portmgrd、intfmgrd、vlanmgrd、teammgrd 等守护进程如何配置内核、等待依赖。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
