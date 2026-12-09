const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "06-Cfgmgr-Training.pptx");
const k = createKit({ title: "cfgmgr Training", foot: "cfgmgr  —  Training" });
const { pres } = k;
const ZW = "\u200B";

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

const note = (s, text, y = 4.8) =>
  s.addText(text, { x: 0.55, y, w: 8.9, h: 0.25, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0 });

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_cfgmgr.jpg", eyebrow: "SONiC TRAINING  ·  DEEP DIVE 06", title: "cfgmgr", sub: "CONFIG_DB 与 APPL_DB 之间的翻译层",
    quote: [br("orchagent 只管芯片，"), t("内核这一半", { bold: true, color: C.tealL }), t("交给各个 mgrd。")],
    tags: "portmgrd  ·  intfmgrd  ·  vlanmgrd  ·  teammgrd  ·  STATE_DB 就绪检查  ·  重试",
    note: "所有 lab 案例均在 SONiC Lab leaf2 上实际执行（2026-12-08），执行后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "为什么要翻译层", "两个方向\nAPPL 里多出的字段", "P4 – P6", "LuArrowLeftRight"],
    ["B", "mgrd 家族", "15 个守护进程的分工\n与启动顺序", "P8 – P10", "LuBoxes"],
    ["C", "共同骨架", "主循环、重试\nshell 命令、就绪检查", "P12 – P15", "LuBlocks"],
    ["D", "代码走读", "vlanmgrd、intfmgrd\n两个等待案例", "P17 – P21", "LuFileCode"],
    ["E", "一致性与排障", "内核漂移、典型问题\n练习与速查", "P23 – P26", "LuWrench"],
  ], "上一讲看了 PortsOrch；这一讲往上走一层，看 APPL_DB 的数据从哪里来。", 2);

  // 3 DIVIDER A
  k.divider("div_pipe.jpg", "PART A  ·  WHY", "为什么要翻译层", "CONFIG_DB 写的是意图，orchagent 要的是可执行的指令");

  // 4 TWO HALVES
  {
    const s = k.content("PART A  ·  01  ·  BIG PICTURE", "两条腿走路：芯片一半，内核一半");
    node(s, 0.55, 2.45, 1.6, 0.7, "CONFIG_DB", "db");
    node(s, 2.55, 2.45, 1.6, 0.7, "*mgrd", "orch");
    node(s, 4.7, 1.5, 2.1, 0.7, "Linux 内核\nnetdev · bridge · team", null);
    node(s, 7.25, 1.5, 2.2, 0.7, "STATE_DB\nstate ok", "db");
    node(s, 4.7, 3.4, 2.1, 0.7, "APPL_DB", "db");
    node(s, 7.25, 3.4, 2.2, 0.7, "orchagent\nSAI / ASIC", "orch");
    k.arrow(s, 2.17, 2.8, 2.52, 2.8);
    k.arrow(s, 4.17, 2.6, 4.67, 1.95);
    k.arrow(s, 4.17, 3.0, 4.67, 3.65);
    k.arrow(s, 6.82, 1.85, 7.22, 1.85);
    k.arrow(s, 6.82, 3.75, 7.22, 3.75);
    k.line(s, 8.35, 2.22, 8.35, 2.8, C.tealD, 1.25, "dash");
    k.arrow(s, 8.35, 2.8, 4.19, 2.8, C.tealD, 1.25, "dash");
    s.addText("ip / bridge / teamd 命令", { x: 2.55, y: 1.85, w: 2.0, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, margin: 0 });
    s.addText("ProducerStateTable", { x: 2.55, y: 3.55, w: 2.0, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, margin: 0 });
    s.addText("*syncd 写", { x: 6.82, y: 1.5, w: 0.5, h: 0.25, fontFace: B, fontSize: 8, italic: true, color: C.tealD, margin: 0 });
    s.addText("就绪检查：mgrd 读 STATE_DB", { x: 5.0, y: 2.52, w: 3.2, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, margin: 0 });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 10, text: [
      t("orchagent 不执行 ip / bridge / teamd 命令。", { bold: true }),
      t("VLAN 接口、PortChannel、接口 IP 这些内核对象都由 mgrd 创建；mgrd 再把 orchagent 需要的内容写进 APPL_DB。"),
    ] });
  }

  // 5 WHAT IS ADDED
  {
    const s = k.content("PART A  ·  02  ·  TRANSLATION", "APPL_DB 比 CONFIG_DB 多了什么");
    k.table(s, [
      ["对象", "CONFIG_DB（输入）", "APPL_DB（mgrd 写出，lab 实测）", "谁写的"],
      ["Vlan300", "VLAN|Vlan300", "VLAN_TABLE:Vlan300  admin_status up、mtu 9100、mac 6e:24:…、host_ifname 空", "vlanmgrd"],
      ["Vlan300 接口", "VLAN_INTERFACE|Vlan300", "INTF_TABLE:Vlan300  NULL、mac_addr 00:00:00:00:00:00", "intfmgrd"],
      ["接口 IP", "VLAN_INTERFACE|Vlan300|10.99.0.1/24", "INTF_TABLE:Vlan300:10.99.0.1/24  scope global、family IPv4", "intfmgrd"],
      ["VLAN 成员", "VLAN_MEMBER|Vlan300|Ethernet24", "VLAN_MEMBER_TABLE:Vlan300:Ethernet24  tagging_mode untagged", "vlanmgrd"],
      ["PortChannel99", "PORTCHANNEL|PortChannel99", "LAG_TABLE:PortChannel99  admin_status up、oper_status down、mtu 9100", "teammgrd + teamsyncd"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.15, 2.6, 3.85, 1.3], rowH: 0.48, fontSize: 8, firstColAccent: true, monoCols: [1, 2] });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9.5, text: [
      t("三类加工：", { bold: true }), t("补默认值（mtu 9100、admin up）；改键格式（"), mono("|"), t(" 变 "), mono(":"),
      t("）；合并多个来源（LAG 的 oper_status 来自 teamsyncd）。"),
    ] });
  }

  // 6 TWO DIRECTIONS
  {
    const s = k.content("PART A  ·  03  ·  DIRECTIONS", "两个方向：mgrd 往下写，syncd 往上报");
    k.table(s, [
      ["方向", "进程", "输入", "输出"],
      ["配置下行", "portmgrd、intfmgrd、vlanmgrd、teammgrd 等", "CONFIG_DB", "内核命令 + APPL_DB + STATE_DB"],
      ["状态上行", "portsyncd", "内核 netlink", "STATE PORT_TABLE（state ok）"],
      ["状态上行", "teamsyncd", "teamd（libteam）", "APPL LAG_TABLE / LAG_MEMBER_TABLE、STATE LAG_TABLE"],
      ["状态上行", "neighsyncd", "内核邻居表", "APPL NEIGH_TABLE"],
      ["状态上行", "fpmsyncd", "FRR zebra（FPM）", "APPL ROUTE_TABLE"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.0, 3.0, 1.75, 3.15], rowH: 0.4, fontSize: 8.5, firstColAccent: true });
    k.punch(s, { x: 0.55, y: 4.05, w: 4.35, h: 1.0, label: "LEAF2  PS", size: 11, italic: false, text: "同时运行 13 个 mgrd 和 6 个 syncd 进程" });
    mini(s, { x: 5.05, y: 4.05, w: 4.4, h: 1.0, title: "nbrmgrd 是个例外", body: "它订阅 APPL NEIGH_RESOLVE_TABLE，替 orchagent 去内核触发邻居解析，结果再由 neighsyncd 回写。" });
  }

  // 7 DIVIDER B
  k.divider("div_arch.jpg", "PART B  ·  FAMILY", "mgrd 家族", "15 个守护进程，各管一摊");

  // 8 FAMILY 1
  {
    const s = k.content("PART B  ·  01  ·  CORE", "核心 7 个：端口、接口、VLAN、LAG 等");
    k.table(s, [
      ["进程", "订阅的 CONFIG_DB 表", "主要动作", "写出"],
      ["portmgrd", "PORT、SEND_TO_INGRESS_PORT", "ip link set mtu / up / down", "APPL PORT_TABLE"],
      ["intfmgrd", "INTERFACE、PORTCHANNEL_INTERFACE、VLAN_INTERFACE、LOOPBACK_INTERFACE、VLAN_SUB_INTERFACE 等", "ip address add / del、子接口、VRF 绑定", "APPL INTF_TABLE、STATE INTERFACE_TABLE"],
      ["vlanmgrd", "VLAN、VLAN_MEMBER", "bridge vlan、ip link add VlanN", "APPL / STATE 的 VLAN 与 VLAN_MEMBER 表"],
      ["teammgrd", "PORTCHANNEL、PORTCHANNEL_MEMBER", "启停 teamd、teamdctl port add / remove", "APPL LAG_TABLE（admin、mtu）、PORT_TABLE"],
      ["nbrmgrd", "NEIGH；另读 APPL NEIGH_RESOLVE_TABLE", "通过 netlink 写内核邻居，IPv6 用 ndisc6", "内核邻居表"],
      ["vrfmgrd", "VRF、VNET、VXLAN_EVPN_NVO、MGMT_VRF_CONFIG", "创建 vrf 类型 netdev", "APPL VRF_TABLE / VNET_TABLE、STATE VRF_TABLE"],
      ["buffermgrd", "PORT、CABLE_LENGTH、BUFFER_* 等", "按线长和速率选 buffer profile", "APPL BUFFER_* 表"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.05, 3.1, 2.45, 2.3], rowH: 0.4, fontSize: 8, firstColAccent: true, monoCols: [0] });
    note(s, "表名取自各 *mgrd.cpp 的 main；leaf2 上这 7 个都在运行。", 4.85);
  }

  // 9 FAMILY 2
  {
    const s = k.content("PART B  ·  02  ·  FEATURES", "特性类 8 个：隧道、采样、NAT、CoPP 等");
    k.table(s, [
      ["进程", "订阅的 CONFIG_DB 表", "主要动作", "写出"],
      ["vxlanmgrd", "VNET、VXLAN_TUNNEL、VXLAN_TUNNEL_MAP、VXLAN_EVPN_NVO", "创建 vxlan netdev", "APPL VXLAN_TUNNEL / _MAP 表"],
      ["tunnelmgrd", "TUNNEL、LOOPBACK_INTERFACE；另读 APPL TUNNEL_ROUTE_TABLE", "隧道相关内核路由", "APPL TUNNEL_DECAP / _TERM 表"],
      ["sflowmgrd", "SFLOW、SFLOW_SESSION、PORT", "汇总采样配置", "APPL SFLOW / SFLOW_SESSION 表"],
      ["natmgrd", "STATIC_NAT、NAT_POOL、NAT_BINDINGS 等", "iptables nat 规则", "APPL NAT / NAPT 系列表"],
      ["coppmgrd", "COPP_TRAP、COPP_GROUP、FEATURE", "按特性开关合并 trap 配置", "APPL COPP_TABLE"],
      ["fabricmgrd", "FABRIC_MONITOR_DATA、FABRIC_MONITOR_PORT", "透传", "APPL FABRIC_MONITOR 表"],
      ["macsecmgrd", "MACSEC_PROFILE、PORT", "管理 wpa_supplicant", "（leaf2 未运行）"],
      ["stpmgrd", "STP、STP_VLAN、STP_PORT、STP_MST 等", "STP 配置", "（leaf2 未运行）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.05, 3.6, 2.15, 2.1], rowH: 0.38, fontSize: 8, firstColAccent: true, monoCols: [0] });
    note(s, "本页内容取自源码，未在 lab 中逐一验证；leaf2 运行了前 6 个。", 4.85);
  }

  // 10 STARTUP ORDER
  {
    const s = k.content("PART B  ·  03  ·  LAB", "Lab：启动顺序靠不住");
    k.code(s, { x: 0.55, y: 1.45, w: 4.2, h: 3.0, size: 7.5, file: "leaf2$ grep priority supervisord.conf（节选）", src: `
[program:portsyncd]    priority=5
[program:orchagent]    priority=6
[program:coppmgrd]     priority=7
[program:neighsyncd]   priority=8
[program:teamsyncd]    priority=9
[[[program:vlanmgrd]]]     priority=10
[[[program:intfmgrd]]]     priority=11
[[[program:portmgrd]]]     priority=12
[program:teammgrd]     priority=12
[program:vrfmgrd]      priority=18
[program:nbrmgrd]      priority=20
[program:vxlanmgrd]    priority=21` });
    k.table(s, [
      ["进程", "priority", "实际启动（11-30 syslog）"],
      ["vlanmgrd", "10", "03:32:54.480"],
      ["intfmgrd", "11", "03:32:52.045"],
      ["portmgrd", "12", "03:32:49.408"],
    ], { x: 4.9, y: 1.45, w: 4.55, colW: [1.25, 0.9, 2.4], rowH: 0.36, fontSize: 9, firstColAccent: true, monoCols: [0, 1, 2] });
    k.punch(s, { x: 4.9, y: 3.1, w: 4.55, h: 1.35, label: "结论", size: 11, italic: false, text: "leaf2 上三者实际的启动先后与 priority 正好相反。不能指望启动顺序，所以每个 mgrd 都自己检查 STATE_DB。" });
    note(s, "时间取自 syslog 中的 --- Starting xxx --- 日志。", 4.6);
  }

  // 11 DIVIDER C
  k.divider("div_core.jpg", "PART C  ·  SKELETON", "共同骨架", "每个 mgrd 都长得差不多");

  // 12 MAIN LOOP
  {
    const s = k.content("PART C  ·  01  ·  MAIN LOOP", "主循环：select 加 1 秒兜底重试");
    k.code(s, { x: 0.55, y: 1.45, w: 5.3, h: 3.6, size: 7.5, file: "vlanmgrd.cpp · main", src: `
VlanMgr vlanmgr(&cfgDb, &appDb, &stateDb,
                cfg_vlan_tables, state_vlan_tables);
std::vector<Orch *> cfgOrchList = {&vlanmgr};
swss::Select s;
for (Orch *o : cfgOrchList)
    s.addSelectables(o->getSelectables());
while (true)
{
    ret = s.select(&sel, [[SELECT_TIMEOUT]]);   // 1000 ms
    if (ret == Select::TIMEOUT)
    {
        [[vlanmgr.doTask();]]       // 重试全部挂起任务
        continue;
    }
    auto *c = (Executor *)sel;
    c->execute();                  // 有新数据
}
...
catch(const std::exception &e)
    SWSS_LOG_ERROR("Runtime error: %s", e.what());
return -1;` });
    k.rows(s, [
      ["Orch 子类", "VlanMgr 继承 Orch，表的变化进入 m_toSync，由 doTask(Consumer&) 处理"],
      ["1 秒兜底", "select 超时就调用一次 doTask()，挂起的任务会被重新处理"],
      ["异常即退出", "命令失败抛出的异常被 main 捕获，打印 Runtime error 后返回 -1"],
      ["同一个模板", "15 个 *mgrd.cpp 的 main 都是这个结构"],
    ], { x: 6.0, y: 1.45, w: 3.45, rowH: 0.82, gap: 0.09, hot: [1], titleSize: 10.5, bodySize: 9 });
  }

  // 13 TASK OUTCOMES
  {
    const s = k.content("PART C  ·  02  ·  RETRY", "任务的三种结局：删除、保留、改写后保留");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.85, size: 7.5, file: "portmgr.cpp · PortMgr::doTask", src: `
if (!portOk)
{
    SWSS_LOG_INFO("Port %s is not ready, pending...", alias.c_str());
    /* Retry setting these params after the netdev is created */
    field_values.clear();
    field_values.emplace_back("mtu", mtu);
    field_values.emplace_back("admin_status", admin_status);
    [[it->second = KeyOpFieldsValuesTuple{alias, SET_COMMAND, field_values};]]
    [[it++;]]
    continue;
}` });
    k.table(s, [
      ["写法", "含义", "例子"],
      ["it = consumer.m_toSync.erase(it)", "处理完成，成功或放弃都一样", "VLAN 创建成功；tagging_mode 非法时报错后也删除"],
      ["it++; continue", "原样保留，下一轮再试", "intfmgrd 接口没就绪；vlanmgrd 成员端口没就绪"],
      ["改写 it->second 后 it++", "保留，但换成新内容", "portmgrd 等 netdev 时只留下 mtu 和 admin_status"],
    ], { x: 0.55, y: 3.45, w: 8.9, colW: [2.8, 2.6, 3.5], rowH: 0.36, fontSize: 8.5, monoCols: [0] });
  }

  // 14 SHELL
  {
    const s = k.content("PART C  ·  03  ·  SHELL", "shell 命令：拼字符串、加引号、看返回码");
    k.code(s, { x: 0.55, y: 1.45, w: 4.55, h: 2.75, size: 7.5, file: "shellcmd.h", src: `
${ZW}#define IP_CMD          "/sbin/ip"
${ZW}#define BRIDGE_CMD      "/sbin/bridge"
${ZW}#define TEAMD_CMD       "/usr/bin/teamd"
${ZW}#define TEAMDCTL_CMD    "/usr/bin/teamdctl"
${ZW}#define IPTABLES_CMD    "/sbin/iptables"

${ZW}#define [[EXEC_WITH_ERROR_THROW]](cmd, res)   ({ \\
    int ret = swss::exec(cmd, res);          \\
    if (ret != 0)                            \\
    {                                        \\
        [[throw runtime_error(cmd + " : " + res);]] \\
    }                                        \\
})` });
    k.code(s, { x: 5.25, y: 1.45, w: 4.2, h: 1.3, size: 7.5, file: "vlanmgr.cpp · addHostVlan（源码注释）", src: `
/bin/bash -c "/sbin/bridge vlan add
  vid {{vlan_id}} dev Bridge self &&
  /sbin/ip link add link Bridge up
  name Vlan{{vlan_id}} ... type vlan id ..."` });
    k.code(s, { x: 5.25, y: 2.9, w: 4.2, h: 1.3, size: 7.5, file: "leaf2 syslog · intfmgrd（DEBUG）", src: `
exec: /sbin/ip address [["add"]] [["10.99.0.1/24"]]
  broadcast "10.99.0.255" dev [["Vlan300"]]
  :  : Exited with rc=0
exec: sysctl -w net.mpls.conf.Vlan300.input=0
  :  : Exited with rc=1` });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, text: [
      t("shellquote", { bold: true }), t(" 给参数加双引号并转义特殊字符，所以日志里的参数都带引号。不是所有命令都会抛异常：上面 sysctl 那条 rc=1 只留下 DEBUG 日志，流程照常继续。"),
    ] });
  }

  // 15 READINESS
  {
    const s = k.content("PART C  ·  04  ·  READINESS", "就绪信号：谁写 state ok，谁在等");
    k.table(s, [
      ["STATE_DB 表", "谁写", "谁在等"],
      ["PORT_TABLE", "portsyncd（netdev 出现后）", "portmgrd、vlanmgrd（成员）、teammgrd、intfmgrd"],
      ["LAG_TABLE", "teamsyncd", "vlanmgrd（成员是 LAG 时）、intfmgrd"],
      ["VLAN_TABLE", "vlanmgrd", "vlanmgrd 自己（成员要等 VLAN）、intfmgrd"],
      ["VRF_TABLE", "vrfmgrd", "intfmgrd（VRF 与 Vnet 接口）"],
      ["INTERFACE_TABLE", "intfmgrd", "intfmgrd 自己（IP 要等接口处理完）"],
    ], { x: 0.55, y: 1.45, w: 5.5, colW: [1.35, 1.65, 2.5], rowH: 0.45, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 6.2, y: 1.45, w: 3.25, h: 2.7, size: 7.5, file: "intfmgr.cpp · isIntfStateOk", src: `
if (!alias.compare(0,
        strlen(VLAN_PREFIX),
        VLAN_PREFIX))
{
    if ([[m_stateVlanTable.get]](
            alias, temp))
    {
        return true;
    }
}
else if (... LAG_PREFIX ...)
...
else if (... LOOPBACK_PREFIX)
    return true;   // 不用等` });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, text: [
      t("STATE_DB 是 mgrd 之间的「信号灯」。", { bold: true }),
      t("它们互不调用，只看对方写没写 state ok。检查不通过就返回 false，任务留在 m_toSync 里等下一轮。"),
    ] });
  }

  // 16 DIVIDER D
  k.divider("div_loop.jpg", "PART D  ·  WALKTHROUGH", "代码走读", "vlanmgrd 与 intfmgrd，加上两个真实的等待案例");

  // 17 VLAN TASK
  {
    const s = k.content("PART D  ·  01  ·  vlanmgrd", "vlanmgrd：建 VLAN 的四步");
    k.code(s, { x: 0.55, y: 1.45, w: 5.0, h: 3.6, size: 7.5, file: "vlanmgr.cpp · VlanMgr::doVlanTask（节选）", src: `
/* Add host VLAN when it has not been created. */
if (m_vlans.find(key) == m_vlans.end())
{
    [[addHostVlan(vlan_id);]]           // 1 内核建 VlanN
}
...                                 // 2 admin_status、mac 下内核
/* fvVector should not be empty */
if (fvVector.empty())
{
    FieldValueTuple a("admin_status",  "up");
    fvVector.push_back(a);
}
FieldValueTuple m("mtu", mtu);      // 默认 DEFAULT_MTU_STR
...                                 // mac、host_ifname
[[m_appVlanTableProducer.set(key, fvVector);]]   // 3 APPL
m_vlans.insert(key);
...
FieldValueTuple s("state", "ok");
[[m_stateVlanTable.set(key, fvVector);]]        // 4 STATE` });
    k.code(s, { x: 5.7, y: 1.45, w: 3.75, h: 2.4, size: 7.5, file: "leaf2  04:43:23", src: `
swss.rec:
VLAN_TABLE:Vlan300|SET
  |admin_status:up|mtu:9100
  |mac:6e:24:9b:4f:a5:5d
  |host_ifname:
$ ip addr show Vlan300
43: Vlan300@Bridge: <...,UP,LOWER_UP>
    mtu 9100 ... state UP
STATE VLAN_TABLE|Vlan300: state ok` });
    mini(s, { x: 5.7, y: 4.0, w: 3.75, h: 1.05, title: "默认值来自代码", body: "没配置时，admin_status 填 up，mtu 填 9100，host_ifname 留空" });
  }

  // 18 VLAN MEMBER
  {
    const s = k.content("PART D  ·  02  ·  vlanmgrd", "vlanmgrd：成员要等两个 state ok");
    k.code(s, { x: 0.55, y: 1.45, w: 5.75, h: 3.6, size: 7.5, file: "vlanmgr.cpp · VlanMgr::doVlanMemberTask（节选）", src: `
if (isVlanMemberStateOk(kfvKey(t)))       // 已经做过
{
    ...
    it = consumer.m_toSync.erase(it);
    continue;
}
/* Don't proceed if member port/lag is not ready yet */
if (![[isMemberStateOk]](port_alias) || ![[isVlanStateOk]](vlan_alias))
{
    SWSS_LOG_DEBUG("%s not ready, delaying", kfvKey(t).c_str());
    it++;
    continue;
}
if ([[addHostVlanMember]](vlan_id, port_alias, tagging_mode))
{
    m_appVlanMemberTableProducer.set(key, kfvFieldsValues(t));
    m_stateVlanMemberTable.set(kfvKey(t), fvVector);   // state ok
}
else
    { ...; it++; continue; }              // netdev 未就绪` });
    k.code(s, { x: 6.45, y: 1.45, w: 3.0, h: 1.75, size: 7.5, file: "leaf2  04:43:28", src: `
$ bridge vlan show
port        vlan-id
Ethernet24  300 PVID
            Egress Untagged
$ ip link show Ethernet24
... master Bridge` });
    mini(s, { x: 6.45, y: 3.35, w: 3.0, h: 1.7, title: "addHostVlanMember", size: 8.5, body: "一条 bash 依次执行三步：\nip link set Ethernet24 master Bridge\nbridge vlan del vid 1 dev Ethernet24\nbridge vlan add vid 300 dev Ethernet24\n  pvid untagged" });
  }

  // 19 INTF ADDR
  {
    const s = k.content("PART D  ·  03  ·  intfmgrd", "intfmgrd：IP 要过两道检查");
    k.code(s, { x: 0.55, y: 1.45, w: 5.75, h: 2.75, size: 7.5, file: "intfmgr.cpp · IntfMgr::doIntfAddrTask（节选）", src: `
if (op == SET_COMMAND)
{
    /* Don't proceed if port/LAG/VLAN/subport and intfGeneral
     * is not ready yet. ... checked periodically and retried. */
    if (![[isIntfStateOk]](alias) || ![[isIntfCreated]](alias))
    {
        SWSS_LOG_DEBUG("Interface is not ready, skipping %s", ...);
        return false;                       // 调用方 it++
    }
    [[setIntfIp(alias, "add", ip_prefix);]]     // ip address add
    FieldValueTuple s("scope", "global");
    ...
    [[m_appIntfTableProducer.set(appKey, fvVector);]]
    m_stateIntfTable.hset(<接口>|<IP>, "state", "ok");
}` });
    k.table(s, [
      ["检查", "查哪里"],
      ["isIntfStateOk", "STATE 的 VLAN / LAG / VRF / PORT 表，Loopback 直接通过"],
      ["isIntfCreated", "STATE INTERFACE_TABLE|<接口>"],
    ], { x: 6.45, y: 1.45, w: 3.0, colW: [1.15, 1.85], rowH: 0.62, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    mini(s, { x: 6.45, y: 3.45, w: 3.0, h: 0.75, title: "第二道检查等的是谁", size: 8.5, body: "同名的接口键必须先处理完" });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, text: [
      t("doIntfGeneralTask", { bold: true }), t(" 处理不带 IP 的接口键：绑定 VRF，写 APPL INTF_TABLE:Vlan300 和 STATE INTERFACE_TABLE|Vlan300 的 vrf 字段。它做完之后 isIntfCreated 才为真。"),
    ] });
  }

  // 20 LAB ORDER
  {
    const s = k.content("PART D  ·  04  ·  LAB", "Lab：先写 IP，后建 VLAN，会怎样");
    k.table(s, [
      ["04:43", "来源", "事件"],
      ["17.68", "redis-cli", "写 VLAN_INTERFACE|Vlan300 和 VLAN_INTERFACE|Vlan300|10.99.0.1/24（VLAN 还不存在）"],
      ["17.69", "intfmgrd", "doIntfGeneralTask 与 doIntfAddrTask：Interface is not ready, skipping Vlan300"],
      ["22.90", "CLI", "config vlan add 300"],
      ["23.311", "swss.rec", "VLAN_TABLE:Vlan300 SET（vlanmgrd 写入）"],
      ["23.717", "intfmgrd", "下一轮 doTask：isIntfStateOk: Vlan Vlan300 is ready"],
      ["23.725", "swss.rec", "INTF_TABLE:Vlan300 SET"],
      ["23.728", "orchagent", "addRouterIntfs: Create router interface Vlan300 MTU 9100"],
      ["23.731", "intfmgrd", "exec: /sbin/ip address \"add\" \"10.99.0.1/24\" … rc=0"],
      ["23.731", "swss.rec", "INTF_TABLE:Vlan300:10.99.0.1/24 SET scope:global family:IPv4"],
      ["23.742", "swss.rec", "ROUTE_TABLE:10.99.0.0/24 SET protocol:kernel（直连路由）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.65, 0.95, 7.3], rowH: 0.27, fontSize: 8, firstColAccent: true, monoCols: [0, 2] });
    k.strip(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, size: 9.5, text: [
      t("skipping 是 DEBUG 日志：实验时临时把 intfmgrd 调到 DEBUG，默认 NOTICE 下这种等待完全无声。实验后已恢复 NOTICE。"),
    ] });
  }

  // 21 LAB DELETE GUARD
  {
    const s = k.content("PART D  ·  05  ·  LAB", "Lab：IP 还在，接口删不掉");
    k.code(s, { x: 0.55, y: 1.45, w: 4.3, h: 2.75, size: 7.5, file: "intfmgr.cpp · doIntfGeneralTask", src: `
else if (op == DEL_COMMAND)
{
    /* make sure all ip addresses associated
       with interface are removed, otherwise
       these ip address would be set with
       global vrf ... */
    if ([[getIntfIpCount(alias)]])
    {
        return false;       // 调用方 it++
    }
    setIntfVrf(alias, "");
    ...
    m_appIntfTableProducer.del(alias);
    m_stateIntfTable.del(alias);
}` });
    k.table(s, [
      ["时间", "事件"],
      ["43:41.548", "intfmgrd 收到 VLAN_INTERFACE|Vlan300 删除（IP 键还在）"],
      ["43:41.559", "exec: ip address show Vlan300 … | wc -l : 1"],
      ["约 43 秒", "APPL INTF_TABLE:Vlan300 一直保留"],
      ["44:24.167", "删除 IP 键：INTF_TABLE:Vlan300:10.99.0.1/24 DEL"],
      ["44:25.184", "INTF_TABLE:Vlan300 DEL（下一轮重试成功）"],
      ["44:25.186", "orchagent removeRouterIntfs Vlan300"],
      ["44:28.533", "VLAN_TABLE:Vlan300 DEL，removeVlan"],
    ], { x: 5.0, y: 1.45, w: 4.45, colW: [0.95, 3.5], rowH: 0.34, fontSize: 8, firstColAccent: true, monoCols: [0] });
    k.strip(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, size: 9.5, label: "意外收获", text: [
      t("本容器里 config interface ip remove 会失败（Unable to get summary from bgp），config vlan del 也拒绝删除仍有 IP 的 VLAN，最终改为直接删 CONFIG_DB 键完成恢复。"),
    ] });
  }

  // 22 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  PLAYBOOK", "一致性与排障", "内核、APPL_DB、ASIC 对不上时怎么办");

  // 23 DRIFT
  {
    const s = k.content("PLAYBOOK  ·  01  ·  DRIFT", "Lab：绕过 CONFIG_DB 直接改内核");
    const HOT = (v) => ({ text: v, options: { fontFace: M, bold: true, color: "DC2626" } });
    k.table(s, [
      ["位置", "Ethernet28 MTU", "谁维护"],
      ["CONFIG_DB PORT", "未配置", "用户 / CLI"],
      ["APPL_DB PORT_TABLE", "9100", "portmgrd"],
      ["STATE_DB PORT_TABLE", HOT("1500"), "portsyncd（跟随内核）"],
      ["内核 netdev", HOT("1500"), "ip link set（手工）"],
      ["ASIC PORT", "9122", "PortsOrch"],
      ["show interfaces status", "9100", "与 APPL 一致"],
    ], { x: 0.55, y: 1.45, w: 5.2, colW: [1.9, 1.3, 2.0], rowH: 0.38, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    mini(s, { x: 5.9, y: 1.45, w: 3.55, h: 1.25, title: "没有人把它改回去", body: "syslog 里只有 portsyncd 发布新 MTU、intfmgrd 记录端口状态；portmgrd 没有任何动作。" });
    mini(s, { x: 5.9, y: 2.85, w: 3.55, h: 1.25, dark: true, title: "怎么恢复", body: "重新下发配置，或手工改回。lab 用 ip link set Ethernet28 mtu 9100 恢复，STATE 回到 9100。" });
    k.punch(s, { x: 0.55, y: 4.35, w: 8.9, h: 0.7, label: "原则", labelW: 0.7, size: 11, italic: false, text: "mgrd 只对 CONFIG_DB 的变化做出反应；直接改内核只会让 STATE_DB 跟着变" });
  }

  // 24 ISSUES
  {
    const s = k.content("PLAYBOOK  ·  02  ·  ISSUES", "典型问题：先看哪里");
    k.table(s, [
      ["现象", "先查", "常见原因"],
      ["CONFIG 写了，APPL 没有", "依赖的 STATE_DB 表有没有 state ok；把该 mgrd 调到 DEBUG 看 not ready", "依赖对象还没建：VLAN、LAG、VRF、端口 netdev"],
      ["APPL 与内核对不上", "ip link / ip addr / bridge vlan；syslog 中该 mgrd 的 ERR", "命令执行失败；有人手工改了内核"],
      ["接口删不掉", "ip address show <接口>", "接口上还有 IP（getIntfIpCount 不为 0）"],
      ["mgrd 进程没了", "ps；syslog 里的 Runtime error", "命令失败抛异常，main 捕获后返回 -1"],
      ["PortChannel 起不来", "ps 里有没有 teamd；teamdctl <lag> state", "teamd 没启动；成员不在 STATE PORT_TABLE"],
      ["VLAN 成员一直不生效", "STATE 的 PORT / LAG / VLAN 表", "成员 netdev 未就绪；VLAN 未建"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.8, 3.9, 3.2], rowH: 0.44, fontSize: 8.5, firstColAccent: true });
    note(s, "前三行在 lab 复现过；后三行取自源码，未在 lab 复现。", 4.8);
  }

  // 25 HANDS-ON
  {
    const s = k.content("PLAYBOOK  ·  03  ·  HANDS-ON", "动手练习：在 leaf2 上走一遍");
    k.rows(s, [
      ["只读：认识家族", "ps -ef | grep -E 'mgrd|syncd'，对照 supervisord.conf 的 priority 和 syslog 的启动时间"],
      ["只读：对比 CONFIG 与 APPL", "任选一个 VLAN 或 PortChannel，比较两边字段，找出 mgrd 补的默认值"],
      ["写（仅 leaf2）：重现依赖等待", "打开 intfmgrd DEBUG，先写 VLAN_INTERFACE 再 config vlan add，看 skipping 何时消失"],
      ["写（仅 leaf2）：重现删除保护", "先删接口键、后删 IP 键，比较两次 INTF_TABLE DEL 的时间"],
      ["写（仅 leaf2）：制造内核漂移", "ip link set 空闲口 mtu 1500，比较五个位置，再改回 9100；最后核对 CONFIG_DB 指纹"],
    ], { x: 0.55, y: 1.45, w: 8.9, rowH: 0.6, gap: 0.08, hot: [2, 3, 4], titleSize: 10.5, bodySize: 9 });
  }

  // 26 CHEAT SHEET
  {
    const s = k.content("PLAYBOOK  ·  04  ·  CHEAT SHEET", "命令速查");
    k.table(s, [
      ["想看", "命令"],
      ["运行中的进程", "ps -ef | grep -E 'mgrd|syncd'"],
      ["打开 DEBUG", "swssloglevel -l DEBUG -c intfmgrd（用完改回 NOTICE）"],
      ["当前日志级别", "redis-cli -n 4 hgetall 'LOGGER|intfmgrd'"],
      ["依赖是否就绪", "redis-cli -n 6 keys '*Vlan300*'"],
      ["mgrd 写出的结果", "redis-cli -n 0 hgetall 'VLAN_TABLE:Vlan300'"],
      ["mgrd 执行的命令", "grep 'exec:' /var/log/syslog（需要 DEBUG）"],
      ["内核侧", "ip -br addr · bridge vlan show · teamdctl <lag> state"],
      ["进程异常退出", "grep 'Runtime error' /var/log/syslog"],
      ["启动顺序", "grep -E 'Starting (port|intf|vlan)mgrd' /var/log/syslog"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.7, 7.2], rowH: 0.34, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
  }

  // 27 TAKEAWAYS
  k.takeaways([
    ["两条腿", "mgrd 一边执行 ip / bridge / teamd 命令配置内核，一边写 APPL_DB 给 orchagent。"],
    ["会加工", "补默认值、改键格式、合并多个来源，APPL_DB 不是 CONFIG_DB 的拷贝。"],
    ["靠信号灯", "mgrd 之间互不调用，只看 STATE_DB 里有没有 state ok。"],
    ["1 秒重试", "没就绪就 it++ 留在 m_toSync，select 超时后再试；等待默认无日志。"],
    ["单向同步", "只有 CONFIG_DB 的变化会被下发，直接改内核不会被纠正。"],
  ]);

  // 28 Q&A
  k.qa("cover_cfgmgr.jpg", "下一讲", "07 路由下发路径", "从 FRR 到芯片：zebra、fpmsyncd、APPL ROUTE_TABLE、RouteOrch 一路追踪一条路由。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
