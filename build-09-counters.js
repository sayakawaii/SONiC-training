const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "09-Counters-Monitoring-Training.pptx");
const k = createKit({ title: "计数器与监控 Training", foot: "计数器与监控  —  Training" });
const { pres } = k;

const RED = "DC2626";
const OK = (s) => ({ text: s, options: { bold: true, color: C.tealD } });
const BAD = (s) => ({ text: s, options: { bold: true, color: RED } });

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_counters.jpg", eyebrow: "SONiC TRAINING  ·  DEEP DIVE", title: "计数器与监控", sub: "从 SAI get_stats 到 show interfaces counters",
    quote: [t("计数器不是 orchagent 算出来的，而是 syncd 的"), t("轮询线程", { bold: true, color: C.tealL }), t("一轮一轮写进 COUNTERS_DB 的。")],
    tags: "COUNTERS_DB  ·  FlexCounterOrch  ·  syncd FlexCounter  ·  Lua plugins  ·  counterpoll  ·  CRM  ·  drop counters",
    note: "lab 实验均在 spine1 上执行（2026-12-08 04:40–04:42 UTC），结束后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "数据模型", "COUNTERS_DB 里的键\n名字到 OID 的映射", "P3 – P7", "LuDatabase"],
    ["B", "轮询引擎", "FlexCounterOrch\nsyncd 线程 · Lua 插件", "P8 – P13", "LuTimer"],
    ["C", "计数器与 CLI", "counterpoll · 队列 / 水位\nportstat 怎么算速率", "P14 – P18", "LuGauge"],
    ["D", "CRM 与丢包计数", "资源水位轮询\nDebugCounterOrch", "P19 – P22", "LuShieldAlert"],
    ["E", "实验 + 排障", "为什么全是 N/A\n典型问题与速查", "P23 – P28", "LuFlaskConical"],
  ], "上一讲的 syncd 主循环负责「写」；本讲看 syncd 里另一组线程负责的「读」。", 1);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  DATA MODEL", "COUNTERS_DB 数据模型", "谁写、谁读、键长什么样");

  // 4 BIG PICTURE
  {
    const s = k.content("PART A  ·  01  ·  BIG PICTURE", "全景：配置走一条路，数据走另一条路");
    const xs = [0.55, 2.88, 5.21, 7.54], w = 1.9;
    const row1 = [
      ["CONFIG_DB (4)", "FLEX_COUNTER_TABLE"],
      ["orchagent", "FlexCounterOrch + 各 Orch"],
      ["sairedis 通道", "FLEX_COUNTER(_GROUP)"],
      ["syncd", "FlexCounter 线程"],
    ];
    row1.forEach(([a, b], i) => {
      const hot = i === 3;
      k.box(s, { x: xs[i], y: 1.5, w, h: 0.75, fill: hot ? C.navy : C.white, line: hot ? null : C.line, text: [br(a, { bold: true, fontSize: 10.5, color: hot ? C.tealL : C.ink }), t(b, { fontSize: 8.5, fontFace: M, color: hot ? C.white : C.tealD })] });
      if (i < 3) k.arrow(s, xs[i] + w + 0.03, 1.875, xs[i + 1] - 0.03, 1.875, C.teal, 2);
    });
    s.addText("配置：开关、周期、要读哪些 stat", { x: 0.55, y: 1.22, w: 6, h: 0.24, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0 });
    // row 2
    k.box(s, { x: xs[3], y: 2.8, w, h: 0.7, fill: C.white, line: C.line, text: [br("厂商 SAI", { bold: true, fontSize: 10.5 }), t("get_stats / bulk", { fontSize: 8.5, fontFace: M, color: C.tealD })] });
    k.arrow(s, xs[3] + 0.95, 2.27, xs[3] + 0.95, 2.78, C.teal, 2);
    k.box(s, { x: xs[2], y: 2.8, w, h: 0.7, fill: C.teal, line: null, text: [br("COUNTERS_DB (2)", { bold: true, fontSize: 10.5, color: C.white }), t("COUNTERS:oid:*", { fontSize: 8.5, fontFace: M, color: C.white })] });
    k.arrow(s, xs[3] + 0.3, 2.27, xs[2] + w - 0.2, 2.78, C.navy, 1.5);
    s.addText("写入", { x: xs[3] - 0.35, y: 2.4, w: 0.5, h: 0.2, fontFace: B, fontSize: 8, bold: true, color: C.navy, margin: 0 });
    k.box(s, { x: xs[1], y: 2.8, w, h: 0.7, fill: C.white, line: C.line, text: [br("Lua 插件", { bold: true, fontSize: 10.5 }), t("RATES · 水位 · PFC WD", { fontSize: 8.5, color: C.tealD })] });
    k.arrow(s, xs[2] - 0.03, 3.05, xs[1] + w + 0.03, 3.05, C.teal, 1.5);
    k.arrow(s, xs[1] + w + 0.03, 3.28, xs[2] - 0.03, 3.28, C.teal, 1.5);
    s.addText("每轮轮询后\nEVALSHA", { x: 0.55, y: 2.8, w: 2.2, h: 0.7, fontFace: B, fontSize: 9, italic: true, color: C.muted, align: "right", valign: "middle", margin: 0 });
    // row 3 consumers
    k.rect(s, { x: 0.55, y: 4.0, w: 6.56, h: 0.6, sh: false });
    s.addText([t("读者   ", { bold: true, color: C.tealD, fontSize: 8.5 }), t("show interfaces counters / portstat · dropstat · crm show · snmp agent · gNMI telemetry", { fontSize: 9.5 })], { x: 0.7, y: 4.0, w: 6.3, h: 0.6, fontFace: B, color: C.ink, valign: "middle", margin: 0 });
    k.arrow(s, xs[2] + 0.95, 3.98, xs[2] + 0.95, 3.52, C.navy, 1.5);
    k.punch(s, { x: 7.54, y: 3.75, w: 1.9, h: 1.3, label: "关键", size: 10.5, text: "包计数不经过 orchagent，也不进 ASIC_DB。" });
  }

  // 5 KEY LAYOUT
  {
    const s = k.content("PART A  ·  02  ·  KEY LAYOUT", "COUNTERS_DB 的键：先查名字表，再查 OID");
    k.table(s, [
      ["键（COUNTERS_DB，分隔符 :）", "内容", "spine1 实测"],
      ["COUNTERS_PORT_NAME_MAP", "端口名 → 端口 OID", "32 项，Ethernet0 → oid:0x1000000000003"],
      ["COUNTERS:oid:<port>", "该端口所有 SAI_PORT_STAT_*", "开启轮询前 0 个键，开启后 32 个"],
      ["RATES:oid:<port>", "RX_BPS / TX_PPS … 及 *_last 快照", "由 port_rates.lua 写入"],
      ["RATES:oid:<port>:PORT", "INIT_DONE 状态", "DONE"],
      ["RATES:PORT", "PORT_SMOOTH_INTERVAL / PORT_ALPHA", "默认不存在 → 不算速率"],
      ["COUNTERS_QUEUE_NAME_MAP 等", "队列名 → OID，另有 PORT / INDEX / TYPE 映射", "QUEUE_NAME_MAP 32 项"],
      ["COUNTERS_DEBUG_NAME_PORT_STAT_MAP", "丢包计数器名 → stat 名", "建 DEBUG_0 后出现 1 项"],
      ["CRM:STATS · CRM:ACL_STATS:*", "CrmOrch 写入的资源用量", "ipv4_route_used 18"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [3.05, 3.1, 2.75], rowH: 0.385, fontSize: 8.5, monoCols: [0], firstColAccent: true });
  }

  // 6 ONE PORT
  {
    const s = k.content("PART A  ·  03  ·  ONE PORT", "一个端口的计数器长什么样（spine1 实测）");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "spine1  04:40:49（已开启 PORT 轮询）", src: `
$ redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0
[[oid:0x1000000000003]]
$ redis-cli -n 2 hlen COUNTERS:oid:0x1000000000003
41
$ redis-cli -n 2 hget COUNTERS:oid:0x1000000000003 <field>
SAI_PORT_STAT_IF_IN_OCTETS             [[99135400]]
SAI_PORT_STAT_IF_IN_UCAST_PKTS         1301939
SAI_PORT_STAT_IF_IN_NON_UCAST_PKTS     0
SAI_PORT_STAT_IF_OUT_OCTETS            97137422
SAI_PORT_STAT_IF_OUT_UCAST_PKTS        1271666
SAI_PORT_STAT_IF_IN_ERRORS             0
SAI_PORT_STAT_ETHER_IN_PKTS_64_OCTETS  // 空：不在 41 项里

$ cat /sys/class/net/Ethernet0/statistics/rx_bytes
[[99135485]]                              // 稍晚读取` });
    await k.card(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.75, ic: "LuCpu", title: "vs 的数据从哪来", titleSize: 12, bodySize: 9, body: [br("vslib 的 getPortStat() 读 tap 口的内核统计："), br("/sys/class/net/Ethernet0/statistics", { fontFace: M, fontSize: 7.5, color: C.tealD }), t("只映射 8 个 stat：收发的字节、包、错误、丢弃")] });
    await k.card(s, { x: 6.15, y: 3.35, w: 3.3, h: 1.7, ic: "LuLayers", title: "为什么只有 41 项", titleSize: 12, bodySize: 9, body: "orchagent 请求一长串 PORT_COUNTER_ID_LIST；syncd 先探测哪些 stat 被支持，只轮询支持的那部分" });
  }

  // 7 TWO PATHS
  {
    const s = k.content("PART A  ·  04  ·  CONFIG PATH", "配置怎么到 syncd：两种模式");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 2.55, size: 7.5, file: "orchagent/saihelper.cpp  setFlexCounterGroupParameter()", src: `
if ([[gTraditionalFlexCounter]])        // orchagent -c traditional
{
    operateFlexCounterGroupDatabase(group, poll_interval, ...);
    return;                           // 写 FLEX_COUNTER_DB
}
sai_attribute_t attr;
attr.id = [[SAI_REDIS_SWITCH_ATTR_FLEX_COUNTER_GROUP]];
attr.value.ptr = &flex_counter_group_param;
...
notifySyncdCounterOperation(is_gearbox, attr);
// → sai_switch_api->set_switch_attribute(gSwitchId, &attr)` });
    k.code(s, { x: 0.55, y: 4.1, w: 5.4, h: 0.95, size: 7.5, file: "spine1  ps", src: `
/usr/bin/orchagent -d /var/log/swss -b 8192 -s -m 72:98:...
// 没有 -c traditional → 默认走 sairedis 通道` });
    k.table(s, [
      ["", "默认模式", "traditional"],
      ["通道", "ASIC 通道（同 create/set）", "FLEX_COUNTER_DB 订阅"],
      ["队列", "与 SAI 调用同一队列", "单独的订阅通道"],
      ["db5 内容", "syncd 回写镜像", "orchagent 直接写"],
    ], { x: 6.15, y: 1.45, w: 3.3, colW: [0.95, 1.25, 1.1], rowH: 0.5, fontSize: 8, firstColAccent: true });
    k.strip(s, { x: 6.15, y: 3.65, w: 3.3, h: 1.4, size: 9, text: [br("怎么看到", { bold: true, color: C.tealD }), t("Syncd::processFlexCounterGroupEvent() 在 fromAsicChannel 时 set 到 FLEX_COUNTER_GROUP_TABLE；spine1 db5 有 24 个组")] });
  }

  // 8 DIVIDER B
  k.divider("div_loop.jpg", "PART B  ·  POLLING ENGINE", "轮询引擎", "FlexCounterOrch、syncd FlexCounter 线程与 Lua 插件");

  // 9 FLEXCOUNTERORCH
  {
    const s = k.content("PART B  ·  01  ·  FLEXCOUNTERORCH", "FlexCounterOrch：开关翻译成组操作");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "orchagent/flexcounterorch.cpp  doTask()（节选）", src: `
unordered_map<string, string> flexCounterGroupMap = {
    {"PORT", [[PORT_STAT_COUNTER_FLEX_COUNTER_GROUP]]},
    {"QUEUE", QUEUE_STAT_COUNTER_FLEX_COUNTER_GROUP},
    {"PFCWD", PFC_WD_FLEX_COUNTER_GROUP}, ...  };

if (field == POLL_INTERVAL_FIELD)
    setFlexCounterGroupPollInterval(flexCounterGroupMap[key], value);
else if (field == FLEX_COUNTER_STATUS_FIELD) {
    if (gPortsOrch && (value == "enable")) {
        if (key == PORT_KEY) {
            gPortsOrch->[[generatePortCounterMap]]();  // 首次才下发
            m_port_counter_enabled = true;
        } ...
    }
    setFlexCounterGroupOperation(flexCounterGroupMap[key], value);
}
// 只处理 SET_COMMAND，没有 DEL 分支` });
    k.rows(s, [
      ["延迟启用", "默认不轮询；开关打开时才下发每个对象的 stat 列表，加快启动"],
      ["warm start", "FLEX_COUNTER_DELAY_SEC = 60，计时器到点前 doTask 直接返回"],
      ["删键 ≠ 关闭", "删除 CONFIG_DB 键不会触发 disable，要先显式 disable"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 1.12, gap: 0.12, hot: [2], titleSize: 10.5, bodySize: 8.5 });
  }

  // 10 ORCH -> SYNCD
  {
    const s = k.content("PART B  ·  02  ·  ON THE WIRE", "下发了什么：sairedis.rec 里的 'p' 记录");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.3, size: 7.5, file: "spine1  /var/log/swss/sairedis.rec（启动时，11-30）", src: `
2026-11-30.03:32:38.016778|[[p]]|PORT_STAT_COUNTER|POLL_INTERVAL=1000|STATS_MODE=STATS_MODE_READ|FLEX_COUNTER_STATUS=disable
2026-11-30.03:32:38.034050|p|PORT_PHY_ATTR|POLL_INTERVAL=10000|STATS_MODE=STATS_MODE_READ|FLEX_COUNTER_STATUS=disable
2026-11-30.03:32:38.064562|p|PORT_BUFFER_DROP_STAT|POLL_INTERVAL=60000|STATS_MODE=STATS_MODE_READ|FLEX_COUNTER_STATUS=disable
// 每个 Orch 构造时先建组（带插件 SHA），状态是 disable` });
    k.code(s, { x: 0.55, y: 2.9, w: 8.9, h: 0.95, size: 7.5, file: "spine1  执行 counterpoll port enable 之后（12-08 04:40:46）", src: `
04:40:46.189519|p|[[PORT_STAT_COUNTER:oid:0x1000000000107,oid:0x1000000000105,...]]|PORT_COUNTER_ID_LIST=...   // 32 个端口一次批量
04:40:46.207191|p|PORT_STAT_COUNTER|[[FLEX_COUNTER_STATUS=enable]]` });
    k.strip(s, { x: 0.55, y: 4.0, w: 4.35, h: 1.05, size: 9.5, text: [br("Recorder::recordGenericCounterPolling()", { fontFace: M, fontSize: 8.5, color: C.tealD }), t("小写 p 代表 counter Polling，和 c / s / r 一样记在 sairedis.rec 里。")] });
    k.strip(s, { x: 5.1, y: 4.0, w: 4.35, h: 1.05, size: 9.5, text: [br("顺序", { bold: true, color: C.tealD }), t("先发 32 个端口的 stat 列表（一条批量记录），再把组状态设为 enable。")] });
  }

  // 11 SYNCD THREAD
  {
    const s = k.content("PART B  ·  03  ·  SYNCD THREAD", "syncd：每个组一个 FlexCounter 线程");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "sonic-sairedis/syncd/FlexCounter.cpp  flexCounterThreadRunFunction()", src: `
while (m_runFlexCounterThread) {
    ...
    MUTEX;
    if ([[m_enable && !allIdsEmpty() && (m_pollInterval > 0)]]) {
        auto start = std::chrono::steady_clock::now();
        try {
            [[collectCounters]](*countersTable);  // SAI get_stats → COUNTERS
            ...
            [[runPlugins]](*db, cycleStartUs, collectUs);  // Lua
        } catch (...) { pollFailed = true; }  // 不让轮询拖垮 syncd
        uint32_t delay = ...(finish - start);
        uint32_t correction = m_pollInterval - delay % m_pollInterval;
        MUTEX_UNLOCK;
        m_cvSleep.wait_for(lk, milliseconds(correction));
        continue;
    }
    MUTEX_UNLOCK;
    waitPoll();          // 没东西可读：睡到被唤醒
}` });
    k.table(s, [
      ["三个条件", "来源"],
      ["m_enable", "FLEX_COUNTER_STATUS"],
      ["!allIdsEmpty()", "对象的 stat 列表"],
      ["m_pollInterval > 0", "POLL_INTERVAL"],
    ], { x: 6.35, y: 1.45, w: 3.1, colW: [1.55, 1.55], rowH: 0.4, fontSize: 8.5, monoCols: [0] });
    k.punch(s, { x: 6.35, y: 3.25, w: 3.1, h: 1.8, label: "周期是对齐的", size: 10.5, text: "本轮耗时会从下一次睡眠中扣掉，所以采样间隔接近 POLL_INTERVAL，而不是「间隔 + 耗时」。" });
  }

  // 12 LUA RATES
  {
    const s = k.content("PART B  ·  04  ·  LUA PLUGIN", "速率不是 SAI 给的：port_rates.lua 现算");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "orchagent/port_rates.lua  compute_rate()（节选）", src: `
local alpha = redis.call('HGET', 'RATES:PORT', 'PORT_ALPHA')
local delta = tonumber(ARGV[3])       -- 轮询周期 ms
...
if not alpha then
    logit("[[Alpha is not defined]], skipping rate computation")
    return
end
local scale_factor = 1000 / delta
local rx_bps_new = (in_octets - in_octets_last) * scale_factor
if initialized == "DONE" then          -- 指数平滑
    redis.call('HSET', 'RATES:'..port, 'RX_BPS',
        [[alpha*rx_bps_new + one_minus_alpha*rx_bps_old]])
else                                   -- 第一次：直接写
    redis.call('HSET', 'RATES:'..port, 'RX_BPS', rx_bps_new)
    redis.call('HSET', state_table, 'INIT_DONE', 'DONE')
end
redis.call('HSET', 'RATES:'..port, 'SAI_PORT_STAT_IF_IN_OCTETS_last', in_octets)` });
    k.code(s, { x: 6.35, y: 1.45, w: 3.1, h: 1.85, size: 7.5, file: "config/main.py  smoothing_interval()", src: `
alpha = [[2.0/(interval + 1)]]
counters_db.set('COUNTERS_DB',
  'RATES:PORT',
  'PORT_ALPHA', alpha)` });
    k.strip(s, { x: 6.35, y: 3.45, w: 3.1, h: 1.6, size: 9, text: [br("ARGV 由 syncd 传入", { bold: true, color: C.tealD }), t("db 号、COUNTERS 表名、POLL_INTERVAL、二级因子、本轮开始时间、采集耗时（runPlugins）")] });
  }

  // 13 PLUGIN LIST
  {
    const s = k.content("PART B  ·  05  ·  PLUGINS", "插件一览：谁注册、跑在哪个组");
    k.table(s, [
      ["Lua 脚本", "注册者", "flex counter 组", "作用"],
      ["port_rates.lua · port_flr.lua", "PortsOrch", "PORT_STAT_COUNTER", "RX/TX BPS、PPS，FEC BER / FLR"],
      ["rif_rates.lua", "IntfsOrch", "RIF_STAT_COUNTER", "RIF 速率"],
      ["watermark_queue / pg / bufferpool.lua", "PortsOrch · BufferOrch", "*_WATERMARK_STAT_COUNTER", "把读数并入三张水位表"],
      ["pfc_detect_<平台>.lua · pfc_restore.lua", "PfcWdSwOrch", "PFC_WD（100 ms）", "判断 PFC storm 并 PUBLISH"],
      ["drop_monitor.lua", "DebugCounterOrch", "DEBUG_MONITOR_COUNTER", "持续丢包告警"],
      ["tunnel_rates.lua · trap_rates.lua", "VxlanTunnelOrch · CoppOrch", "TUNNEL / HOSTIF_TRAP", "隧道、trap 速率"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.85, 1.75, 2.25, 2.05], rowH: 0.36, fontSize: 8, monoCols: [0, 2], firstColAccent: true });
    k.code(s, { x: 0.55, y: 4.1, w: 5.4, h: 0.95, size: 7.5, file: "orchagent/pfc_detect_vs.lua", src: `
redis.call('[[PUBLISH]]', 'PFC_WD_ACTION', '["' .. KEYS[i] .. '","storm"]')
// orchagent 订阅这个频道，执行 drop / forward 动作` });
    k.strip(s, { x: 6.15, y: 4.1, w: 3.3, h: 0.95, size: 9, text: "插件以 SHA 形式挂在组上，如 PORT_PLUGIN_LIST、QUEUE_PLUGIN_LIST" });
  }

  // 14 DIVIDER C
  k.divider("div_pipe.jpg", "PART C  ·  COUNTERS & CLI", "各类计数器与 CLI", "counterpoll、队列 / 水位、portstat 的算法");

  // 15 COUNTERPOLL
  {
    const s = k.content("PART C  ·  01  ·  COUNTERPOLL", "counterpoll：只改 FLEX_COUNTER_TABLE");
    k.table(s, [
      ["counterpoll 子命令", "CONFIG_DB 键", "flex counter 组", "默认周期", "spine1 组状态"],
      ["port", "PORT", "PORT_STAT_COUNTER", "1 s", BAD("disable")],
      ["queue", "QUEUE", "QUEUE_STAT_COUNTER", "10 s", BAD("disable")],
      ["watermark", "QUEUE_ / PG_ / BUFFER_POOL_WATERMARK", "*_WATERMARK_STAT_COUNTER", "60 s", BAD("disable")],
      ["pg-drop", "PG_DROP", "PG_DROP_STAT_COUNTER", "10 s", BAD("disable")],
      ["rif", "RIF", "RIF_STAT_COUNTER", "1 s", "无状态字段"],
      ["（无，建组即开）", "—", "DEBUG_COUNTER", "1 s", OK("enable")],
      ["（无，建组即开）", "—", "PFC_WD", "100 ms", OK("enable")],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.5, 2.6, 2.3, 0.9, 1.6], rowH: 0.34, fontSize: 8, monoCols: [0, 1, 2] });
    k.code(s, { x: 0.55, y: 4.3, w: 5.4, h: 0.75, size: 7.5, file: "sonic-utilities/counterpoll/main.py  port_enable()", src: `
port_info['FLEX_COUNTER_STATUS'] = 'enable'
ctx.obj.mod_entry("FLEX_COUNTER_TABLE", "PORT", port_info)` });
    k.strip(s, { x: 6.15, y: 4.3, w: 3.3, h: 0.75, size: 9, text: "interval 范围：port、queue 为 100–30000 ms；watermark 为 1000–60000 ms" });
  }

  // 16 QUEUE / WATERMARK
  {
    const s = k.content("PART C  ·  02  ·  QUEUE · PG · WATERMARK", "队列、PG、缓冲池水位：三张表的含义");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 2.3, size: 7.5, file: "orchagent/watermark_queue.lua（节选）", src: `
local periodic_table_name   = "PERIODIC_WATERMARKS"
local persistent_table_name = "PERSISTENT_WATERMARKS"
local user_table_name       = "USER_WATERMARKS"
local queue_shared_wm = redis.call('HGET', 'COUNTERS:' .. KEYS[i],
    '[[SAI_QUEUE_STAT_SHARED_WATERMARK_BYTES]]')
// 三张表各自取 max(旧值, 新读数)` });
    k.table(s, [
      ["表", "谁清零"],
      ["USER_WATERMARKS", "sonic-clear queue watermark …"],
      ["PERSISTENT_WATERMARKS", "sonic-clear queue\npersistent-watermark …"],
      ["PERIODIC_WATERMARKS", "WatermarkOrch 定时器（默认 120 s）"],
    ], { x: 6.15, y: 1.45, w: 3.3, colW: [1.65, 1.65], rowH: 0.52, fontSize: 8, monoCols: [0] });
    k.rows(s, [
      ["STATS_MODE_READ_AND_CLEAR", "水位组用读后清零：每轮拿到的是「这一周期内」的峰值"],
      ["队列映射延迟生成", "QUEUE 开关打开时才 generateQueueMap()；spine1 的 QUEUE_NAME_MAP 有 32 项"],
    ], { x: 0.55, y: 3.9, w: 8.9, rowH: 0.52, gap: 0.1, titleSize: 10, bodySize: 9 });
  }

  // 17 PORTSTAT MATH
  {
    const s = k.content("PART C  ·  03  ·  PORTSTAT", "show interfaces counters 的每一列怎么来");
    k.table(s, [
      ["列", "来源"],
      ["RX_OK", "IF_IN_UCAST_PKTS + IF_IN_NON_UCAST_PKTS"],
      ["RX_ERR / RX_DRP", "IF_IN_ERRORS / IF_IN_DISCARDS"],
      ["RX_OVR", "ETHER_RX_OVERSIZE_PKTS"],
      ["RX_BPS / RX_PPS", "RATES:oid:<port> 的 RX_BPS / RX_PPS"],
      ["RX_UTIL", "RX_BPS ÷ (speed × 10⁶ ÷ 8) × 100%"],
      ["N/A", "字段不在 COUNTERS / RATES 里"],
    ], { x: 0.55, y: 1.45, w: 4.4, colW: [1.3, 3.1], rowH: 0.4, fontSize: 8.5, monoCols: [1], firstColAccent: true });
    k.code(s, { x: 5.15, y: 1.45, w: 4.3, h: 2.25, size: 7.5, file: "utilities_common/portstat.py  get_counters()", src: `
for pos, cntr_list in counter_bucket_dict.items():
    for counter_name in cntr_list:
        if counter_name not in fvs:
            fields[pos] = [[STATUS_NA]]
        elif fields[pos] != STATUS_NA:
            fields[pos] = str(int(fields[pos])
                + int(float(fvs[counter_name])))` });
    k.code(s, { x: 5.15, y: 3.85, w: 4.3, h: 1.2, size: 7.5, file: "utilities_common/netstat.py  format_util()", src: `
util = brate/(float(port_rate)*1000*1000/8.0)*100
// port_rate 取 STATE_DB 或 APPL_DB 的 speed` });
    s.addText("CLI 只读不算：包计数来自 COUNTERS，速率来自 RATES，利用率在 Python 里按速率和端口速度换算", { x: 0.55, y: 4.45, w: 4.4, h: 0.6, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 18 TELEMETRY / SNMP
  {
    const s = k.content("PART C  ·  04  ·  CONSUMERS", "其他读者：gNMI telemetry 与 SNMP");
    k.code(s, { x: 0.55, y: 1.45, w: 4.35, h: 2.2, size: 7.5, file: "sonic-gnmi/sonic_data_client/virtual_db.go", src: `
{ // stats for one or all Ethernet ports
  path: []string{"COUNTERS_DB",
         "COUNTERS", "[[Ethernet*]]"},
  transFunc: v2rTranslate(v2rEthPortStats),
},
countersPortNameMap, err =
  getCountersMapFn("COUNTERS_PORT_NAME_MAP")` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.2, size: 7.5, file: "sonic-snmpagent/src/sonic_ax_impl/mibs/__init__.py", src: `
COUNTERS_PORT_NAME_MAP = 'COUNTERS_PORT_NAME_MAP'

def counter_table(sai_id):
    return '[[COUNTERS:oid:0x]]' + sai_id
// ifTable / ifXTable 的计数从这里读` });
    k.rows(s, [
      ["虚拟路径", "gNMI 把 COUNTERS/Ethernet0 翻译成 COUNTERS:oid:…，也是先查名字表"],
      ["轮询关了，全都看不到", "SNMP、telemetry、CLI 读的是同一份 COUNTERS_DB"],
    ], { x: 0.55, y: 3.8, w: 8.9, rowH: 0.5, gap: 0.08, titleSize: 10, bodySize: 9 });
    s.addText("lab 是单容器 docker-sonic-vs，没有 snmp / telemetry 进程；本页取自上游源码（master）", { x: 0.55, y: 4.95, w: 8.9, h: 0.2, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
  }

  // 19 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  CRM & DROP COUNTERS", "CRM 与丢包计数器", "不走 FlexCounter 的资源监控，和走 FlexCounter 的丢包原因");

  // 20 CRM
  {
    const s = k.content("PART D  ·  01  ·  CRMORCH", "CrmOrch：orchagent 自己的定时器");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 1.45, size: 7.5, file: "orchagent/crmorch.cpp  doTask(SelectableTimer&)", src: `
void CrmOrch::doTask(SelectableTimer &timer) {
    getResAvailableCounters();   // 问 SAI：还剩多少
    updateCrmCountersTable();    // 写 COUNTERS_DB CRM:*
    checkCrmThresholds();        // 超阈值 → WARN
}` });
    k.table(s, [
      ["crmorch.cpp 中的默认值", "值"],
      ["CRM_POLLING_INTERVAL_DEFAULT", "5 * 60 秒"],
      ["CRM_THRESHOLD_LOW / HIGH_DEFAULT", "70 / 85（%）"],
    ], { x: 0.55, y: 3.0, w: 5.4, colW: [3.4, 2.0], rowH: 0.3, fontSize: 8, monoCols: [0] });
    k.code(s, { x: 0.55, y: 4.0, w: 5.4, h: 1.05, size: 7.5, file: "getResAvailability()", src: `
status = [[sai_object_type_get_availability]](gSwitchId,
             objType, attrCount, &attr, &availCount);
// 不支持时退回读 SAI_SWITCH_ATTR_AVAILABLE_* 属性` });
    k.code(s, { x: 6.15, y: 1.45, w: 3.3, h: 2.15, size: 7.5, file: "spine1  COUNTERS_DB CRM:STATS", src: `
crm_stats_ipv4_route_used      18
crm_stats_ipv4_route_available 100000
crm_stats_ipv4_nexthop_used    4
crm_stats_nexthop_group_used   0
$ crm show summary
[[Error! Could not get CRM]]
[[configuration.]]` });
    k.strip(s, { x: 6.15, y: 3.75, w: 3.3, h: 1.3, size: 8.5, text: [br("为什么报错", { bold: true, color: C.tealD }), t("CRM|Config 在 lab 中为空，CLI 读不到配置；但 CrmOrch 仍按默认 300 s 轮询。阈值告警案例见第 04 讲。")] });
  }

  // 21 DEBUG COUNTER ORCH
  {
    const s = k.content("PART D  ·  02  ·  DEBUGCOUNTERORCH", "DebugCounterOrch：按丢包原因计数");
    const steps = [
      ["STATE_DB", "DEBUG_COUNTER_CAPABILITIES", "启动时发布平台支持的类型和原因"],
      ["CONFIG_DB", "DEBUG_COUNTER + _DROP_REASON", "dropconfig / config dropcounters 写入"],
      ["DebugCounterOrch", "create SAI_OBJECT_TYPE_DEBUG_COUNTER", "拿到 INDEX，换算成端口 stat 名"],
      ["FlexCounter", "DEBUG_COUNTER 组（1 s，默认开）", "把这个 stat 加到每个 PHY 端口"],
      ["COUNTERS_DB", "COUNTERS_DEBUG_NAME_PORT_STAT_MAP", "dropstat 用名字找到列"],
    ];
    steps.forEach(([a, b, c], i) => {
      const y = 1.45 + i * 0.66;
      k.box(s, { x: 0.55, y, w: 1.55, h: 0.54, text: a, font: M, size: 8.5, bold: true, fill: i === 2 ? C.teal : C.navy, color: C.white, line: null });
      k.rect(s, { x: 2.15, y, w: 3.85, h: 0.54, sh: false });
      s.addText([br(b, { fontFace: M, fontSize: 8, color: C.tealD }), t(c, { fontSize: 8.5, color: C.body })], { x: 2.25, y, w: 3.7, h: 0.54, fontFace: B, valign: "middle", margin: 0 });
      if (i < 4) k.arrow(s, 1.325, y + 0.55, 1.325, y + 0.65, C.teal, 1.5);
    });
    k.code(s, { x: 6.2, y: 1.45, w: 3.25, h: 2.0, size: 7.5, file: "spine1  STATE_DB", src: `
DEBUG_COUNTER_CAPABILITIES|
  PORT_INGRESS_DROPS
count    3
reasons  [ACL_ANY,L3_ANY,
          L2_ANY]
// vs 只支持 3 个粗粒度原因` });
    k.strip(s, { x: 6.2, y: 3.6, w: 3.25, h: 1.45, size: 9, text: [br("硬件差异大", { bold: true, color: C.tealD }), t("真实 ASIC 支持的原因（如 EXCEEDS_L3_MTU、TTL）和计数器个数都不同，先看 capabilities 再配置")] });
  }

  // 22 DEBUG COUNTER LAB
  {
    const s = k.content("PART D  ·  03  ·  LAB", "实验：建一个 L3_ANY 丢包计数器再删掉");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.75, size: 7.5, file: "spine1  04:41:08（04:41:12 已删除）", src: `
$ dropconfig -c install -n [[DEBUG_0]] -t PORT_INGRESS_DROPS -r '[L3_ANY]' -d 'training test'
04:41:08.406305|[[c]]|SAI_OBJECT_TYPE_DEBUG_COUNTER:oid:0x550000000005ed|..._TYPE=SAI_DEBUG_COUNTER_TYPE_PORT_IN_DROP_REASONS|...L3_ANY
04:41:08.409209|G|SAI_STATUS_SUCCESS|SAI_DEBUG_COUNTER_ATTR_INDEX=[[0]]
04:41:08.410289|p|DEBUG_COUNTER:oid:0x1000000000003|PORT_DEBUG_COUNTER_ID_LIST=SAI_PORT_STAT_IN_CONFIGURED_DROP_REASONS_0_DROPPED_PKTS
$ redis-cli -n 2 hgetall COUNTERS_DEBUG_NAME_PORT_STAT_MAP
DEBUG_0   SAI_PORT_STAT_IN_CONFIGURED_DROP_REASONS_[[0]]_DROPPED_PKTS
NOTICE #orchagent: installDebugCounter: Successfully created drop counter DEBUG_0` });
    k.code(s, { x: 0.55, y: 3.35, w: 5.4, h: 1.7, size: 7.5, file: "dropstat -c show", src: `
      IFACE  STATE  RX_ERR  RX_DROPS  TX_ERR  TX_DROPS  DEBUG_0
  Ethernet0      U       0         0       0         0        0
  Ethernet4      U       0        28       0         0        0
// RX_DROPS 28 来自内核 rx_dropped；DEBUG_0 为 0` });
    k.strip(s, { x: 6.15, y: 3.35, w: 3.3, h: 1.7, size: 9, text: [br("对照", { bold: true, color: C.tealD }), t("INDEX=0 对应 stat 名里的 _0_。每个端口一条 stat 列表加一条组参数，sairedis.rec 共 64 条 p 记录。")] });
  }

  // 23 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  LAB & PLAYBOOK", "实验：为什么全是 N/A", "从开关、周期到「停更」的数值");

  // 24 SYMPTOM
  {
    const s = k.content("CASE  ·  SYMPTOM", "现象：每个口、每一列都是 N/A");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 1.4, size: 7.5, file: "spine1$ show interfaces counters（04:35）", src: `
    IFACE  STATE  RX_OK  RX_BPS  RX_UTIL  RX_ERR ...  TX_OK
Ethernet0      U    N/A     N/A      N/A     N/A ...    N/A
Ethernet4      U    N/A     N/A      N/A     N/A ...    N/A` });
    k.table(s, [
      ["检查", "spine1 结果"],
      ["CONFIG_DB FLEX_COUNTER_TABLE|*", BAD("（空）")],
      ["counterpoll show", BAD("只有表头")],
      ["db5 PORT_STAT_COUNTER 状态", BAD("disable")],
      ["COUNTERS:oid:* 键数", BAD("0")],
      ["COUNTERS_PORT_NAME_MAP", OK("32 项，正常")],
    ], { x: 0.55, y: 3.0, w: 5.4, colW: [3.0, 2.4], rowH: 0.34, fontSize: 8.5, monoCols: [0] });
    k.punch(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.95, label: "根因", size: 11, text: "不是 vs 不能计数，而是轮询没开：CONFIG_DB 里缺少 FLEX_COUNTER_TABLE，PORT 组一直是 disable。" });
    k.strip(s, { x: 6.15, y: 3.55, w: 3.3, h: 1.5, size: 9, text: [br("其他节点", { bold: true, color: C.tealD }), t("leaf1、leaf2、spine2 只读检查结果相同。第 04 讲里「vs 计数器全是 N/A」的原因就在这里。")] });
  }

  // 25 ENABLE
  {
    const s = k.content("CASE  ·  STEP 1–2", "打开轮询：包数有了，速率还要再开一个开关");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.2, size: 7.5, file: "spine1  04:40:45  counterpoll port enable", src: `
PORT_STAT  default (1000)  [[enable]]          // FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:* 32 个，COUNTERS:oid:* 32 个
    IFACE  STATE      RX_OK  RX_BPS  RX_UTIL  RX_ERR  RX_DRP  RX_OVR      TX_OK  TX_BPS
Ethernet0      U  1,301,939     [[N/A]]      N/A       0       0       0  1,271,666     N/A
// RATES:oid:0x1000000000003 为空：RATES:PORT 不存在 → port_rates.lua 跳过速率计算` });
    k.code(s, { x: 0.55, y: 2.8, w: 8.9, h: 1.5, size: 7.5, file: "spine1  04:40:50  config rate smoothing-interval 5 port", src: `
RATES:PORT  PORT_SMOOTH_INTERVAL 5  PORT_ALPHA [[0.3333333333333333]]      // = 2 / (5 + 1)
RATES:oid:0x1000000000003  RX_BPS 151  RX_PPS 2  TX_BPS 151  TX_PPS 2  SAI_PORT_STAT_IF_IN_OCTETS_last 99136089 ...
RATES:oid:0x1000000000003:PORT  INIT_DONE [[DONE]]
$ portstat -R
    IFACE  STATE      RX_OK      RX_BPS  RX_PPS  RX_UTIL      TX_OK      TX_BPS  TX_PPS  TX_UTIL
Ethernet0      U  1,301,953  [[165.67 B/s]]  2.22/s    0.00%  1,271,681  172.78 B/s  2.22/s    0.00%` });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9.5, text: "lab 中 RATES:PORT 默认不存在，所以要手动设 smoothing-interval；之后 port_rates.lua 下一轮就写出 RX_BPS / TX_BPS" });
  }

  // 26 INTERVAL + STALE
  {
    const s = k.content("CASE  ·  STEP 3–4", "改周期、关轮询：数值停更，但 CLI 不会提醒你");
    k.code(s, { x: 0.55, y: 1.45, w: 4.35, h: 2.2, size: 7.5, file: "interval 5000：COUNTERS 对比内核", src: `
time          IN_UCAST   kernel rx
04:41:00.727  [[1301958]]    1301964
04:41:02.762  [[1301958]]    1301968
04:41:04.797  [[1301958]]    1301972
04:41:06.831  [[1301958]]    1301976
// 5 秒内 COUNTERS 不动，内核在涨
// 随后改回 1000，记录 p|POLL_INTERVAL=1000` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.2, size: 7.5, file: "disable 之后：值永远停在这里", src: `
time          IN_UCAST   kernel rx
04:41:17.910  [[1301992]]    1302000
04:41:19.929  [[1301992]]    1302002
04:41:21.946  [[1301992]]    1302004
$ portstat
Ethernet0  U  1,301,992  [[168.82 B/s]] ...
// 速率也是最后一次的旧值` });
    k.punch(s, { x: 0.55, y: 3.85, w: 8.9, h: 1.2, label: "教训", size: 12.5, text: "disable 不会删除 COUNTERS / RATES，CLI 照常显示旧值。\n判断新旧要连读两次，再对比内核或对端。" });
  }

  // 27 TYPICAL ISSUES
  {
    const s = k.content("PLAYBOOK  ·  01  ·  TYPICAL ISSUES", "典型问题：现象 → 先查哪里");
    k.table(s, [
      ["现象", "先查", "说明"],
      ["全部 N/A", "counterpoll show · FLEX_COUNTER_TABLE", "本讲实验：轮询没开"],
      ["包数有，BPS 为 N/A", "RATES:PORT 的 PORT_ALPHA", "没 alpha 就不算速率"],
      ["数值不变", "连读两次 + 组 FLEX_COUNTER_STATUS", "disable 后旧值残留"],
      ["数值跳得慢", "POLL_INTERVAL", "周期越长越粗"],
      ["个别列 N/A", "该 stat 是否在 COUNTERS 里", "SAI 不支持就不轮询"],
      ["queue / PG 无数据", "QUEUE / PG 开关、*_NAME_MAP", "映射在开关打开时才生成"],
      ["CRM 数字滞后", "CRM|Config polling_interval", "默认 300 s"],
      ["dropconfig 报不支持", "DEBUG_COUNTER_CAPABILITIES", "平台能力决定"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.1, 3.6, 3.2], rowH: 0.36, fontSize: 8.5, monoCols: [1], firstColAccent: true });
  }

  // 28 CHEAT SHEET
  {
    const s = k.content("PLAYBOOK  ·  02  ·  CHEAT SHEET", "速查与 lab 声明");
    k.table(s, [
      ["想知道", "命令"],
      ["哪些组开着", "counterpoll show · redis-cli -n 5 hgetall FLEX_COUNTER_GROUP_TABLE:<组>"],
      ["端口 OID", "redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0"],
      ["原始计数", "redis-cli -n 2 hgetall COUNTERS:<oid>"],
      ["速率 / 平滑参数", "hgetall RATES:<oid> · hgetall RATES:PORT"],
      ["下发记录", "grep '|p|' /var/log/swss/sairedis.rec"],
      ["丢包原因", "show dropcounters capabilities · dropstat -c show"],
    ], { x: 0.55, y: 1.45, w: 5.9, colW: [1.35, 4.55], rowH: 0.42, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    k.punch(s, { x: 6.65, y: 1.45, w: 2.8, h: 3.6, label: "LAB 恢复", size: 10, italic: false, text: [br("spine1 上已执行："), br("counterpoll port disable", { fontFace: M, fontSize: 8.5 }), br("删除 FLEX_COUNTER_TABLE|PORT"), br("删除 RATES:PORT、RATES:*"), br("删除 COUNTERS:oid:*"), br("DEBUG_0 已删除"), br(" ", { fontSize: 5 }), br("复查：CONFIG_DB 无新增键；"), br("PORT 组 disable / 1000；"), t("BGP 4 个邻居都是 Established。")] });
    s.addText("残留：db5 中 syncd 镜像的 32 条 FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:*（组已关闭，不轮询）。它反映 syncd 内存状态，按要求未重启服务、未手工删除", { x: 0.55, y: 4.5, w: 5.9, h: 0.55, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["两条路", "配置从 CONFIG_DB 经 orchagent、sairedis 到 syncd；数据由 syncd 线程直接写 COUNTERS_DB。"],
    ["先查名字表", "COUNTERS_PORT_NAME_MAP 把端口名翻译成 OID，所有读者都这样做。"],
    ["三个条件", "组 enable、对象有 stat 列表、周期 > 0，缺一个 syncd 就不读。"],
    ["速率靠 Lua", "port_rates.lua 用前后两次差值和 alpha 平滑，RATES:PORT 缺失就没有 BPS。"],
    ["警惕旧值", "关闭轮询不会清数据；N/A 和「不动的数」是两类不同问题。"],
  ]);

  // 30 Q&A
  k.qa("cover_counters.jpg", "下一讲", "10 开发与测试", "代码仓库地图、编译 sonic-swss、mock test 与 DVS test，以及一个 PR 从代码到测试的完整样子。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
