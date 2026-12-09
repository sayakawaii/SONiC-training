const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "08-Syncd-Deep-Dive-Training.pptx");
const k = createKit({ title: "syncd / sairedis 深入 Training", foot: "syncd / sairedis 深入  —  Training" });
const { pres } = k;

function stack(s, x, y, w, h, gap, items) {
  items.forEach(([text, kind], i) => {
    const yy = y + i * (h + gap);
    const fill = kind === "head" ? C.teal : kind === "hot" ? C.navy : C.white;
    const color = kind === "head" || kind === "hot" ? C.white : C.ink;
    k.box(s, { x, y: yy, w, h, text, font: kind === "head" ? B : M, size: 8.5, bold: kind !== "plain", fill, color, line: kind === "plain" ? C.line : null });
    if (i < items.length - 1 && kind !== "head") k.arrow(s, x + w / 2, yy + h + 0.005, x + w / 2, yy + h + gap - 0.005, C.muted, 1);
  });
}

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_syncd.jpg", eyebrow: "SONiC TRAINING  ·  DEEP DIVE", title: "syncd / sairedis 深入", sub: "一次 SAI 调用，如何跨进程落到芯片",
    quote: [br("orchagent 手里的 OID 全是"), t("虚拟的", { bold: true, color: C.tealL }), t("，真正的 RID 只有 syncd 知道。")],
    tags: "libsairedis  ·  Meta  ·  RedisChannel  ·  VID / RID  ·  NotificationQueue  ·  APPLY_VIEW  ·  libsaivs",
    note: "源码：sonic-sairedis（44c165d）；实验：SONiC Lab leaf3（2026-12-08，已恢复原状）",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "全景", "两个进程一条通道、启动参数、ASIC_DB 布局", "P4 – P6", "LuMap"],
    ["B", "libsairedis", "调用栈、ServerSai、同步模式、Meta", "P8 – P11", "LuSend"],
    ["C", "syncd 主循环", "事件分发、VID 翻译、bulk、失败处理", "P13 – P18", "LuCpu"],
    ["D", "通知、视图与 vs", "通知线程、冷启动、discovery、temp view", "P20 – P24", "LuBell"],
    ["E", "排障", "读 sairedis.rec、动手、典型故障", "P26 – P28", "LuWrench"],
  ], "《SAI 入门》讲了对象模型；本讲打开 libsairedis 和 syncd 两个黑盒。", 2);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  OVERVIEW", "全景", "两个进程，一条通道");

  // 4 BIG PICTURE
  {
    const s = k.content("PART A  ·  01  ·  BIG PICTURE", "一次 SAI 调用经过的组件");
    stack(s, 0.55, 1.45, 3.2, 0.36, 0.08, [
      ["orchagent 进程（libsairedis）", "head"],
      ["sai_route_api->create_route_entry", "plain"],
      ["ClientServerSai → ServerSai → Sai", "plain"],
      ["saimeta::Meta  校验 + 引用计数", "plain"],
      ["RedisRemoteSaiInterface  分配 VID", "hot"],
      ["Recorder  →  sairedis.rec", "plain"],
      ["RedisChannel", "hot"],
    ]);
    stack(s, 6.25, 1.45, 3.2, 0.36, 0.08, [
      ["syncd 进程", "head"],
      ["RedisSelectableChannel", "hot"],
      ["Syncd::processEvent", "plain"],
      ["VirtualOidTranslator  VID → RID", "hot"],
      ["VendorSai", "plain"],
      ["libsai（lab：libsaivs）", "plain"],
      ["NotificationProcessor 线程", "plain"],
    ]);
    const ch = [["ASIC_STATE_CHANNEL", "请求", 1], ["GETRESPONSE_CHANNEL", "响应", -1], ["NOTIFICATIONS", "通知", -1]];
    ch.forEach(([n, d, dir], i) => {
      const y = 2.35 + i * 0.75;
      k.box(s, { x: 4.05, y, w: 1.9, h: 0.5, text: [br(n, { fontFace: M, fontSize: 7.5, bold: true, color: C.tealD }), t(d, { fontSize: 8, color: C.muted })], fill: C.tealBg, line: null });
      if (dir > 0) k.arrow(s, 3.77, y + 0.25, 4.03, y + 0.25, C.teal, 1.5); else k.arrow(s, 4.03, y + 0.25, 3.77, y + 0.25, C.teal, 1.5);
      if (dir > 0) k.arrow(s, 5.97, y + 0.25, 6.23, y + 0.25, C.teal, 1.5); else k.arrow(s, 6.23, y + 0.25, 5.97, y + 0.25, C.teal, 1.5);
    });
    s.addText("Redis ASIC_DB（db 1）", { x: 4.05, y: 1.95, w: 1.9, h: 0.3, fontFace: B, fontSize: 9, bold: true, color: C.ink, align: "center", margin: 0 });
    k.strip(s, { x: 0.55, y: 4.55, w: 8.9, h: 0.5, size: 9.5, text: "两个进程只通过 Redis（或 ZMQ）交谈。VID 在 orchagent 一侧生成，RID 只存在于 syncd 一侧。" });
  }

  // 5 ARGS
  {
    const s = k.content("PART A  ·  02  ·  ARGS", "lab 中 syncd 的启动参数");
    k.table(s, [
      ["参数", "启动日志中的含义", "说明"],
      ["-u", "EnableTempView=YES", "启用 temp view，INIT_VIEW / APPLY_VIEW 才生效"],
      ["-s", "EnableSyncMode=YES", "已废弃，被强制换成 redis sync 模式"],
      ["-B null", "SupportingBulkCounters=null", "不启用批量计数器"],
      ["-l", "EnableSaiBulkSuport=YES", "bulk 请求交给厂商 bulk API"],
      ["-p …/sai.profile", "ProfileMapFile=…", "SAI_VS_SWITCH_TYPE=SAI_VS_SWITCH_TYPE_BCM56850"],
      ["（未指定）", "StartType=cold · ContextConfig=", "冷启动；默认 context，zmq_enable=false"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.5, 3.0, 4.4], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [0, 1] });
    k.code(s, { x: 0.55, y: 3.65, w: 8.9, h: 1.4, size: 7.5, file: "leaf3$ ps -eo args | grep -E 'syncd|orchagent' ; grep -E '#(syncd|orchagent)' /var/log/syslog", src: `
/usr/bin/syncd [[-u -s -B null -l]] -p /usr/share/sonic/hwsku/sai.profile
/usr/bin/orchagent -d /var/log/swss -b 8192 [[-s]] -m fe:80:0a:27:02:c9
WARNING #syncd: Syncd: enable sync mode is deprecated, please use communication mode, [[FORCING redis sync mode]]
NOTICE #orchagent: initSaiRedis: sync mode is depreacated, use -z param
NOTICE #orchagent: setRedisExtensionAttribute: [[enabling redis sync mode]]` });
  }

  // 6 ASIC_DB LAYOUT
  {
    const s = k.content("PART A  ·  03  ·  ASIC_DB", "ASIC_DB 里不只有 ASIC_STATE");
    k.table(s, [
      ["key", "leaf3", "作用"],
      ["ASIC_STATE:<类型>:<VID>", "1530", "对象当前属性；key 和属性里都是 VID"],
      ["VIDTORID / RIDTOVID", "各 1496 项", "双向映射；route、neighbor 这类 entry 没有"],
      ["VIDCOUNTER", "1541", "分配 VID 用的计数器（INCR）"],
      ["HIDDEN", "8 项", "交换机内建对象：CPU port、默认 VR …"],
      ["COLDVIDS", "311 项", "冷启动 discovery 发现的默认对象"],
      ["LANES", "128 项", "lane 与 port RID 的对应"],
      ["TEMP_ASIC_STATE:*", "0", "只在 INIT_VIEW 模式下出现"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [2.1, 1.0, 2.5], rowH: 0.36, fontSize: 8, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 6.35, y: 1.45, w: 3.1, h: 3.6, size: 7.5, file: "ASIC_STATE 按类型计数", src: `
QUEUE                   [[672]]
SCHEDULER_GROUP         416
INGRESS_PRIORITY_GROUP  256
PORT                     33
PORT_SERDES              32
ROUTE_ENTRY              25
HOSTIF_TRAP              16
NEIGHBOR_ENTRY            7
HOSTIF                    7
ROUTER_INTERFACE          6
NEXT_HOP                  6
NEXT_HOP_GROUP_MEMBER     4
NEXT_HOP_GROUP            1
SWITCH                    1
// dbsize 1536，减 6 个管理 key` });
  }

  // 7 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  LIBSAIREDIS", "libsairedis", "orchagent 进程里的那一半");

  // 8 CALL STACK
  {
    const s = k.content("PART B  ·  01  ·  CALL STACK", "一次 create 在 orchagent 进程里走了 6 层");
    const st = [
      ["sai_*_api->create_*()", "Orch 调用的 SAI 函数表"],
      ["ClientServerSai::create", "转给 ServerSai 或 ClientSai"],
      ["Sai::create", "按 switch 找到 Context"],
      ["Meta::create", "参数、对象存在性、引用计数"],
      ["RedisRemoteSaiInterface::create", "分配 VID、录制、发送"],
      ["RedisChannel::set", "写进 ASIC_STATE 队列并发布"],
    ];
    st.forEach(([f, d], i) => {
      const y = 1.45 + i * 0.6;
      k.num(s, 0.55, y + 0.07, i + 1, 0.36, i === 4 ? C.navy : C.teal);
      k.box(s, { x: 1.0, y, w: 2.75, h: 0.5, text: f, font: M, size: 8, bold: true, fill: i === 4 ? C.navy : C.white, color: i === 4 ? C.white : C.ink, line: i === 4 ? null : C.line });
      s.addText(d, { x: 3.85, y, w: 1.75, h: 0.5, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
    });
    k.code(s, { x: 5.75, y: 1.45, w: 3.7, h: 3.6, size: 7.5, file: "lib/RedisRemoteSaiInterface.cpp", src: `
// create(objectType, *objectId, ...)
*objectId = m_virtualObjectIdManager->
    [[allocateNewObjectId]](objectType,
                        switchId);
// VID 来自 VIDCOUNTER 自增

// create(objectType, serializedId, ...)
m_recorder->[[recordGenericCreate]](
    key, entry);      // 录制 'c'
m_communicationChannel->set(key,
    entry,
    REDIS_ASIC_STATE_COMMAND_CREATE);
auto status = [[waitForResponse]](
    SAI_COMMON_API_CREATE);` });
  }

  // 9 CLIENT / SERVER
  {
    const s = k.content("PART B  ·  02  ·  CLIENT / SERVER", "ClientSai 与 ServerSai：谁真正连 syncd");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 2.6, size: 7.5, file: "lib/ClientServerSai.cpp  apiInitialize()", src: `
const char* enableClient = service_method_table->
    profile_get_value(0, SAI_REDIS_KEY_ENABLE_CLIENT);

if (enableClient && strcmp(enableClient, "true") == 0)
{
    SWSS_LOG_NOTICE("acting as a sairedis CLIENT");
    m_sai = std::make_shared<[[ClientSai]]>();
}
else
{
    SWSS_LOG_NOTICE("acting as a sairedis SERVER");
    m_sai = std::make_shared<[[ServerSai]]>();
}` });
    k.code(s, { x: 0.55, y: 4.15, w: 5.0, h: 0.9, size: 7.5, file: "lib/ServerSai.cpp", src: `
m_sai = std::make_shared<Sai>(); // actual SAI to talk to syncd
m_serverThread = ...(&ServerSai::serverThreadFunction, this);` });
    await k.card(s, { x: 5.75, y: 1.45, w: 3.7, h: 1.75, ic: "LuServer", title: "ServerSai（orchagent）", titleSize: 12, bodySize: 9, body: "内含真正的 Sai，直连 syncd；另起一个 ZMQ 服务线程，替其他进程转发 SAI 调用。" });
    await k.card(s, { x: 5.75, y: 3.3, w: 3.7, h: 1.75, ic: "LuPlug", title: "ClientSai（其他进程）", titleSize: 12, bodySize: 9, body: [br("profile 设 SAI_REDIS_KEY_ENABLE_CLIENT=true，"), br("经 ZMQ 把调用交给 ServerSai。"), t("lab：binding on ipc:///tmp/saiServer", { fontFace: M, fontSize: 8, color: C.tealD })] });
  }

  // 10 CHANNEL & SYNC
  {
    const s = k.content("PART B  ·  03  ·  CHANNEL", "通道与同步模式：写操作要不要等结果");
    k.table(s, [
      ["-z 模式", "通道", "create / set / remove", "备注"],
      ["redis_async", "RedisChannel", "不等，一律当成功", "syncd 失败会直接抛异常"],
      ["redis_sync", "RedisChannel + GETRESPONSE", "等响应，默认超时 60 秒", "lab（-s 被换成它）"],
      ["zmq_sync", "ZeroMQChannel（REQ / PULL）", "等响应", "默认 127.0.0.1:5555 / 5556"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.4, 2.6, 2.4, 2.5], rowH: 0.34, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 0.55, y: 2.95, w: 5.4, h: 2.1, size: 7.5, file: "lib/RedisRemoteSaiInterface.cpp  waitForResponse()", src: `
if ([[m_syncMode]])
{
    swss::KeyOpFieldsValuesTuple kco;
    auto status = m_communicationChannel->wait(
        REDIS_ASIC_STATE_COMMAND_GETRESPONSE, kco);
    m_recorder->recordGenericResponse(status);  // 'E' 仅失败时
    return status;
}
// By default sync mode is disabled and all create/set/remove
// are considered success operations.
return SAI_STATUS_SUCCESS;` });
    k.rows(s, [
      ["同步的好处", "失败码能回到 orchagent，由它决定怎么办"],
      ["同步的代价", "每次写都要往返一次 Redis"],
      ["超时", "failed to get response for …，晚到的响应会被计数丢弃"],
    ], { x: 6.15, y: 2.95, w: 3.3, rowH: 0.63, gap: 0.1, hot: [0], titleSize: 10, bodySize: 8.5 });
  }

  // 11 META
  {
    const s = k.content("PART B  ·  04  ·  META", "Meta：在 orchagent 进程里先挡一道");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 2.45, size: 7.5, file: "meta/Meta.cpp  meta_generic_validation_remove()", src: `
int count = m_oids.[[getObjectReferenceCount]](oid);
if (count != 0)
{
    if (object_type == SAI_OBJECT_TYPE_SWITCH)
    {   // 允许删除 switch（warm boot 场景）
        ...
    }
    SWSS_LOG_ERROR("object 0x%" PRIx64
        " reference count is %d, can't remove", ...);
    return [[SAI_STATUS_OBJECT_IN_USE]];
}` });
    k.table(s, [
      ["返回码", "什么时候"],
      ["OBJECT_IN_USE", "还被别的对象引用就删除"],
      ["ITEM_ALREADY_EXISTS", "同一个 route / neighbor key 再建一次"],
      ["ITEM_NOT_FOUND", "删除或设置不存在的对象"],
      ["INVALID_PARAMETER", "属性缺失、类型不对、OID 类型不符"],
    ], { x: 5.75, y: 1.45, w: 3.7, colW: [1.6, 2.1], rowH: 0.49, fontSize: 8, firstColAccent: true, monoCols: [0] });
    k.punch(s, { x: 0.55, y: 4.05, w: 8.9, h: 1.0, label: "排障含义", size: 11.5, text: "Meta 拒绝的调用不进 sairedis.rec，也到不了 syncd：录制在 RedisRemoteSaiInterface 里，排在 Meta 之后" });
  }

  // 12 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  SYNCD LOOP", "syncd 主循环", "pop、翻译、调用厂商 SAI、回响应");

  // 13 RUN
  {
    const s = k.content("PART C  ·  01  ·  RUN", "Syncd::run()：4 个 selectable，1 秒超时");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "syncd/Syncd.cpp  Syncd::run()", src: `
m_processor->[[startNotificationsProcessingThread]]();
SWSS_LOG_NOTICE("syncd listening for events");
s->addSelectable(m_selectableChannel.get());  // ASIC_STATE
s->addSelectable(m_restartQuery.get());       // RESTARTQUERY
s->addSelectable(m_flexCounter.get());
s->addSelectable(m_flexCounterGroup.get());
while (runMainLoop) {
  try {
    int result = s->select(&sel, 1000);
    if (sel == m_restartQuery.get()) { ... }  // warm / cold 关机
    else if (sel == m_selectableChannel.get())
        [[processEvent]](*m_selectableChannel.get());
  }
  catch(const std::exception &e) {
    SWSS_LOG_ERROR("Runtime error: %s - entering
                    shutdown-wait mode", e.what());
    sendShutdownRequestAfterException();
  }
}` });
    k.code(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.6, size: 7.5, file: "leaf3 syslog  11-30 03:32", src: `
22.806 Syncd: command line ...
23.015 run: [[syncd listening]]
            [[for events]]
23.015 run: starting main loop` });
    k.strip(s, { x: 6.15, y: 3.2, w: 3.3, h: 1.85, size: 9, label: "看门狗", stack: true, text: "每个事件都在 WatchdogScope 里执行；超过 WatchdogWarnTimeSpan（lab 30 秒）打印 time span WD exceeded。" });
  }

  // 14 DISPATCH
  {
    const s = k.content("PART C  ·  02  ·  DISPATCH", "processSingleEvent()：按 op 分发");
    k.code(s, { x: 0.55, y: 1.45, w: 4.4, h: 2.0, size: 7.5, file: "syncd/Syncd.cpp  processEvent()", src: `
std::lock_guard<std::mutex> lock(m_mutex);
do {
    swss::KeyOpFieldsValuesTuple kco;
    consumer.pop(kco, [[isInitViewMode()]]);
    processSingleEvent(kco);
} while (!consumer.empty());` });
    k.strip(s, { x: 0.55, y: 3.55, w: 4.4, h: 1.5, size: 9, text: "pop 时由消费端脚本把数据写进 ASIC_STATE；INIT_VIEW 模式下改写 TEMP_ASIC_STATE。同一把 m_mutex 也保护通知处理。" });
    k.table(s, [
      ["op", "处理函数", "rec"],
      ["create / remove / set / get", "processQuadEvent", "c r s g"],
      ["bulkcreate / bulkremove / bulkset", "processBulkQuadEvent", "C R S"],
      ["bulkget", "processBulkQuadEvent", "B"],
      ["notify", "processNotifySyncd", "a"],
      ["attr_capability_query 等", "processAttr…Query", "q"],
      ["get_stats / clear_stats", "processGetStatsEvent", "q"],
      ["flush", "processFdbFlush", "f"],
      ["start_poll / set_group", "processFlexCounter…", "p"],
    ], { x: 5.15, y: 1.45, w: 4.3, colW: [1.75, 1.85, 0.7], rowH: 0.4, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1, 2] });
  }

  // 15 QUAD EVENT
  {
    const s = k.content("PART C  ·  03  ·  QUAD EVENT", "processQuadEvent()：先翻译，再调用");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.85, size: 7.5, file: "syncd/Syncd.cpp  processQuadEvent()", src: `
if (isInitViewMode()) { status = processQuadEventInInitViewMode(...); syncUpdateRedisQuadEvent(...); return status; }
if (api != SAI_COMMON_API_GET)
    m_translator->[[translateVidToRid]](metaKey.objecttype, attr_count, attr_list);   // 属性里的 VID 换成 RID
if (info->isnonobjectid)  status = processEntry(metaKey, api, attr_count, attr_list);  // route / neighbor / fdb
else                      status = [[processOid]](metaKey.objecttype, strObjectId, api, attr_count, attr_list);
// processOidCreate：m_vendorSai->create(objectType, &objectRid, switchRid, ...)
//                    m_translator->insertRidAndVid(objectRid, objectVid);` });
    k.code(s, { x: 0.55, y: 3.45, w: 8.9, h: 1.6, size: 7.5, file: "leaf3 syslog  2026-12-08  syncd 临时调到 INFO，加一条两路 ECMP 静态路由", src: `
04:43:29.908350 processSingleEvent: key: SAI_OBJECT_TYPE_NEXT_HOP_GROUP:oid:0x5000000000606 op: [[create]]
04:43:29.909270 processOidCreate: [[saved VID oid:0x5000000000606 to RID oid:0x500000003]]
04:43:29.909292 sendApiResponse: sending response for SAI_COMMON_API_CREATE api with status: SAI_STATUS_SUCCESS
04:43:29.912676 processBulkQuadEvent: bulk SAI_OBJECT_TYPE_NEXT_HOP_GROUP_MEMBER executing with 2 items
04:43:29.915417 processBulkQuadEvent: bulk SAI_OBJECT_TYPE_ROUTE_ENTRY executing with 1 items` });
  }

  // 16 VID
  {
    const s = k.content("PART C  ·  04  ·  VID / RID", "VID 的 64 位里写着类型和交换机");
    const segs = [["switch index", 8, "63–56"], ["object type", 8, "55–48"], ["global ctx", 8, "47–40"], ["ext", 1, "39"], ["index（来自 VIDCOUNTER）", 39, "38–0"]];
    let x = 0.55;
    const unit = 8.9 / 64;
    segs.forEach(([n, bits, r], i) => {
      const w = Math.max(bits * unit, 0.45);
      k.box(s, { x, y: 1.5, w, h: 0.5, text: n, size: 8, bold: true, fill: i === 1 ? C.teal : i === 4 ? C.tealBg : C.navy, color: i === 4 ? C.tealD : C.white, line: null, radius: 0 });
      s.addText(r, { x, y: 2.02, w, h: 0.2, fontFace: M, fontSize: 7.5, color: C.muted, align: "center", margin: 0 });
      x += w;
    });
    k.table(s, [
      ["VID（orchagent 看到的）", "类型", "RID（syncd / 芯片）"],
      ["oid:0x21000000000000", "0x21 SWITCH", "oid:0x2100000000"],
      ["oid:0x1000000000001", "0x01 PORT（CPU）", "oid:0x100000000"],
      ["oid:0x5000000000606", "0x05 NEXT_HOP_GROUP", "oid:0x500000003"],
    ], { x: 0.55, y: 2.45, w: 5.6, colW: [2.1, 1.6, 1.9], rowH: 0.34, fontSize: 8, monoCols: [0, 2] });
    k.code(s, { x: 0.55, y: 3.95, w: 5.6, h: 1.1, size: 7.5, file: "leaf3 ASIC_DB  加路由前 / 后 / 删除后", src: `
VIDCOUNTER  1541 → [[1544]] → 1544     // 新增 NHG + 2 个成员
VIDTORID    1496 → [[1499]] → 1496     // VID 用过不回收` });
    k.rows(s, [
      ["orchagent 立即拿到 VID", "不必等 syncd，异步模式也能继续用"],
      ["RID 由厂商定义", "格式不透明；lab 的 vs 用自己的编码"],
      ["entry 没有 OID", "route / neighbor 的 key 是 JSON，里面的 VID 也要翻译"],
    ], { x: 6.35, y: 2.45, w: 3.1, rowH: 0.8, gap: 0.1, hot: [0], titleSize: 10, bodySize: 8.5 });
  }

  // 17 BULK
  {
    const s = k.content("PART C  ·  05  ·  BULK", "bulk：一个事件里装多个对象");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.45, size: 7.5, file: "leaf3 /var/log/swss/sairedis.rec  2026-12-08 04:43:29", src: `
.907793|[[c]]|SAI_OBJECT_TYPE_NEXT_HOP_GROUP:oid:0x5000000000606|SAI_NEXT_HOP_GROUP_ATTR_TYPE=SAI_NEXT_HOP_GROUP_TYPE_DYNAMIC_UNORDERED_ECMP
.911698|[[C]]|SAI_OBJECT_TYPE_NEXT_HOP_GROUP_MEMBER||oid:0x2d000000000607|..._GROUP_ID=oid:0x5000000000606|..._NEXT_HOP_ID=...
.914527|[[C]]|SAI_OBJECT_TYPE_ROUTE_ENTRY||{"dest":"172.16.83.0/24",...}|SAI_ROUTE_ENTRY_ATTR_NEXT_HOP_ID=oid:0x5000000000606` });
    k.table(s, [
      ["", "单个对象", "bulk"],
      ["Redis key", "<类型>:<VID 或 entry>", "<类型>:<个数>，例如 ROUTE_ENTRY:1"],
      ["字段", "属性=值", "对象 ID → 该对象的属性串"],
      ["syncd 入口", "processQuadEvent", "processBulkQuadEvent"],
      ["rec 字母", "c / r / s", "C / R / S（字段间用 || 分隔）"],
    ], { x: 0.55, y: 3.05, w: 5.6, colW: [1.2, 1.9, 2.5], rowH: 0.36, fontSize: 8, firstColAccent: true, monoCols: [1, 2] });
    k.strip(s, { x: 6.35, y: 3.05, w: 3.1, h: 2.0, size: 9, label: "LAB", stack: true, text: [br("RouteOrch 的路由和 NHG 成员都走 bulk；NHG 本身是单个 create。"), br(" ", { fontSize: 4 }), t("启动时：time span 301 ms for 'bulkcreate:SAI_OBJECT_TYPE_PORT:26'")] });
  }

  // 18 FAILURE
  {
    const s = k.content("PART C  ·  06  ·  FAILURE", "厂商 SAI 返回失败之后");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 2.05, size: 7.5, file: "syncd/Syncd.cpp  processQuadEvent()", src: `
else if (status != SAI_STATUS_SUCCESS)
{
    sendApiResponse(api, status);
    ...
    if (![[m_enableSyncMode]])
    {
        SWSS_LOG_THROW("failed to execute api: %s,
                        key: %s, status: %s", ...);
    }
}` });
    k.code(s, { x: 0.55, y: 3.6, w: 8.9, h: 1.45, size: 7.5, file: "leaf3 11-30 03:32:32  syslog 与 sairedis.rec（HOSTIF 创建失败，详见《排障实战》）", src: `
.414312 ERR #syncd: create: create status: SAI_STATUS_FAILURE
.414373 ERR #syncd: sendApiResponse: api SAI_COMMON_API_CREATE [[failed in syncd mode]]: SAI_STATUS_FAILURE
.419562|[[E]]|SAI_STATUS_FAILURE        .419804|[[a]]|SYNCD_INVOKE_DUMP        .455308|A|SAI_STATUS_SUCCESS` });
    k.table(s, [
      ["模式", "syncd 的反应"],
      ["sync（lab）", "回失败码，继续运行"],
      ["async", "抛异常，进入 shutdown-wait"],
    ], { x: 5.75, y: 1.45, w: 3.7, colW: [1.2, 2.5], rowH: 0.36, fontSize: 8.5, firstColAccent: true });
    k.strip(s, { x: 5.75, y: 2.6, w: 3.7, h: 0.9, size: 8.5, text: "orchagent 收到失败后请求 syncd 跑 SAI_FAILURE_DUMP_SCRIPT 收集现场，lab 共 26 次。" });
  }

  // 19 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  NOTIFY & VIEW", "通知、视图与 vs", "反方向的消息，以及 syncd 怎么开机");

  // 20 NOTIFICATIONS
  {
    const s = k.content("PART D  ·  01  ·  NOTIFICATIONS", "通知：从厂商回调线程到 orchagent");
    const flow = [["SAI 回调线程", "NotificationHandler\n序列化、入队"], ["NotificationQueue", "上限 300000"], ["处理线程", "NotificationProcessor\nRID 换成 VID"], ["NOTIFICATIONS", "Redis 频道"], ["orchagent", "通知线程\nhandle_notification"]];
    flow.forEach(([h1, d], i) => {
      const x = 0.55 + i * 1.8;
      k.box(s, { x, y: 1.45, w: 1.6, h: 0.42, text: h1, font: M, size: 8, bold: true, fill: i === 2 ? C.teal : C.navy, color: C.white, line: null });
      s.addText(d, { x, y: 1.9, w: 1.6, h: 0.42, fontFace: B, fontSize: 8, color: C.body, align: "center", valign: "top", margin: 0 });
      if (i < 4) k.arrow(s, x + 1.62, 1.66, x + 1.78, 1.66, C.teal, 2);
    });
    k.code(s, { x: 0.55, y: 2.5, w: 4.6, h: 2.55, size: 7.5, file: "syncd/NotificationProcessor.cpp", src: `
void NotificationProcessor::ntf_process_function()
{
    while (m_runThread)
    {
        m_cv.wait(ulock);    // 由 signal() 唤醒
        NotificationItem item;
        while (m_notificationQueue->[[tryDequeue]](item))
        {
            [[processNotification]](item);
        }
    }
}` });
    k.strip(s, { x: 5.35, y: 2.5, w: 4.1, h: 1.2, size: 8.5, label: "队列满了", stack: true, text: [br("超过 300000 条：FDB 事件全部丢弃，"), br("其他事件同类连续 1000 条后也丢弃"), t("每丢 1000 条打印 Too many messages in queue")] });
    k.code(s, { x: 5.35, y: 3.85, w: 4.1, h: 1.2, size: 7.5, file: "leaf3 sairedis.rec（共 18 条 n）", src: `
03:32:30.361226|[[n]]|port_state_change|
[{"port_id":"oid:0x1000000000004",
  "port_state":"SAI_PORT_OPER_STATUS_UP"}]` });
  }

  // 21 COLD START
  {
    const s = k.content("PART D  ·  02  ·  COLD START", "冷启动：INIT_VIEW 到 APPLY_VIEW 的 8 秒");
    const x0 = 0.85, x1 = 9.15, t0 = 22.5, t1 = 30.6;
    const X = (v) => x0 + (x1 - x0) * (v - t0) / (t1 - t0);
    k.line(s, x0, 2.45, x1, 2.45, C.navy, 2);
    [23, 25, 27, 29].forEach((v) => s.addText(`03:32:${v}`, { x: X(v) - 0.45, y: 2.52, w: 0.9, h: 0.2, fontFace: M, fontSize: 7.5, color: C.muted, align: "center", margin: 0 }));
    const marks = [
      [22.81, "syncd 启动\nlistening 23.0", C.navy, 1.5, -0.2],
      [26.44, "INIT_VIEW\n（very first run）", C.teal, 1.5, -0.55],
      [26.47, "create SWITCH\ndiscovery 0.39 s", C.navy, 2.8, 0.2],
      [27.17, "首个 get 响应", C.navy, 1.5, 0.35],
      [30.19, "APPLY_VIEW", C.teal, 1.5, -0.4],
      [30.36, "首条 n\nport_state_change", C.navy, 2.8, -0.4],
    ];
    marks.forEach(([v, label, c, y, dx]) => {
      s.addShape(pres.shapes.OVAL, { x: X(v) - 0.08, y: 2.37, w: 0.16, h: 0.16, fill: { color: c }, line: { color: C.white, width: 1 } });
      const above = y < 2.45;
      k.line(s, X(v), above ? y + 0.5 : 2.53, X(v), above ? 2.37 : y, c, 1);
      s.addText(label, { x: Math.min(Math.max(X(v) - 0.75 + dx, 0.55), 7.95), y, w: 1.5, h: 0.5, fontFace: B, fontSize: 8, bold: true, color: c === C.teal ? C.tealD : C.ink, align: "center", valign: above ? "bottom" : "top", margin: 0 });
    });
    k.code(s, { x: 0.55, y: 3.45, w: 5.4, h: 1.6, size: 7.5, file: "syncd/Syncd.cpp  processNotifySyncd()", src: `
else if (m_veryFirstRun) {
    SWSS_LOG_NOTICE("very first run is TRUE, op = %s", ...);
    if (redisNotifySyncd == SAI_REDIS_NOTIFY_SYNCD_INIT_VIEW) {
        // On first start we just do "apply" directly on asic
        [[m_asicInitViewMode = false]];
        clearTempView();` });
    k.strip(s, { x: 6.15, y: 3.45, w: 3.3, h: 1.6, size: 9, text: "第一次开机不进 init view：所有操作直接下到芯片。temp view 只在 orchagent 重启时才派上用场。" });
  }

  // 22 DISCOVERY
  {
    const s = k.content("PART D  ·  03  ·  DISCOVERY", "create SWITCH 之后：discovery 默认对象");
    const st = ["helperDiscover", "checkWarmBoot…（warm）", "helperSaveDiscovered…", "helperInternalOids", "helperCheckLaneMap", "helperLoadColdVids"];
    st.forEach((n, i) => {
      const x = 0.55 + i * 1.5;
      k.box(s, { x, y: 1.45, w: 1.38, h: 0.45, text: n, font: M, size: 7, bold: true, fill: i === 0 ? C.teal : C.navy, color: C.white, line: null });
      if (i < 5) k.arrow(s, x + 1.39, 1.675, x + 1.49, 1.675, C.teal, 1.5);
    });
    s.addText("SaiSwitch 构造函数（syncd/SaiSwitch.cpp）依次调用", { x: 0.55, y: 1.95, w: 8.9, h: 0.22, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.code(s, { x: 0.55, y: 2.3, w: 5.4, h: 2.75, size: 7.5, file: "leaf3 syslog  11-30 03:32:26", src: `
processOidCreate: creating switch number 1
SaiDiscovery: check attr version DISABLED,
    libsai api version: 11705
discover: skipping since it causes crash:
    SAI_STP_ATTR_BRIDGE_ID
discover took [[0.391389]] sec
discovered objects count: [[311]]
helperSaveDiscoveredObjectsToRedis:
    putting ALL discovered objects to redis
redisSaveInternalOids: put switch internal
    discovered rid oid:0x100000000
    to Asic View and COLDVIDS` });
    k.table(s, [
      ["HIDDEN 字段", "RID"],
      ["CPU_PORT", "oid:0x100000000"],
      ["DEFAULT_VIRTUAL_ROUTER_ID", "oid:0x300000000"],
      ["DEFAULT_VLAN_ID", "oid:0x2600000000"],
      ["DEFAULT_1Q_BRIDGE_ID", "oid:0x3900000000"],
      ["DEFAULT_TRAP_GROUP", "oid:0x1100000000"],
      ["ECMP_HASH / LAG_HASH", "0x1c00000000 / …01"],
    ], { x: 6.15, y: 2.3, w: 3.3, colW: [1.75, 1.55], rowH: 0.3, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1] });
    s.addText("COLDVIDS 311 项：QUEUE 152 · SCHEDULER_GROUP 78 · IPG 48 · …", { x: 6.15, y: 4.5, w: 3.3, h: 0.5, fontFace: B, fontSize: 8, color: C.body, valign: "top", margin: 0 });
  }

  // 23 TEMP VIEW
  {
    const s = k.content("PART D  ·  04  ·  TEMP VIEW", "orchagent 重启：temp view 与 ComparisonLogic");
    const st = [["INIT_VIEW", "syncd switched to INIT VIEW mode，后续操作只写 TEMP 视图"], ["重放配置", "orchagent 从头建一遍对象，不碰芯片"], ["APPLY_VIEW", "进入 applyView()"], ["第一阶段", "compareViews()：比较两个视图，不动芯片；失败可安全退出"], ["第二阶段", "executeOperationsOnAsic()：执行差异；这里抛异常芯片就不一致了"]];
    st.forEach(([h1, d], i) => {
      const y = 1.45 + i * 0.6;
      k.box(s, { x: 0.55, y, w: 1.3, h: 0.5, text: h1, font: M, size: 8.5, bold: true, fill: i >= 3 ? C.teal : C.navy, color: C.white, line: null });
      k.rect(s, { x: 1.9, y, w: 3.65, h: 0.5, sh: false });
      s.addText(d, { x: 2.0, y, w: 3.5, h: 0.5, fontFace: B, fontSize: 8.5, color: C.body, valign: "middle", margin: 0 });
    });
    k.code(s, { x: 5.75, y: 1.45, w: 3.7, h: 2.9, size: 7.5, file: "syncd/ComparisonLogic.cpp  compareViews()", src: `
matchOids(current, temp);
populateExistingObjects(current, temp);
checkInternalObjects(current, temp);
createPreMatchMap(current, temp);
logViewObjectCount(current, temp);
[[applyViewTransition]](current, temp);
transferNotProcessed(current, temp);
SWSS_LOG_NOTICE("ASIC operations to
    execute: %zu", ...);
temp.checkObjectsStatus();
current.checkObjectsStatus();` });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, size: 9, label: "LAB", text: "未复现（需要重启 swss），本页取自源码。lab 中 TEMP_ASIC_STATE 为 0 个 key。" });
  }

  // 24 LIBSAIVS
  {
    const s = k.content("PART D  ·  05  ·  LIBSAIVS", "libsaivs：lab 里的「芯片」");
    stack(s, 0.55, 1.45, 3.4, 0.4, 0.1, [
      ["syncd 进程内", "head"],
      ["VendorSai", "plain"],
      ["vslib Sai  →  saimeta::Meta", "plain"],
      ["VirtualSwitchSaiInterface", "hot"],
      ["SwitchBCM56850 : SwitchStateBase", "plain"],
      ["m_objectHash（内存里的对象表）", "plain"],
    ]);
    k.code(s, { x: 4.15, y: 1.45, w: 5.3, h: 1.65, size: 7.5, file: "vslib/Sai.cpp · vslib/VirtualSwitchSaiInterface.cpp", src: `
m_vsSai = std::make_shared<VirtualSwitchSaiInterface>(contextConfig);
m_meta = std::make_shared<saimeta::Meta>(m_vsSai);   // 又一层 Meta
case [[SAI_VS_SWITCH_TYPE_BCM56850]]:
    m_switchStateMap[switch_id] =
        std::make_shared<SwitchBCM56850>(switch_id, ...);` });
    k.code(s, { x: 4.15, y: 3.2, w: 5.3, h: 1.0, size: 7.5, file: "leaf3 /usr/share/sonic/hwsku/sai.profile", src: `
SAI_VS_SWITCH_TYPE=SAI_VS_SWITCH_TYPE_BCM56850
SAI_VS_HOSTIF_USE_TAP_DEVICE=true` });
    k.strip(s, { x: 4.15, y: 4.3, w: 5.3, h: 0.75, size: 8.5, text: "删除路由时的 INFO 日志 remove_internal: removing object: oid:0x500000003，就出自 SwitchStateBase。" });
    s.addText("真实设备上，这一层换成厂商的 libsai", { x: 0.55, y: 4.5, w: 3.4, h: 0.4, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, align: "center", margin: 0 });
  }

  // 25 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  TROUBLESHOOT", "排障", "读懂 sairedis.rec，在 leaf3 上看一遍");

  // 26 SAIREDIS.REC
  {
    const s = k.content("PART E  ·  01  ·  SAIREDIS.REC", "sairedis.rec 每个字母的意思");
    const left = [["字母", "含义", "lab 行数"], ["c / r / s", "create / remove / set", "121 / 14 / 82"], ["C / R / S", "bulk create / remove / set", "13 / 3 / 22"], ["g / G", "get 请求 / 响应（G 含 bulk get）", "234 / 290"], ["B", "bulk get", "56"], ["E", "写操作失败的响应", "26"]];
    const right = [["字母", "含义", "lab 行数"], ["a / A", "notify syncd / 响应", "28 / 28"], ["n", "来自 syncd 的通知", "18"], ["q / Q", "能力查询 / 响应", "23258 / 23258"], ["p", "flex counter 配置", "28"], ["#", "注释，例如 recording on", "1"]];
    const o = { w: 4.375, colW: [0.9, 2.25, 1.225], rowH: 0.32, fontSize: 8, firstColAccent: true, monoCols: [0, 2] };
    k.table(s, left, { ...o, x: 0.55, y: 1.45 });
    k.table(s, right, { ...o, x: 5.075, y: 1.45 });
    k.code(s, { x: 0.55, y: 3.5, w: 8.9, h: 1.55, size: 7.5, file: "leaf3 sairedis.rec 开头（11-30），行数统计截至 12-08 08 号实验之前", src: `
2026-11-30.03:32:26.440816|#|recording on: /var/log/swss/sairedis.rec
2026-11-30.03:32:26.441151|[[a]]|INIT_VIEW
2026-11-30.03:32:26.466820|[[c]]|SAI_OBJECT_TYPE_SWITCH:oid:0x21000000000000|SAI_SWITCH_ATTR_INIT_SWITCH=true|...
2026-11-30.03:32:27.173032|[[G]]|SAI_STATUS_SUCCESS|SAI_SWITCH_ATTR_DEFAULT_VIRTUAL_ROUTER_ID=oid:0x3000000000008` });
  }

  // 27 HANDS-ON
  {
    const s = k.content("PART E  ·  02  ·  HANDS-ON", "动手：看一个 NHG 拿到 VID 和 RID");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "leaf3  2026-12-08 04:43", src: `
$ redis-cli -n 1 hlen VIDTORID ; redis-cli -n 1 get VIDCOUNTER
  1496   1541
$ swssloglevel -l INFO -c syncd
$ vtysh -c 'conf t' -c 'ip route 172.16.83.0/24 10.0.1.4' \\
        -c 'ip route 172.16.83.0/24 10.0.2.4'
$ redis-cli -n 1 hlen VIDTORID ; redis-cli -n 1 get VIDCOUNTER
  [[1499]]   [[1544]]
$ redis-cli -n 1 hget VIDTORID oid:0x5000000000606
  oid:0x500000003
//  恢复
$ vtysh -c 'conf t' -c 'no ip route 172.16.83.0/24 10.0.1.4' \\
        -c 'no ip route 172.16.83.0/24 10.0.2.4'
$ swssloglevel -l NOTICE -c syncd
  VIDTORID 1496   VIDCOUNTER 1544   ROUTE_ENTRY 25` });
    k.rows(s, [
      ["删除顺序", "R ROUTE_ENTRY，R 两个成员，最后 r NHG"],
      ["映射已清掉", "VIDTORID、RIDTOVID 回到 1496"],
      ["环境已恢复", "配置 diff 一致，16 个 ROUTE_TABLE key，4 个邻居 Established"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 1.1, gap: 0.1, hot: [2], titleSize: 10, bodySize: 8.5 });
  }

  // 28 ISSUES
  {
    const s = k.content("PART E  ·  03  ·  ISSUES", "典型故障：日志说了什么");
    k.table(s, [
      ["日志关键字", "出处", "含义 / 先查"],
      ["reference count is %d, can't remove", "orchagent（Meta）", "还有对象引用它；rec 里不会有这次删除"],
      ["object key %s already exists", "orchagent（Meta）", "重复创建同一个 entry"],
      ["failed to get response for %s", "orchagent（RedisChannel）", "syncd 60 秒没回：卡住或已退出"],
      ["failed in syncd mode", "syncd（sendApiResponse）", "厂商 SAI 拒绝；对照 rec 中的 E 行"],
      ["Runtime error: … shutdown-wait mode", "syncd（run）", "syncd 抛了异常，随后请求关机"],
      ["time span WD exceeded", "syncd（看门狗）", "单个事件超过 30 秒；看是哪个 op:key"],
      ["Too many messages in queue", "syncd（NotificationQueue）", "通知风暴，FDB 事件先被丢"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [3.0, 2.3, 3.6], rowH: 0.42, fontSize: 8.5, monoCols: [0] });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["VID 先行", "orchagent 自己分配 VID，syncd 创建成功后才记下 RID。"],
    ["Meta 在前", "参数和引用计数在 orchagent 进程里就被检查，挡下的调用不进 rec。"],
    ["同步才有回音", "redis_sync 让失败码回到 orchagent；异步时 syncd 直接抛异常。"],
    ["通知另一条线", "回调线程入队，处理线程翻译 RID，经 NOTIFICATIONS 回到 orchagent。"],
    ["开机看视图", "首次开机直接下芯片；orchagent 重启才走 temp view 比对。"],
  ]);

  // 30 Q&A
  k.qa("cover_syncd.jpg", "下一讲", "09 计数器与监控", "syncd 的另一半工作：FlexCounter 轮询端口、队列与缓冲区计数器；COUNTERS_DB 的组织方式；CRM 与水位监控。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
