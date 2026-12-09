const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "11-Warm-Reboot-Training.pptx");
const k = createKit({ title: "Warm / Fast Reboot Training", foot: "Warm / Fast Reboot  —  Training" });
const { pres } = k;

const RED = "DC2626";
const ok = (s) => ({ text: s, options: { bold: true, color: C.tealD } });
const bad = (s) => ({ text: s, options: { bold: true, color: RED } });

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_warm.jpg", eyebrow: "SONiC TRAINING  ·  11", title: "Warm / Fast Reboot", sub: "重启时，哪些状态被留住，又是怎么对齐回来的",
    quote: [t("重启本身不难，难的是"), br("重启以后", { bold: true, color: C.tealL }), t("让每一层都相信世界没变过。")],
    tags: "fast-reboot  ·  WARM_RESTART_TABLE  ·  bake()  ·  APPLY_VIEW  ·  BGP GR  ·  reconcile",
    note: "单服务 warm restart 在 SONiC Lab leaf4 上实际执行（2026-12-08），执行后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "三种重启", "cold / fast / warm\n目标与断流时间", "P3 – P5", "LuPower"],
    ["B", "下去的路", "fast-reboot 脚本\n预检、冻结、kexec", "P6 – P11", "LuArrowDownToLine"],
    ["C", "起来的路", "DB 恢复、bake()\nAPPLY_VIEW、定时器", "P12 – P17", "LuArrowUpFromLine"],
    ["D", "Lab 实战", "leaf4 单服务 warm\nbgp 与 swss", "P18 – P23", "LuFlaskConical"],
    ["E", "故障与速查", "典型失败与定位\n命令速查", "P24 – P26", "LuStethoscope"],
  ], "前面几讲讲的是「数据怎么一层层下发」，这一讲讲的是「重启时这些数据怎么留住、怎么对账」。", 2);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  THREE KINDS", "三种重启", "cold、fast、warm：分别保住了什么");

  // 4 COMPARISON
  {
    const s = k.content("PART A  ·  01  ·  COMPARE", "cold / fast / warm：一张表看差异");
    k.table(s, [
      ["", "cold（reboot）", "fast-reboot", "warm-reboot"],
      ["重启方式", "完整重启（BIOS / 引导器）", "kexec 直接换内核", "kexec 直接换内核"],
      ["ASIC", "冷初始化", "冷初始化", "SAI warm boot，硬件表保留"],
      ["数据面断流", bad("整个启动过程"), "秒级（sonic-mgmt 门限默认 30 s）", ok("设计目标：不断流")],
      ["控制面", "BGP 会话断开，邻居撤路由", "BGP GR：邻居保留旧路由", "BGP GR：邻居保留旧路由"],
      ["Redis 数据", "全部重建", "保存 dump.rdb，但清空 ASIC_DB", "保存 dump.rdb，ASIC_DB 一起保留"],
      ["重建方式", "从 CONFIG_DB 全量下发", "全量下发到干净的 ASIC", "bake() 回放 + APPLY_VIEW 对比"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.3, 2.3, 2.6, 2.7], rowH: 0.42, fontSize: 9.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, size: 9.5, label: "来源", text: "fast-reboot 脚本（sonic-utilities）与 sonic-mgmt advanced-reboot.py 默认 reboot_limit_in_seconds=30。warm 的「不断流」是 HLD 设计目标，未在 lab 复现。" });
  }

  // 5 WHAT IS PRESERVED
  {
    const s = k.content("PART A  ·  02  ·  STATE", "warm 能成立，靠的是三份被留住的状态");
    await k.card(s, { x: 0.55, y: 1.45, w: 2.85, h: 2.45, ic: "LuDatabase", title: "Redis 快照", titleSize: 13, bodySize: 9.5, body: [br("/host/warmboot/dump.rdb", { fontFace: M, color: C.tealD, fontSize: 8.5 }), t("APPL_DB、ASIC_DB 和过滤后的 STATE_DB 一起落盘，新系统启动时 database 容器直接加载它。")] });
    await k.card(s, { x: 3.575, y: 1.45, w: 2.85, h: 2.45, ic: "LuCpu", title: "ASIC 硬件表", titleSize: 13, bodySize: 9.5, body: [br("SAI_SWITCH_ATTR_RESTART_WARM", { fontFace: M, color: C.tealD, fontSize: 8 }), t("syncd 告诉厂商 SAI 这次是 warm 关机，硬件表不清，并写出 warm boot 数据文件。")] });
    await k.card(s, { x: 6.6, y: 1.45, w: 2.85, h: 2.45, ic: "LuRoute", title: "邻居手里的路由", titleSize: 13, bodySize: 9.5, body: [br("BGP Graceful Restart", { fontFace: M, color: C.tealD, fontSize: 8.5 }), t("bgpd 被 kill -9 后，对端按 GR 把路由标记为 stale 继续转发，等新会话重新学习。")] });
    k.punch(s, { x: 0.55, y: 4.1, w: 8.9, h: 0.95, label: "核心思路", size: 12.5, text: "起来以后先用旧状态「假装没重启」，再让每个进程把新学到的数据和旧数据对账，只下发差异" });
  }

  // 6 DIVIDER B
  k.divider("div_pipe.jpg", "PART B  ·  GOING DOWN", "下去的路", "scripts/fast-reboot：一个脚本，三种模式");

  // 7 ONE SCRIPT, TIMELINE
  {
    const s = k.content("PART B  ·  01  ·  FLOW", "一个脚本三个名字，按文件名决定模式");
    k.code(s, { x: 0.55, y: 1.45, w: 3.4, h: 1.05, size: 7.5, file: "scripts/fast-reboot（顶部）", src: `
REBOOT_SCRIPT_NAME=$(basename $0)
REBOOT_TYPE="\${REBOOT_SCRIPT_NAME}"
SHUTDOWN_ORDER_FILE="/etc/sonic/\${REBOOT_TYPE}_order"` });
    s.addText("warm-reboot 和 express-reboot 是指向 fast-reboot 的符号链接。脚本用 basename 区分模式，关机顺序也按模式读不同的 _order 文件。", { x: 0.55, y: 2.6, w: 3.4, h: 0.9, fontFace: B, fontSize: 9.5, color: C.body, margin: 0, valign: "top" });
    const steps = [
      ["1", "参数与互斥", "check_warm_restart_in_progress"],
      ["2", "预检", "reboot_pre_check：磁盘、DB、镜像"],
      ["3", "加载新内核", "kexec -l（还没执行）"],
      ["4", "冻结 orchagent", "orchagent_restart_check"],
      ["5", "按顺序停服务", "swss 之后 syncd --pre"],
      ["6", "保存 Redis", "backup_database → dump.rdb"],
      ["7", "切换内核", "exec /sbin/kexec -e"],
    ];
    steps.forEach(([n, a, b], i) => {
      const y = 1.45 + i * 0.5, hot = i === 3 || i === 5;
      k.num(s, 4.2, y + 0.04, n, 0.34, hot ? C.navy : C.teal);
      k.rect(s, { x: 4.65, y, w: 4.8, h: 0.42, fill: hot ? C.navy : C.white, sh: false });
      s.addText([t(a + "   ", { bold: true, color: hot ? C.tealL : C.ink, fontSize: 10 }), t(b, { fontFace: M, fontSize: 8, color: hot ? "E2E8F0" : C.tealD })], { x: 4.8, y, w: 4.6, h: 0.42, fontFace: B, valign: "middle", margin: 0 });
    });
    k.strip(s, { x: 0.55, y: 3.6, w: 3.4, h: 1.35, size: 9, stack: true, label: "分水岭", text: "冻结 orchagent 之前出错，trap 会调用 clear_boot 回滚：卸载 kexec 内核，关掉 warm 标志。冻结之后脚本执行 set +e 并撤掉 trap，注释写明 fully committed，从此不再回头。" });
  }

  // 8 PRE-CHECK
  {
    const s = k.content("PART B  ·  02  ·  PRE-CHECK", "预检：先确认这次重启能安全地做下去");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 2.15, size: 7.5, file: "scripts/fast-reboot · check_warm_restart_in_progress()", src: `
sonic-db-cli STATE_DB keys "[[WARM_RESTART_ENABLE_TABLE|*]]" | \\
  while read key ; do
    if [ -n "$key" ] && [[ x"$(... hget $key enable)" == x"true" ]]; then
      if [[ x"\${FORCE}" == x"yes" ]]; then
        debug "Ignoring warm restart flag for \${key#*|}"
      else
        echo "Warm restart flag for \${key#*|} is set. ..."
        exit "\${EXIT_FAILURE}"
      ...` });
    k.table(s, [
      ["退出码", "含义"],
      ["3", "EXIT_FILE_SYSTEM_FULL"],
      ["10", "EXIT_ORCHAGENT_SHUTDOWN"],
      ["15", "EXIT_DB_INTEGRITY_FAILURE"],
      ["21", "EXIT_SONIC_INSTALLER_VERIFY_REBOOT"],
      ["25", "EXIT_PFC_STORM_DETECTED"],
      ["40", "EXIT_SSD_HEALTH_FAILURE"],
    ], { x: 6.15, y: 1.45, w: 3.3, colW: [0.7, 2.6], rowH: 0.3, fontSize: 8.5, monoCols: [0, 1], firstColAccent: true });
    k.strip(s, { x: 0.55, y: 3.75, w: 5.4, h: 1.3, size: 9.5, stack: true, label: "为什么先查 WARM_RESTART_ENABLE_TABLE", text: "某个服务的单独 warm restart 还没收尾时，标志仍是 true。\n此时再整机 warm reboot，新系统各进程会读到混乱的旧状态，\n所以默认拒绝，除非加 -f。" });
    s.addText("退出码定义在脚本开头。\n失败时先看 $?，\n就知道卡在哪一项检查。", { x: 6.15, y: 3.75, w: 3.3, h: 1.3, fontFace: B, fontSize: 9.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 9 PAUSE ORCHAGENT
  {
    const s = k.content("PART B  ·  03  ·  FREEZE", "冻结 orchagent：确认没有待办才能停");
    k.code(s, { x: 0.55, y: 1.45, w: 4.4, h: 2.3, size: 7.5, file: "scripts/fast-reboot · pause_orchagent()", src: `
docker exec -i swss$DEV \\
  /usr/bin/[[orchagent_restart_check -w 2000 -r 5]] \\
  > /dev/null || RESTARTCHECK_RC=$?
if [[ RESTARTCHECK_RC -ne 0 ]]; then
    error "RESTARTCHECK failed"
    if [[ x"\${FORCE}" == x"yes" && ... ]]; then
        debug "Ignoring orchagent pausing failure ..."
    else
        exit "\${EXIT_ORCHAGENT_SHUTDOWN}"
    ...` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.3, size: 7.5, file: "lab：leaf4 syslog（04:48:45）", src: `
$ orchagent_restart_check -w 2000 -r 5
[[RESTARTCHECK succeeded]]

orchagent: doTask: RESTARTCHECK
  notification for orchagent
orchagent: warmRestartCheck:
  Restart check result: [[READY]]
orchagent: start: Orchagent is
  [[frozen for warm restart!]]` });
    k.table(s, [
      ["冻结后 sairedis.rec 里马上出现的写操作（lab 实录）"],
      ["s | SAI_OBJECT_TYPE_SWITCH | SAI_SWITCH_ATTR_FDB_AGING_TIME=0"],
      ["s | SAI_OBJECT_TYPE_BRIDGE_PORT | ..._FDB_LEARNING_MODE=SAI_BRIDGE_PORT_FDB_LEARNING_MODE_DISABLE"],
    ], { x: 0.55, y: 3.9, w: 8.9, colW: [8.9], rowH: 0.3, fontSize: 8, monoCols: [0] });
    s.addText("READY 的条件：所有 Consumer 的 m_toSync 都空了。冻结后 orchagent 只回心跳，同时关掉 FDB 老化和学习，避免停机期间 MAC 表变化。", { x: 0.55, y: 4.85, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 10 STOP SERVICES
  {
    const s = k.content("PART B  ·  04  ·  STOP", "停服务：每个服务在 warm 下的停法都不一样");
    k.code(s, { x: 0.55, y: 1.45, w: 4.4, h: 1.25, size: 7.5, file: "sonic-buildimage files/scripts/bgp.sh · stop()", src: `
# Kill bgpd to start the bgp graceful restart procedure
if [[ x"$WARM_BOOT" == x"true" ]] || ...; then
    docker exec -i bgp [[pkill -9 zebra]] || [ $? == 1 ]
    docker exec -i bgp [[pkill -9 bgpd]] || [ $? == 1 ]` });
    k.code(s, { x: 0.55, y: 2.8, w: 4.4, h: 1.1, size: 7.5, file: "files/scripts/swss.sh · stop()", src: `
# For WARM/FAST boot do not perform service stop
else
    debug "Killing Docker \${SERVICE}$DEV..."
    /usr/bin/[[docker kill \${SERVICE}$DEV]] ...` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.45, size: 7.5, file: "sairedis syncd/Syncd.cpp · run()（PRE_SHUTDOWN）", src: `
m_manager->removeAllCounters();
status = [[setRestartWarmOnAllSwitches(true)]];
if (status != SAI_STATUS_SUCCESS) {
    shutdownType = SYNCD_RESTART_TYPE_COLD;
    warmRestartTable.setFlagFailed();
    continue; }
...
status = [[setPreShutdownOnAllSwitches()]];
if (status == SAI_STATUS_SUCCESS)
    warmRestartTable.setPreShutdown(true);
// 之后只接受 shutdown 请求` });
    k.rows(s, [
      ["bgp：kill -9，不发 Notification", "对端看到的是 TCP 断开而不是正常关闭，于是进入 GR helper，保留 stale 路由"],
      ["swss：docker kill，APPL_DB 原样留着", "fast-reboot 停完 swss 后发 syncd_request_shutdown --pre，等 warm-shutdown 变成 pre-shutdown-succeeded"],
    ], { x: 0.55, y: 4.0, w: 8.9, rowH: 0.48, gap: 0.06, titleSize: 9.5, bodySize: 8.5 });
  }

  // 11 BACKUP + KEXEC
  {
    const s = k.content("PART B  ·  05  ·  SAVE", "保存状态，然后用 kexec 直接切过去");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "scripts/fast-reboot · backup_database()（节选）", src: `
if [[ "$REBOOT_TYPE" = "fast-reboot" || ... ]]; then
    sonic-db-cli ASIC_DB FLUSHDB          // fast：ASIC 要冷启动
    sonic-db-cli COUNTERS_DB FLUSHDB
fi
sonic-db-cli STATE_DB eval "
  for _, k in ipairs(redis.call('keys', '*')) do
    ...
    elseif not string.match(k, '[[FDB_TABLE|]]')
       and not string.match(k, '[[WARM_RESTART_TABLE|]]')
       and not string.match(k, 'MIRROR_SESSION_TABLE|')
       and not string.match(k, '[[WARM_RESTART_ENABLE_TABLE|]]')
       ... then
      redis.call('del', k)
  ..." 0
docker cp database$DEV:/var/lib/$target_db_inst/$REDIS_FILE \\
          $warm_dir                       // /host/warmboot` });
    k.code(s, { x: 6.1, y: 1.45, w: 3.35, h: 1.75, size: 7.5, file: "init_warm_reboot_states()", src: `
for _, key in ipairs(
  redis.call('keys',
    'WARM_RESTART_TABLE|*')) do
  redis.call('hdel', key, [['state']])
end` });
    k.strip(s, { x: 6.1, y: 3.3, w: 3.35, h: 1.75, size: 9, stack: true, label: "最后一步", text: [br("写 reboot-cause，sync 两次，备份 /var/log，然后执行"), br("exec /sbin/kexec -e", { fontFace: M, color: C.tealD }), t("旧的 state 字段已经清掉，新系统里各进程从零开始写自己的状态。")] });
  }

  // 12 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  COMING UP", "起来的路", "先恢复，再回放，最后对账");

  // 13 DB RESTORE + checkWarmStart
  {
    const s = k.content("PART C  ·  01  ·  WARM START?", "每个进程启动时先问：我这次是 warm 吗");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 7.5, file: "sonic-swss-common common/warm_restart.cpp · checkWarmStart()", src: `
// Check system level warm-restart config first
m_stateWarmRestartEnableTable->hget([["system"]], "enable", value);
if (value == "true") { m_enabled = true; ... }
// Check docker level warm-restart configuration
m_stateWarmRestartEnableTable->hget([[docker_name]], "enable", value);
if (value == "true") m_enabled = true;

if (!warmStart.m_enabled) {
    m_stateWarmRestartTable->hset(app_name, "restore_count", "0");
    return false; }                       // 冷启动
m_stateWarmRestartTable->hget(app_name, "restore_count", value);
if (value == "") {
    SWSS_LOG_WARN("... fall back to cold start", ...);
    return false; }
restore_count++;                          // 写回 STATE_DB
SWSS_LOG_NOTICE("%s doing warm start, restore count %d", ...);` });
    k.label(s, "WARM_RESTART_TABLE|<app> 的 state", 6.15, 1.45, 3.3);
    const st = [["initialized", "确认是 warm，开始恢复"], ["restored", "旧数据已读回内存"], ["replayed", "cfgmgr 已回放配置"], ["reconciled", "新旧对账完成"]];
    st.forEach(([a, b], i) => {
      const y = 1.78 + i * 0.62;
      k.box(s, { x: 6.15, y, w: 1.35, h: 0.44, text: a, font: M, size: 8.5, bold: true, fill: i === 3 ? C.teal : C.navy, color: C.white, line: null });
      s.addText(b, { x: 7.6, y, w: 1.85, h: 0.44, fontFace: B, fontSize: 9, color: C.body, valign: "middle", margin: 0 });
      if (i < 3) k.arrow(s, 6.825, y + 0.45, 6.825, y + 0.6, C.teal, 1.25);
    });
    s.addText("database 容器启动时，如果 BOOT_TYPE 是 warm/fast 且有 dump.rdb，会把它拷进 /var/lib/redis（docker_image_ctl.j2）。", { x: 6.15, y: 4.3, w: 3.3, h: 0.75, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 14 ORCHAGENT
  {
    const s = k.content("PART C  ·  02  ·  ORCHAGENT", "orchagent：bake() 把 APPL_DB 旧数据重新喂一遍");
    k.code(s, { x: 0.55, y: 1.45, w: 4.9, h: 3.6, size: 7.5, file: "orchagent/orchdaemon.cpp · warmRestoreAndSyncUp()", src: `
WarmStart::setWarmStartState("orchagent",
                             WarmStart::[[INITIALIZED]]);
for (Orch *o : m_orchList)
    o->[[bake()]];               // refillToSync：读回已有表
/* Three iterations are needed. */
for (auto it = 0; it < 3; it++)
    for (Orch *o : m_orchList) {
        if (o == gMirrorOrch) continue;
        o->doTask(); }
gMirrorOrch->doTask();
gAclOrch->doTask();
bool suc = warmRestoreValidation(); // 置 RESTORED
if (!suc) return false;          // 还有待办任务
[[syncd_apply_view()]];
for (Orch *o : m_orchList) o->onWarmBootEnd();
WarmStart::setWarmStartState("orchagent",
                             WarmStart::[[RECONCILED]]);` });
    k.code(s, { x: 5.6, y: 1.45, w: 3.85, h: 2.35, size: 7.5, file: "lab：leaf4 syslog（04:48:51）", src: `
orchagent doing warm start, restore count 1
notifySyncd: sending syncd: [[INIT_VIEW]]
state changed to initialized
bake: Add warm input: BUFFER_QUEUE_TABLE, 96
bake: Add warm input: INTF_TABLE, 12
bake: Add warm input: NEIGH_TABLE, 7
bake: Add warm input: [[ROUTE_TABLE, 16]]
bake: Add warm input: COPP_TABLE, 7
...（共 124 行 Add warm input）` });
    k.strip(s, { x: 5.6, y: 3.9, w: 3.85, h: 1.15, size: 9, text: "3 轮 doTask 解决依赖顺序：\n第 1 轮建端口和 hostif，第 2 轮配端口属性，\n第 3 轮处理剩下乱序的任务。\n全部消化完，才允许 APPLY_VIEW。" });
  }

  // 15 SYNCD APPLY_VIEW
  {
    const s = k.content("PART C  ·  03  ·  APPLY_VIEW", "syncd：先在内存里比对，再动硬件");
    const bx = (x, y, w, txt, fill, col) => k.box(s, { x, y, w, h: 0.5, text: txt, size: 9, bold: true, fill, color: col, line: null });
    bx(0.55, 1.5, 1.9, "INIT_VIEW", C.navy, C.tealL);
    k.arrow(s, 2.47, 1.75, 2.75, 1.75);
    bx(2.8, 1.5, 2.3, "所有 SAI 调用写进 TEMP view", C.white, C.ink);
    k.arrow(s, 5.12, 1.75, 5.4, 1.75);
    bx(5.45, 1.5, 1.6, "APPLY_VIEW", C.navy, C.tealL);
    k.arrow(s, 7.07, 1.75, 7.35, 1.75);
    bx(7.4, 1.5, 2.05, "current vs temp", C.teal, C.white);
    k.code(s, { x: 0.55, y: 2.2, w: 4.5, h: 2.85, size: 7.5, file: "sairedis syncd/ComparisonLogic.cpp · compareViews()", src: `
matchOids(current, temp);
populateExistingObjects(current, temp);
checkInternalObjects(current, temp);
createPreMatchMap(current, temp);
logViewObjectCount(current, temp);
[[applyViewTransition(current, temp)]];
transferNotProcessed(current, temp);
SWSS_LOG_NOTICE("ASIC operations to execute: %zu",
        current.asicGetOperationsCount());` });
    k.code(s, { x: 5.2, y: 2.2, w: 4.25, h: 1.75, size: 7.5, file: "syncd/Syncd.cpp · applyView()", src: `
// first stage ... non destructive for ASIC
cl->compareViews();
// This is second stage. Those operations are
// destructive, if any of them fail, then we
// will have inconsistent state in ASIC.
cl->[[executeOperationsOnAsic()]];` });
    k.strip(s, { x: 5.2, y: 4.05, w: 4.25, h: 1.0, size: 9, text: "理想情况下 temp 和 current 完全一致，\n要执行的操作数是 0。matchOids 把新 OID\n对应到旧 OID，硬件表不用动。" });
  }

  // 16 FPMSYNCD + TIMERS
  {
    const s = k.content("PART C  ·  04  ·  TIMERS", "fpmsyncd 等多久：warm 定时器和 EOIU");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 3.6, size: 7.5, file: "fpmsyncd/fpmsyncd.cpp · main()", src: `
const uint32_t DEFAULT_ROUTING_RESTART_INTERVAL = [[120]];
const uint32_t DEFAULT_EOIU_HOLD_INTERVAL = [[3]];
...
bool warmStartEnabled = ...checkAndStart();
if (warmStartEnabled) {
    time_t warmRestartIval = ...getRestartTimer();
    if (!warmRestartIval) warmStartTimer.setInterval(
        timespec{DEFAULT_ROUTING_RESTART_INTERVAL, 0});
    if (...runRestoration()) warmStartTimer.start();
    // first wait 5 seconds, then check every 1 second
    eoiuCheckTimer.setInterval(timespec{5, 0});
...
if (temps == &warmStartTimer || temps == &eoiuHoldTimer)
    sync.[[onWarmStartEnd]](applStateDb);   // reconcile
else if (temps == &eoiuCheckTimer)
    if (eoiuFlagsSet(bgpStateTable)) eoiuHoldTimer.start();` });
    k.table(s, [
      ["进程", "默认值", "配置命令"],
      ["fpmsyncd", "120 s", "config warm_restart bgp_timer"],
      ["EOIU hold", "3 s", "bgp eoiu_hold_timer"],
      ["neighsyncd", "5 s", "neighsyncd_timer"],
      ["teamsyncd", "70 s", "teamsyncd_timer"],
    ], { x: 5.7, y: 1.45, w: 3.75, colW: [1.05, 0.7, 2.0], rowH: 0.34, fontSize: 8.5, monoCols: [2], firstColAccent: true });
    k.strip(s, { x: 5.7, y: 3.35, w: 3.75, h: 1.7, size: 9, stack: true, label: "两条结束路径", text: "warm 定时器到期，或者 bgpd 在 STATE_DB BGP_STATE_TABLE 写入 IPv4|eoiu 和 IPv6|eoiu reached 再过 hold 时间。哪个先到就先对账。neighsyncd 还要先等 NEIGH_RESTORE_TABLE|Flags restored=true（最多 180 s）。" });
  }

  // 17 RECONCILE
  {
    const s = k.content("PART C  ·  05  ·  RECONCILE", "对账：旧数据和新学到的数据比一遍");
    k.table(s, [
      ["情况", "动作", "syslog 关键字"],
      ["旧有，新没有", "从 APPL_DB 删除", "deleting stale entry"],
      ["旧有，新是 DEL", "从 APPL_DB 删除", "deleting entry"],
      ["两边都有，字段不同", "用新值覆盖", "updating entry"],
      ["两边都有，字段相同", "不动（INFO 级别）", "no changes needed"],
      ["新有 SET，旧没有", "写入 APPL_DB", "introducing new entry"],
      ["新有 DEL，旧没有", "忽略", "discarding non-existing entry"],
    ], { x: 0.55, y: 1.45, w: 5.3, colW: [1.6, 1.4, 2.3], rowH: 0.36, fontSize: 9, monoCols: [2], firstColAccent: true });
    k.code(s, { x: 6.0, y: 1.45, w: 3.45, h: 2.55, size: 7.5, file: "warmRestartHelper.cpp · reconcile()", src: `
for (auto &restoredElem :
     context.restorationVector) {
  auto iter = context.refreshMap
               .find(restoredKey);
  if (iter == refreshMap.end()) {
    // deleting stale entry
    syncTable->del(restoredKey);
    continue; }
  ...
  if (compareAllFV(restoredFV,
                   refreshedFV))
    // updating entry ...` });
    k.punch(s, { x: 6.0, y: 4.1, w: 3.45, h: 0.95, label: "效果", size: 11, text: "orchagent 只会看到真正变化的路由" });
    s.addText("restorationVector 是启动时从 APPL_DB 读回的旧数据，refreshMap 是 warm 期间新收到的数据（routesync 把它们先缓存起来，不直接写 DB）。", { x: 0.55, y: 4.1, w: 5.3, h: 0.95, fontFace: B, fontSize: 9.5, color: C.body, margin: 0, valign: "top" });
  }

  // 18 DIVIDER D
  k.divider("div_hands.jpg", "PART D  ·  LAB", "Lab：单服务 warm", "leaf4 上分别 warm restart bgp 和 swss");

  // 19 LAB SETUP
  {
    const s = k.content("PART D  ·  01  ·  SETUP", "vs 上没有 systemd，要手工模拟 restart 流程");
    k.table(s, [
      ["步骤", "真机 SONiC", "docker-sonic-vs（本次做法）"],
      ["打开开关", "config warm_restart enable bgp", "同左（STATE_DB 写 enable true）"],
      ["设置定时器", "config warm_restart bgp_timer 30", "同左（CONFIG_DB WARM_RESTART|bgp）"],
      ["停 bgp", "systemctl restart bgp（bgp.sh 里 pkill -9）", "pkill -9 zebra; pkill -9 bgpd"],
      ["起 bgp", "容器启动，bgpcfgd 渲染配置", "supervisorctl start zebra / bgpd，再用 vtysh 补配置"],
      ["停 swss", "docker kill swss", "orchagent_restart_check 后 pkill -9"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.2, 3.5, 4.2], rowH: 0.38, fontSize: 9, monoCols: [1, 2], firstColAccent: true });
    k.code(s, { x: 0.55, y: 3.85, w: 4.4, h: 1.2, size: 7.5, file: "lab：leaf4 基线（04:43，写操作之前）", src: `
4 个 BGP peer [[Established]]，PfxRcd 7
APPL ROUTE_TABLE 16，ASIC ROUTE_ENTRY 25
WARM_RESTART_ENABLE_TABLE：[[无]]
WARM_RESTART_TABLE：restore_count 全是 0` });
    k.strip(s, { x: 5.1, y: 3.85, w: 4.35, h: 1.2, size: 9, stack: true, label: "vs 的两个坑", text: "bgpd 没有配置文件，重启后是空的，\n需要重新执行 lab 的 vtysh 配置脚本。\nneighsyncd 会等 NEIGH_RESTORE_TABLE，\n所以要先跑 restore_neighbors。" });
  }

  // 20 CASE A1
  {
    const s = k.content("PART D  ·  02  ·  CASE A1", "Case A1：bgp warm restart，fpmsyncd 全程实录");
    k.code(s, { x: 0.55, y: 1.45, w: 5.9, h: 3.6, size: 7.5, file: "lab：leaf4 syslog（fpmsyncd，12-08）", src: `
04:43:23.258  pkill -9 zebra; pkill -9 bgpd
04:43:23.284  fpmsyncd Connection lost, reconnecting...
04:43:29.825  fpmsyncd Connected!
04:43:29.826  checkWarmStart: bgp doing warm start, [[restore count 1]]
04:43:29.827  bgp warm start state changed to [[initialized]]
04:43:29.827  getWarmStartTimer: ... app: bgp, value: [[30]]
04:43:29.831  Warm-Restart: Received [[16 records]] from AppDB
04:43:29.831  bgp warm start state changed to [[restored]]
04:43:29.831  Warm-Restart timer started.
04:43:59.832  Warm-Restart timer expired.
04:43:59.832  reconciliation: discarding non-existing
              entry 0.0.0.0/0      // 还有 4 条同类，略
04:43:59.833  bgp warm start state changed to [[reconciled]]` });
    k.table(s, [
      ["时间", "APPL", "ASIC", "kernel", "Est"],
      ["43:22", "16", "25", "10", "4"],
      ["43:24", "16", "25", "10", "0"],
      ["43:32", "16", "25", "0", "0"],
      ["43:33", "16", "25", "0", "4"],
      ["43:35", "16", "25", "10", "4"],
      ["44:00", "16", "25", "10", "4"],
    ], { x: 6.6, y: 1.45, w: 2.85, colW: [0.65, 0.5, 0.5, 0.65, 0.55], rowH: 0.3, fontSize: 8.5, monoCols: [0, 1, 2, 3, 4] });
    k.strip(s, { x: 6.6, y: 3.65, w: 2.85, h: 1.4, size: 9, text: "APPL_DB 和 ASIC_DB 的路由数\n全程没变。新增的 sairedis.rec\n是 0 行，芯片一次也没被写过。" });
  }

  // 21 CASE A1 vs A2
  {
    const s = k.content("PART D  ·  03  ·  GR MODE", "同样的 warm restart，GR 模式决定邻居怎么做");
    k.table(s, [
      ["", "A1：leaf4 GR = Helper（lab 默认）", "A2：leaf4 开启 bgp graceful-restart"],
      ["leaf4 能力", "Global BGP GR Mode : Helper", "Global BGP GR Mode : Restart"],
      ["spine1 上 192.168.4.0/24", bad("04:43:24–33 Network not in table"), ok("一直保留，stale=2（45:52–46:01）")],
      ["host1 ping host7", "丢包约 10.6 s（23.8–34.6）", "丢包约 7.5 s（55.3–02.8）"],
      ["leaf4 APPL / ASIC", "16 / 25 不变", "16 / 25 不变"],
      ["新 sairedis.rec", "0 行", "0 行"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.0, 3.45, 3.45], rowH: 0.4, fontSize: 9, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.0, w: 5.6, h: 1.05, size: 9, stack: true, label: "A2 为什么还丢包（推断，未逐条验证）", text: "vs 的数据面就是 Linux 内核。zebra 启动时会清理上一次留下的 proto bgp 内核路由，邻居虽然保留了路由，leaf4 回程却暂时没有路。真机的转发表在 ASIC 里，不受这一步影响。" });
    k.punch(s, { x: 6.3, y: 4.0, w: 3.15, h: 1.05, label: "SONiC 默认", size: 10, italic: false, text: "bgpd.main.conf.j2 只对 ToRRouter 打开 graceful-restart 和 preserve-fw-state" });
  }

  // 22 CASE B
  {
    const s = k.content("PART D  ·  04  ·  CASE B", "Case B：swss warm restart，冻结到 bake 都正常");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "lab：leaf4 syslog + sairedis.rec（12-08 04:48）", src: `
45.237  orchagent_restart_check -w 2000 -r 5
45.251  warmRestartCheck: Restart check result: [[READY]]
45.260  Orchagent is frozen for warm restart!
45.298  pkill -9 orchagent portsyncd neighsyncd
46.949  start restore_neighbors portsyncd orchagent ...
48.492  portsyncd doing warm start, restore count 1
51.194  orchagent doing warm start, restore count 1
51.211  sairedis.rec  |a|[[INIT_VIEW]]
51.213  syncd switched to INIT VIEW mode,
        all op will be saved to TEMP view
51.822  orchagent warm start state changed to initialized
51.878  bake: Add warm input: ROUTE_TABLE, 16
53.380  sairedis.rec  |a|[[APPLY_VIEW]]` });
    k.rows(s, [
      ["ASIC_DB 键数 1536 → 3059", "INIT_VIEW 后 TEMP view 和 current 并存，键数接近翻倍"],
      ["BGP 不受影响", "4 个 peer 一直 Established，swss 重启不碰 bgp 容器"],
      ["host1 ping 0% 丢包", "04:48:40–49:40 共 300 个包全收到"],
    ], { x: 6.3, y: 1.45, w: 3.15, rowH: 1.1, gap: 0.15, titleSize: 10, bodySize: 8.5 });
  }

  // 23 CASE B FAILURE
  {
    const s = k.content("PART D  ·  05  ·  CASE B FAIL", "Case B：APPLY_VIEW 在 vs 上失败，以及恢复");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.6, size: 7.5, file: "lab：leaf4 syslog ERR（04:48:53）", src: `
syncd:     applyView: apply took 0.101218 sec
syncd:     vs_create_hostif_tap_interface: ifup failed on [[vEthernet24]]
syncd:     executeOperationsOnAsic: Error while executing asic operations, [[ASIC is in inconsistent state]]:
           ... create, key: SAI_OBJECT_TYPE_HOSTIF:oid:0xd00000000061b, status: SAI_STATUS_FAILURE
syncd:     run: Runtime error: ... - entering [[shutdown-wait mode]]
orchagent: syncd_apply_view: Failed to notify syncd APPLY_VIEW -1
orchagent: on_switch_shutdown_request: Syncd stopped       // orchagent 退出，state 停在 restored` });
    await k.card(s, { x: 0.55, y: 3.25, w: 4.375, h: 1.8, ic: "LuTriangleAlert", title: "根因：vs 的历史包袱", titleSize: 12, bodySize: 9, body: "leaf4 上 26 个没接线的端口在启动时就建 HOSTIF 失败，所以 current view 里没有它们。temp view 里有，于是 APPLY_VIEW 要补建，补建又失败。\n启示：warm 的前提是 current view 和真实硬件一致，启动时的旧错误会在 warm 时爆出来。" });
    await k.card(s, { x: 5.075, y: 3.25, w: 4.375, h: 1.8, ic: "LuRotateCcw", title: "恢复：冷重启 swss", titleSize: 12, bodySize: 9, body: "删除 warm 标志，按 swss.sh 冷启动逻辑清空 APPL/ASIC 等库，按 start.sh 顺序重新拉起进程。约 40 秒后 4 个 peer 恢复，路由回到 16 / 25。\nWARM_RESTART_TABLE 改回基线，NEIGH_RESTORE_TABLE 删除，host1 ping host7 恢复。" });
  }

  // 24 DIVIDER E
  k.divider("div_adv.jpg", "PART E  ·  TROUBLESHOOT", "故障与速查", "卡在哪个状态，就去看哪一层");

  // 25 FAILURES
  {
    const s = k.content("PART E  ·  01  ·  FAILURES", "典型失败：现象、去哪看、常见原因");
    k.table(s, [
      ["现象", "先看哪里", "常见原因"],
      ["fast-reboot 直接退出", "脚本退出码 $?", "warm 标志残留、磁盘满、DB 校验失败"],
      ["退出码 10", "syslog 里的 warmRestartCheck", "orchagent 有待办任务，返回 NOT_READY"],
      ["orchagent 停在 restored", "syslog ERR、sairedis.rec 的 |a|", "APPLY_VIEW 失败（本次 Case B）"],
      ["fall back to cold start", "WARM_RESTART_TABLE restore_count", "STATE_DB 被清掉，restore_count 缺失"],
      ["neighsyncd 迟迟不 reconciled", "NEIGH_RESTORE_TABLE|Flags", "restore_neighbors 没跑完（最多等 180 s）"],
      ["对端把路由撤了", "show bgp neighbors ... graceful-restart", "本端没开 GR Restart，只有 Helper"],
      ["warm 后路由少了", "fpmsyncd 的 reconcile 日志", "定时器太短，BGP 还没学完就对账"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.3, 3.1, 3.5], rowH: 0.42, fontSize: 9, monoCols: [1], firstColAccent: true });
  }

  // 26 CHEAT SHEET
  {
    const s = k.content("PART E  ·  02  ·  CHEAT SHEET", "命令速查");
    k.code(s, { x: 0.55, y: 1.45, w: 4.4, h: 3.6, size: 7.5, file: "开关与定时器", src: `
# 单服务 warm 开关（STATE_DB）
config warm_restart enable bgp
config warm_restart disable bgp
redis-cli -n 6 keys 'WARM_RESTART_ENABLE_TABLE*'

# 定时器（CONFIG_DB WARM_RESTART|<docker>）
config warm_restart bgp_timer 30
config warm_restart neighsyncd_timer 10
config warm_restart teamsyncd_timer 70
redis-cli -n 4 hgetall 'WARM_RESTART|bgp'

# 冻结检查（不真冻结加 -n）
docker exec swss orchagent_restart_check -n` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 3.6, size: 7.5, file: "观察与定位", src: `
# 各进程状态
show warm_restart state
redis-cli -n 6 hgetall \\
  'WARM_RESTART_TABLE|orchagent'

# 关键日志
grep -E 'warm start|Add warm input|\\
  reconcil|APPLY_VIEW' /var/log/syslog
grep '|a|' /var/log/swss/sairedis.rec

# BGP GR
vtysh -c 'show bgp neighbors <ip>
           graceful-restart'` });
  }

  // 27 TAKEAWAYS
  k.takeaways([
    ["一个脚本三种模式", "warm-reboot 是 fast-reboot 的链接，按文件名决定行为"],
    ["三份状态", "dump.rdb、ASIC 硬件表、邻居的 GR stale 路由，缺一不可"],
    ["先冻结再停", "orchagent_restart_check 返回 READY 之后，才算正式开始"],
    ["回放加对比", "bake() 回放 APPL_DB，APPLY_VIEW 让 ASIC 操作数尽量为 0"],
    ["看状态找层", "WARM_RESTART_TABLE 停在哪个 state，问题就在哪一步"],
  ]);

  // 28 Q&A
  k.qa("cover_warm.jpg", "下一讲", "12 ACL", "ACL 表和规则怎么从 CONFIG_DB 落到 ASIC，以及 AclOrch 的实现。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
