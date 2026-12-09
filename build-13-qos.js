const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "13-QoS-Buffer-Training.pptx");
const k = createKit({ title: "Buffer / QoS / PFC Training", foot: "Buffer / QoS / PFC  —  Training" });
const { pres } = k;

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_qos.jpg", eyebrow: "SONiC TRAINING  ·  FEATURE 13", title: "Buffer / QoS / PFC", sub: "无损以太网：从 DSCP 映射到 PFC watchdog",
    quote: [t("无损的关键是"), t("在缓存用完之前叫上游停下", { bold: true, color: C.tealL }), t("，并且别让它一直停着。")],
    tags: "DSCP_TO_TC_MAP  ·  BUFFER_PROFILE  ·  buffermgrd  ·  QosOrch  ·  BufferOrch  ·  PFC  ·  PfcWdSwOrch",
    note: "lab 写操作均在 spine2 上执行（2026-12-08 04:54–04:58 UTC），结束后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "QoS 映射", "为什么需要无损\nDSCP、TC、队列与 PG\nQosOrch 怎么下发", "P4 – P6", "LuShuffle"],
    ["B", "Buffer 模型", "池、模板、PG、队列\n传统与动态模型\nBufferOrch 与 SAI", "P8 – P11", "LuLayers"],
    ["C", "PFC 与 watchdog", "开启 PFC 与看门狗\n风暴检测与动作\nlab 能看到什么", "P13 – P15", "LuTimer"],
    ["D", "排障与动手", "典型问题\n三层对照与恢复", "P17 – P18", "LuWrench"],
  ], "QoS 决定流量进哪个队列，Buffer 决定每个队列能用多少缓存，PFC 让无损队列在缓存用完前叫停上游。", 1);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  QOS MAPPING", "QoS 映射", "一个报文的 DSCP，怎样决定它进哪个队列、记在哪个 PG");

  // 4 WHY LOSSLESS
  {
    const s = k.content("PART A  ·  01  ·  WHY LOSSLESS", "为什么要无损：RDMA 怕丢包");
    const nodes = [["发送端\nRoCE 网卡", C.navy], ["交换机入口\nPG 3", C.teal], ["出口队列 3", C.teal], ["接收端", C.navy]];
    const bw = 1.7, gap = 0.7, y = 1.5, bh = 0.6;
    nodes.forEach(([txt, c], i) => {
      const x = 0.55 + i * (bw + gap);
      k.box(s, { x, y, w: bw, h: bh, text: txt, size: 9, bold: true, fill: c, color: C.white, line: null });
      if (i < nodes.length - 1) k.arrow(s, x + bw + 0.03, y + bh / 2, x + bw + gap - 0.03, y + bh / 2, C.teal, 1.75);
    });
    const c1 = 0.55 + bw / 2, c2 = 0.55 + bw + gap + bw / 2;
    k.line(s, c2, y + bh, c2, y + bh + 0.22, "DC2626", 1.5, "dash");
    k.line(s, c2, y + bh + 0.22, c1, y + bh + 0.22, "DC2626", 1.5, "dash");
    k.arrow(s, c1, y + bh + 0.22, c1, y + bh + 0.02, "DC2626", 1.5, "dash");
    s.addText("PFC PAUSE：只暂停优先级 3，其他优先级照常发送", { x: c1 + 0.15, y: y + bh + 0.25, w: 4.5, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: "DC2626", margin: 0 });
    k.table(s, [
      ["机制", "作用", "SONiC 里对应"],
      ["PFC（802.1Qbb）", "按优先级发 PAUSE，只停一个类别", "PORT_QOS_MAP  pfc_enable"],
      ["xoff / xon", "触发与解除 PAUSE 的水位（具体语义因芯片而异）", "BUFFER_PROFILE  xoff · xon"],
      ["headroom", "吸收 PAUSE 生效前还在路上的字节", "profile 的 size；动态模型现算"],
      ["ECN / WRED", "队列变长时先打标，让发送端提前降速", "WRED_PROFILE  ecn"],
      ["PFC watchdog", "对端一直 PAUSE 时，停用这个队列的 PFC", "PFC_WD"],
    ], { x: 0.55, y: 2.7, w: 8.9, colW: [1.6, 4.2, 3.1], rowH: 0.28, fontSize: 8.5, firstColAccent: true, monoCols: [2] });
    k.strip(s, { x: 0.55, y: 4.47, w: 8.9, h: 0.58, size: 8.5, text: "RoCEv2 把 RDMA 跑在 UDP 上，丢包后要靠网卡重传，代价很高。spine2 的 AZURE 模板把 3、4 当作无损类：BUFFER_QUEUE 3-4 用的是 egress_lossless_profile。" });
  }

  // 5 MAPPING
  {
    const s = k.content("PART A  ·  02  ·  MAPS", "映射链：DSCP 到 TC，再到队列和 PG");
    const y1 = 1.45, y2 = 1.92, bh = 0.38;
    const v = (x, w, y, txt) => k.box(s, { x, y, w, h: bh, text: txt, size: 9, bold: true, fill: C.navy, color: C.white, line: null });
    const m = (x, w, y, txt) => k.box(s, { x, y, w, h: bh, text: txt, size: 8, font: M, fill: C.tealBg, color: C.tealD, line: null });
    v(0.55, 0.95, y1, "DSCP 46"); k.arrow(s, 1.52, y1 + bh / 2, 1.68, y1 + bh / 2);
    m(1.7, 1.75, y1, "DSCP_TO_TC_MAP"); k.arrow(s, 3.47, y1 + bh / 2, 3.63, y1 + bh / 2);
    v(3.65, 0.8, y1, "TC 5"); k.arrow(s, 4.47, y1 + bh / 2, 4.63, y1 + bh / 2);
    m(4.65, 1.75, y1, "TC_TO_QUEUE_MAP"); k.arrow(s, 6.42, y1 + bh / 2, 6.58, y1 + bh / 2);
    v(6.6, 1.2, y1, "出口队列 5");
    k.line(s, 4.05, y1 + bh, 4.05, y2 + bh / 2);
    k.arrow(s, 4.05, y2 + bh / 2, 4.63, y2 + bh / 2);
    m(4.65, 2.3, y2, "TC_TO_PRIORITY_GROUP_MAP"); k.arrow(s, 6.97, y2 + bh / 2, 7.13, y2 + bh / 2);
    v(7.15, 1.2, y2, "入口 PG 0");
    k.table(s, [
      ["表（都叫 AZURE）", "spine2 上的值", "ASIC 对象"],
      ["DSCP_TO_TC_MAP", "3→3 · 4→4 · 5→2 · 8→0 · 46→5 · 48→6，其余都到 1（共 64 项）", "QOS_MAP …5de"],
      ["TC_TO_QUEUE_MAP", "0–7 一一对应", "QOS_MAP …5e3"],
      ["TC_TO_PRIORITY_GROUP_MAP", "3→3 · 4→4 · 7→7，其余映射到 0", "QOS_MAP …5e2"],
      ["MAP_PFC_PRIORITY_TO_QUEUE", "0–7 一一对应", "QOS_MAP …5df"],
      ["PORT_QOS_MAP|global", "dscp_to_tc_map AZURE；没有按端口的条目", "SWITCH 级 DSCP_TO_TC_MAP"],
    ], { x: 0.55, y: 2.45, w: 8.9, colW: [2.45, 4.35, 2.1], rowH: 0.27, fontSize: 8, firstColAccent: true, monoCols: [0, 2] });
    k.code(s, { x: 0.55, y: 4.18, w: 5.4, h: 0.87, size: 7.5, file: "spine2  CONFIG_DB", src: `
SCHEDULER|scheduler.0  DWRR 14    SCHEDULER|scheduler.1  DWRR 15
WRED_PROFILE|AZURE_LOSSLESS  ecn ecn_all  green_min 1048576
  green_max 2097152  green_drop_probability 5` });
    k.strip(s, { x: 6.15, y: 4.18, w: 3.3, h: 0.87, size: 8.5, text: "QUEUE 表为空：scheduler 和 WRED 对象已建好，但没有绑到任何队列" });
  }

  // 6 QOSORCH
  {
    const s = k.content("PART A  ·  03  ·  QOSORCH", "QosOrch：直接读 CONFIG_DB，原地改 map");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 3.6, size: 7, file: "qosorch.cpp  QosMapHandler::processWorkItem()（节选）", src: `
// orchdaemon.cpp：不经 APPL_DB
gQosOrch = new QosOrch([[m_configDb]], qos_tables);

if (op == SET_COMMAND)
{
    if (SAI_NULL_OBJECT_ID != sai_object)
    {
        // set_qos_map_attribute
        if (![[modifyQosItem]](sai_object, attributes))
            return task_process_status::task_failed;
        SWSS_LOG_NOTICE("Set [%s:%s]", ...);
    }
    else
    {
        // create_qos_map
        sai_object = [[addQosItem]](attributes);
        SWSS_LOG_NOTICE("Created [%s:%s]", ...);
    }
}
else if (op == DEL_COMMAND)
{
    if (gQosOrch->isObjectBeingReferenced(...))
        return task_process_status::task_need_retry;
    removeQosItem(sai_object);
}` });
    k.code(s, { x: 5.35, y: 1.45, w: 4.1, h: 2.45, size: 7, file: "spine2  46 改成 6，再改回 5（04:54）", src: `
$ redis-cli -n 4 hset 'DSCP_TO_TC_MAP|AZURE' 46 6
// swss.rec
DSCP_TO_TC_MAP|AZURE|SET|...|[[46:6]]|...
// sairedis.rec：同一个 oid，原地 set
04:54:03.375 [[s]] QOS_MAP:oid:0x140000000005de
  MAP_TO_VALUE_LIST={"count":64,...}
// syslog
processWorkItem: Set [DSCP_TO_TC_MAP:AZURE]
// ASIC 里的列表
dscp 46 -> tc 6       // 改回 5 后恢复 tc 5
$ hset ... 46 5    // 04:54:06，列表与基线一致` });
    k.strip(s, { x: 5.35, y: 4.05, w: 4.1, h: 1.0, size: 8.5, text: "改一个条目不会新建对象：QosOrch 找到已有 oid，把 64 项整表重写一次。端口和交换机对它的引用不受影响。" });
  }

  // 7 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  BUFFER", "Buffer 模型", "池、模板、PG、队列：缓存是怎么分出去的");

  // 8 BUFFER OBJECTS
  {
    const s = k.content("PART B  ·  01  ·  OBJECTS", "四张 buffer 表：池、模板、PG、队列");
    const cols = [[0.55, 2.4, "BUFFER_POOL"], [3.45, 2.5, "BUFFER_PROFILE"], [6.45, 3.0, "BUFFER_PG / BUFFER_QUEUE"]];
    cols.forEach(([x, w, h1]) => s.addText(h1, { x, y: 1.45, w, h: 0.22, fontFace: M, fontSize: 8.5, bold: true, color: C.tealD, margin: 0 }));
    const rowsY = [1.75, 2.45, 3.15], bh = 0.58;
    const data = [
      ["ingress_lossless_pool\ningress · dynamic · 12766208", "ingress_lossy_profile\nsize 0 · dynamic_th 3", "BUFFER_PG|<port>|0\n32 个口都只有这一项"],
      ["egress_lossless_pool\negress · static · 12766208", "egress_lossless_profile\nsize 0 · static_th 12766208", "BUFFER_QUEUE|<port>|3-4\n无损队列"],
      ["egress_lossy_pool\negress · dynamic · 7326924", "egress_lossy_profile\nsize 1518 · dynamic_th 3", "BUFFER_QUEUE|<port>|0-2 / 5-6\n有损队列"],
    ];
    data.forEach((r, i) => {
      const y = rowsY[i];
      k.box(s, { x: 0.55, y, w: 2.4, h: bh, text: r[0], size: 7.5, font: M, fill: C.navy, color: C.white, line: null });
      k.box(s, { x: 3.45, y, w: 2.5, h: bh, text: r[1], size: 7.5, font: M, fill: C.teal, color: C.white, line: null });
      k.box(s, { x: 6.45, y, w: 3.0, h: bh, text: r[2], size: 7.5, font: M, fill: C.white, color: C.ink, line: C.line });
      k.arrow(s, 6.43, y + bh / 2, 5.97, y + bh / 2, C.tealD, 1.5);
      k.arrow(s, 3.43, y + bh / 2, 2.97, y + bh / 2, C.tealD, 1.5);
    });
    s.addText("箭头表示引用：PG / 队列引用 profile，profile 引用 pool", { x: 0.55, y: 3.8, w: 8.9, h: 0.2, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.strip(s, { x: 0.55, y: 4.1, w: 4.35, h: 0.95, size: 8.5, label: "没有无损 PG", stack: true, text: [t("BUFFER_PG 只有 |0，没有 |3-4：所有口的 CABLE_LENGTH 都是 0m，buffermgrd 不生成无损 profile（下一页）")] });
    k.strip(s, { x: 5.1, y: 4.1, w: 4.35, h: 0.95, size: 8.5, label: "ASIC 侧", stack: true, text: [t("BUFFER_POOL 3 个、BUFFER_PROFILE 3 个；IPG 256 个、QUEUE 672 个。STATE_DB 记录每口 8 个 PG、20 个队列")] });
  }

  // 9 TRADITIONAL
  {
    const s = k.content("PART B  ·  02  ·  TRADITIONAL", "传统模型：buffermgrd 查表生成无损 PG");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 3.6, size: 7, file: "cfgmgr/buffermgr.cpp  doSpeedUpdateTask()（节选）", src: `
cable = m_cableLenLookup[port];
if (cable == [["0m"]])
{
    SWSS_LOG_NOTICE("Not creating/updating PG profile
        for port %s. Cable length is set to %s", ...);
    return task_process_status::task_success;
}
...
// PORT_QOS_MAP 还没到：先不处理
if (m_portPfcStatus.count(port) == 0)
    return task_process_status::task_success;
pfc_enable = m_portPfcStatus[port];

speed = m_speedLookup[port];
// key format is pg_lossless_<speed>_<cable>_profile
string buffer_profile_key = [["pg_lossless_"]] + speed
                          + "_" + cable + "_profile";
...
if (m_pgProfileLookup.count(speed) == 0 || ...)
    return task_process_status::task_invalid_entry;` });
    k.code(s, { x: 5.35, y: 1.45, w: 4.1, h: 2.75, size: 7, file: "spine2  Ethernet16（04:57:04–04:57:08）", src: `
$ hset 'CABLE_LENGTH|AZURE' Ethernet16 5m
// 还没有 pfc_enable，buffermgrd 不动作
$ hset 'PORT_QOS_MAP|Ethernet16' \\
      pfc_enable 3,4 pfcwd_sw_enable 3,4
// syslog
buffermgrd: doSpeedUpdateTask: Creating new
  profile 'pg_lossless_100000_5m_profile'
// CONFIG_DB 多了两个键，都是 buffermgrd 写的
BUFFER_PROFILE|[[pg_lossless_100000_5m_profile]]
  pool ingress_lossless_pool  size 56368
  xon 18432  xon_offset 2496  xoff 55120
  dynamic_th -3
BUFFER_PG|Ethernet16|[[3-4]]
  profile pg_lossless_100000_5m_profile` });
    k.strip(s, { x: 5.35, y: 4.32, w: 4.1, h: 0.73, size: 8.5, text: "数值来自 pg_profile_lookup.ini 的「100000 5m」一行。buffermgrd 再把 BUFFER_* 复制到 APPL_DB，键的分隔符从「|」换成「:」" });
  }

  // 10 DYNAMIC
  {
    const s = k.content("PART B  ·  03  ·  DYNAMIC", "动态模型：headroom 由 Lua 插件现算");
    k.table(s, [
      ["", "traditional（spine2）", "dynamic"],
      ["启动参数", "-l pg_profile_lookup.ini", "-a asic_table.json"],
      ["DEVICE_METADATA", "buffer_model traditional", "buffer_model dynamic"],
      ["headroom 来源", "查表：速率 + 线缆长度", "平台 Lua 插件现算"],
      ["无损 profile 写到", "CONFIG_DB，再复制到 APPL_DB", "直接写 APPL_DB"],
      ["admin down 的口", "只有 mellanox / barefoot 回收", "不下发 PG 和队列"],
    ], { x: 0.55, y: 1.45, w: 4.3, colW: [1.25, 1.6, 1.45], rowH: 0.42, fontSize: 8, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.1, w: 4.3, h: 0.95, size: 8.5, text: "buffermgrd 按命令行选模型：带 -a 进入 BufferMgrDynamic，带 -l 进入 BufferMgr。spine2 用的是 -l 加 hwsku 目录下的 pg_profile_lookup.ini" });
    k.code(s, { x: 5.05, y: 1.45, w: 4.4, h: 3.2, size: 7, file: "cfgmgr/buffer_headroom_mellanox.lua（节选）", src: `
// vs 平台的 buffer_headroom_vs.lua 指向这个文件
bytes_on_cable = 2 * cable_length * port_speed
    * 1000000000 / speed_of_light / (8 * 1000)
propagation_delay = port_mtu + bytes_on_cable
    + 2 * bytes_on_gearbox + mac_phy_delay
    + peer_response_time + kb_on_tile

xoff_value = lossless_mtu
    + propagation_delay * cell_occupancy
xoff_value = math.ceil(xoff_value / 1024) * 1024
xon_value = pipeline_latency
...
headroom_size = [[xoff_value + xon_value]]
    + speed_overhead
// speed_of_light = 198000000
// 线缆越长、速率越高，xoff 越大` });
    s.addText("本页右侧未在 lab 复现，取自源码（spine2 是 traditional 模型）", { x: 5.05, y: 4.75, w: 4.4, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 11 BUFFERORCH
  {
    const s = k.content("PART B  ·  04  ·  BUFFERORCH", "BufferOrch：APPL_DB 字段变成 SAI 属性");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 3.6, size: 7, file: "orchagent/bufferorch.cpp（节选）", src: `
// processBufferProfile()
else if (field == buffer_xoff_field_name)
{
    attr.value.u64 = (uint64_t)stoul(value);
    attr.id = [[SAI_BUFFER_PROFILE_ATTR_XOFF_TH]];
    attribs.push_back(attr);
    is_lossless = true;
}
else if (field == buffer_size_field_name)
{
    attr.id = SAI_BUFFER_PROFILE_ATTR_BUFFER_SIZE;
    ...
}
else if (field == buffer_dynamic_th_field_name)
{
    ...
    attr.id = SAI_BUFFER_PROFILE_ATTR_SHARED_DYNAMIC_TH;
}
// processPriorityGroup()：DEL 时 profile 为 NULL
attr.id = [[SAI_INGRESS_PRIORITY_GROUP_ATTR_BUFFER_PROFILE]];
attr.value.oid = sai_buffer_profile;` });
    k.code(s, { x: 5.35, y: 1.45, w: 4.1, h: 2.6, size: 7, file: "spine2  sairedis.rec（04:57:08，精简）", src: `
// PORT_QOS_MAP pfc_enable 3,4
s PORT …0f3 [[PRIORITY_FLOW_CONTROL=24]]
// BUFFER_PROFILE_TABLE 到达
c BUFFER_PROFILE …5f5  POOL_ID=…5be
  XON_TH=18432  XON_OFFSET_TH=2496
  XOFF_TH=55120  RESERVED_BUFFER_SIZE=56368
  THRESHOLD_MODE_DYNAMIC  SHARED_DYNAMIC_TH=-3
// BUFFER_PG_TABLE Ethernet16:3-4，批量 set
S INGRESS_PRIORITY_GROUP
  …4df  BUFFER_PROFILE=…5f5
  …4e0  BUFFER_PROFILE=…5f5` });
    k.strip(s, { x: 5.35, y: 4.17, w: 4.1, h: 0.88, size: 8.5, text: "24 就是第 3、4 位。键里的 3-4 是区间，BufferOrch 拆成两个 IPG 一次批量设置；size 在 ASIC_DB 里显示为 RESERVED_BUFFER_SIZE。" });
  }

  // 12 DIVIDER C
  k.divider("div_adv.jpg", "PART C  ·  PFC & WATCHDOG", "PFC 与 watchdog", "开 PFC 很简单，难的是对端一直 PAUSE 时怎么办");

  // 13 PFC + PFCWD
  {
    const s = k.content("PART C  ·  01  ·  ENABLE", "开启 PFC 与 watchdog：两个字段一张表");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 2.6, size: 7, file: "qosorch.cpp  handlePortQosMapTable()（节选）", src: `
else if (fvField(*it) == [[pfc_enable_name]] ||
         fvField(*it) == [[pfcwd_sw_enable_name]])
{
    ...
        bitmask |= (uint8_t)(1 << q_val);
    if (fvField(*it) == pfc_enable_name)
        pfc_enable = bitmask;
    else
        pfcwd_sw_enable = bitmask;
}
...
if (pfc_enable || old_pfc_enable)
    gPortsOrch->setPortPfc(port.m_port_id, pfc_enable);
// Save pfd_wd bitmask unconditionally
gPortsOrch->setPortPfcWatchdogStatus(port.m_port_id,
                                     pfcwd_sw_enable);` });
    k.strip(s, { x: 0.55, y: 4.17, w: 4.6, h: 0.88, size: 8.5, text: "pfc_enable 决定 ASIC 上的 PFC 位；pfcwd_sw_enable 决定看门狗盯哪些队列。PFC_WD 表由 PfcWdSwOrch 直接从 CONFIG_DB 订阅。" });
    k.code(s, { x: 5.35, y: 1.45, w: 4.1, h: 3.6, size: 7, file: "spine2  PFC_WD|Ethernet16（04:57:13）", src: `
$ hset 'PFC_WD|Ethernet16' action [[alert]] \\
      detection_time 200 restoration_time 200
// syslog
createEntry: Started PFC Watchdog on port Ethernet16
// sairedis：只登记 flex counter，不建 SAI 对象
p PFC_WD:…0f3  PORT_COUNTER_ID_LIST=
    PFC_3/4_RX_PKTS, PFC_3/4_RX_PAUSE_DURATION_US
p PFC_WD:…198,…197  QUEUE_COUNTER_ID_LIST=
    CURR_OCCUPANCY_BYTES, PACKETS
// COUNTERS:oid:0x15000000000197
PFC_WD_ACTION alert  PFC_WD_STATUS [[operational]]
PFC_WD_DETECTION_TIME 200000    // 微秒
$ pfcwd show config
Ethernet16  alert  200  200  disable
$ pfcwd show stats
(只有表头)` });
  }

  // 14 STORM
  {
    const s = k.content("PART C  ·  02  ·  STORM", "风暴检测：Lua 判定，orchagent 执行");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 3.0, size: 7, file: "orchagent/pfc_detect_vs.lua（节选）", src: `
local queue_index = redis.call('HGET',
      '[[COUNTERS_QUEUE_INDEX_MAP]]', KEYS[i])
local port_id = redis.call('HGET',
      'COUNTERS_QUEUE_PORT_MAP', KEYS[i])
if queue_index and port_id then
  ...
  if (occupancy_bytes > 0 and packets - packets_last == 0
      and pfc_rx_packets - pfc_rx_packets_last > 0) or
     ([[debug_storm == "enabled"]]) or
     (occupancy_bytes == 0 and packets - packets_last == 0
      and storm_condition) then
    if time_left <= poll_time then
      redis.call('PUBLISH', 'PFC_WD_ACTION',
                 '["' .. KEYS[i] .. '","[[storm]]"]')` });
    s.addText([br("storm_condition：一个轮询周期里，PFC 暂停时长增长超过周期的 80%"), t("本页未在 lab 复现，取自源码与 orchdaemon.cpp 的平台分支")], { x: 0.55, y: 4.55, w: 4.6, h: 0.45, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.table(s, [
      ["action", "vs（本 lab）", "Broadcom 软件模式"],
      ["drop", "PfcWdZeroBufferHandler", "PfcWdAclHandler"],
      ["forward", "PfcWdLossyHandler", "PfcWdLossyHandler"],
      ["alert", "PfcWdActionHandler", "PfcWdActionHandler"],
    ], { x: 5.35, y: 1.45, w: 4.1, colW: [0.8, 1.65, 1.65], rowH: 0.3, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1, 2] });
    k.rows(s, [
      ["ZeroBuffer", "队列换成零缓存 profile，并清掉该优先级的 PFC 位"],
      ["Lossy / Acl", "清 PFC 位按有损转发；Acl 版再用 TC 匹配的 ACL 丢包"],
      ["Action", "只写日志和计数，不改转发"],
    ], { x: 5.35, y: 2.75, w: 4.1, rowH: 0.52, gap: 0.06, titleSize: 9, bodySize: 8 });
    k.strip(s, { x: 5.35, y: 4.5, w: 4.1, h: 0.55, size: 8, text: "收到 storm：syslog 报 PFC storm，APPL_DB 写 PFC_WD_TABLE_INSTORM；restore 由 pfc_restore.lua 发出" });
  }

  // 15 LAB STORM
  {
    const s = k.content("PART C  ·  03  ·  LAB LIMITS", "lab：模拟风暴没触发，卡在计数映射");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 2.65, size: 7, file: "spine2（04:57:18）", src: `
$ redis-cli -n 2 hset COUNTERS:oid:0x15000000000197 \\
      DEBUG_STORM enabled
// 等 4 秒，PFC_WD 轮询周期 100 ms
PFC_WD_STATUS                          [[operational]]
PFC_WD_QUEUE_STATS_DEADLOCK_DETECTED   0
$ redis-cli -n 0 keys '*INSTORM*'
(empty)
// Lua 第一步查的两张映射表里都没有它
oid:0x15000000000197 idx= port=
$ redis-cli -n 2 hlen COUNTERS_QUEUE_INDEX_MAP
32              // 每个口只有 :7 这一项
$ redis-cli -n 2 hdel ... DEBUG_STORM` });
    k.strip(s, { x: 0.55, y: 4.22, w: 4.6, h: 0.83, size: 8, text: "要让它触发，得先开 FLEX_COUNTER_TABLE|QUEUE。可这会给 32 个口全部生成映射并登记计数，disable 只是暂停轮询，回不到原状，所以本 lab 没做" });
    k.table(s, [
      ["项目", "docker-sonic-vs 上的表现"],
      ["配置链路", "完整：buffermgrd、QosOrch、BufferOrch、PfcWdSwOrch 都照常处理"],
      ["ASIC_DB", "完整：QOS_MAP、BUFFER_PROFILE、IPG 属性、PFC 位都看得到"],
      ["真实缓存", "没有：CURR_OCCUPANCY_BYTES 为 0，不会有拥塞"],
      ["PFC 帧", "没有：PFC_3_RX_PKTS 一直是 0"],
      ["风暴", "只能用 DEBUG_STORM 模拟，前提是队列映射存在"],
      ["PG 计数", "COUNTERS_PG_NAME_MAP 为空"],
    ], { x: 5.35, y: 1.45, w: 4.1, colW: [1.0, 3.1], rowH: 0.42, fontSize: 8, firstColAccent: true });
    s.addText("完整风暴流程见 sonic-swss tests/test_pfcwd.py，未在 lab 复现", { x: 5.35, y: 4.55, w: 4.1, h: 0.4, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 16 DIVIDER D
  k.divider("div_hands.jpg", "PART D  ·  TROUBLESHOOT & LAB", "排障与动手", "按 CONFIG_DB、APPL_DB、ASIC_DB 三层对照");

  // 17 ISSUES
  {
    const s = k.content("PART D  ·  01  ·  ISSUES", "典型问题：现象、证据、原因");
    k.table(s, [
      ["现象", "去哪看", "常见原因"],
      ["无损 PG 没生成", "syslog buffermgrd", "CABLE_LENGTH 是 0m（spine2 所有口都是）"],
      ["buffermgrd 报 No PG profile configured", "pg_profile_lookup.ini", "速率和线缆长度的组合不在查找表里"],
      ["PORT_QOS_MAP 迟迟不生效", "swss.rec · INFO 日志", "引用的 map 还没创建，任务 need_retry"],
      ["map 删不掉", "syslog Can't remove object", "仍被 PORT_QOS_MAP 引用，标记 pending remove"],
      ["PFC_WD 配了没启动", "syslog No lossless TC found", "PORT_QOS_MAP 里没有 pfcwd_sw_enable"],
      ["pfcwd show stats 为空", "COUNTERS_QUEUE_NAME_MAP", "QUEUE 计数没开，队列不在映射里（lab 复现）"],
      ["阈值类型改不过去", "INFO 日志 Skip setting", "THRESHOLD_MODE 只能创建时设；要删了重建"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.75, 2.45, 3.7], rowH: 0.33, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    k.code(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 7, file: "spine2 syslog（恢复 cable 为 0m 时，04:57:27）", src: `
NOTICE #buffermgrd: :- doSpeedUpdateTask: Not creating/updating PG profile for port Ethernet16. [[Cable length is set to 0m]]` });
  }

  // 18 HANDS-ON
  {
    const s = k.content("PART D  ·  02  ·  HANDS-ON", "动手：三层对照读一遍，再看恢复结果");
    k.strip(s, { x: 0.55, y: 4.3, w: 4.75, h: 0.75, size: 8.5, text: "spine2 的 APPL_DB 里查不到任何 *MAP* 键：QoS 映射只存在于 CONFIG_DB 和 ASIC_DB" });
    k.code(s, { x: 0.55, y: 1.45, w: 4.75, h: 2.72, size: 7, file: "读 QoS / Buffer 的三层", src: `
# CONFIG_DB：QoS 表 orchagent 直接读
redis-cli -n 4 hgetall 'DSCP_TO_TC_MAP|AZURE'
redis-cli -n 4 hgetall 'BUFFER_PG|Ethernet0|0'
# APPL_DB：只有 buffer 表，由 buffermgrd 复制
redis-cli -n 0 keys 'BUFFER_*'
redis-cli -n 0 hgetall 'BUFFER_PG_TABLE:Ethernet0:0'
# ASIC_DB：对象和端口属性
redis-cli -n 1 keys '*OBJECT_TYPE_QOS_MAP*'
redis-cli -n 1 keys '*OBJECT_TYPE_BUFFER_PROFILE*'
redis-cli -n 1 hgetall \\
  ASIC_STATE:SAI_OBJECT_TYPE_PORT:<port oid>
# 日志：谁在什么时候改了什么
grep QOS_MAP /var/log/swss/sairedis.rec
grep BUFFER_ /var/log/swss/swss.rec
# PFC watchdog
pfcwd show config ; pfcwd show stats` });
    k.code(s, { x: 5.5, y: 1.45, w: 3.95, h: 3.6, size: 7, file: "恢复后验证（04:54:06 / 04:57:42）", src: `
// DSCP map
CONFIG_DB DSCP_TO_TC_MAP|AZURE identical
ASIC map list identical to baseline: True
// PFC / buffer / PFCWD
CONFIG_DB key set identical (319 keys)
cable=0m    BUFFER_PG|Ethernet16|0
BUFFER_PROFILE 3   BUFFER_POOL 3
wd queues: 0
// 端口与 IPG 留下显式的默认值
SAI_PORT_ATTR_PRIORITY_FLOW_CONTROL   0
IPG …4df / …4e0  BUFFER_PROFILE=oid:0x0
$ vtysh -c 'show ip bgp summary'
10.0.2.1 … 01w1d01h  2
10.0.2.3 … 01w1d01h  2
10.0.2.5 … 01w1d01h  2
10.0.2.7 … 00:05:36  2
// .7 是 leaf4，其 bgpd 04:51:49 重启过
// 早于本实验；4 个邻居全部 Established` });
  }

  // 19 TAKEAWAYS
  k.takeaways([
    ["两条路径", "QoS 表由 QosOrch 直接读 CONFIG_DB；buffer 表先经 buffermgrd 复制到 APPL_DB。"],
    ["原地修改", "改一个 DSCP 条目，只会对已有 QOS_MAP 做一次 set，oid 不变。"],
    ["无损三要素", "pfc_enable、非 0m 的线缆长度、查得到的速率与长度组合，缺一个就没有无损 PG。"],
    ["看门狗分工", "盯哪些队列看 pfcwd_sw_enable；检测在 syncd 的 Lua 里，动作在 orchagent。"],
    ["vs 的边界", "对象和属性都能验证；缓存占用、PFC 帧和真实风暴都看不到。"],
  ]);

  // 20 Q&A
  k.qa("cover_qos.jpg", "下一讲", "14 VXLAN / EVPN", "二层怎样跨三层网络延伸？\nVNI、VTEP 与 EVPN 路由在 SONiC 里各由谁负责？");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
