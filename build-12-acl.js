const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "12-ACL-Training.pptx");
const k = createKit({ title: "ACL Training", foot: "ACL  —  Training" });
const { pres } = k;

const RED = "DC2626";

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_acl.jpg", eyebrow: "SONiC TRAINING  ·  FEATURE 12", title: "ACL", sub: "从 CONFIG_DB 到 TCAM：一条规则的完整旅程",
    quote: [t("ACL 就是"), t("一张按优先级排序的表", { bold: true, color: C.tealL }), t("：先匹配，再执行动作。")],
    tags: "ACL_TABLE  ·  ACL_RULE  ·  AclOrch  ·  SAI ACL  ·  aclshow  ·  caclmgrd  ·  Everflow",
    note: "lab 操作均在 spine2 上执行（2026-12-08 04:38–04:40 UTC），结束后已删除全部 ACL 配置",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "概念与配置", "表 / 规则 / 阶段 / 绑定\nCONFIG_DB 三张表与 CLI", "P4 – P7", "LuListFilter"],
    ["B", "AclOrch 代码路径", "表与规则的处理流程\n下发了哪些 SAI 对象", "P9 – P11", "LuCode"],
    ["C", "状态、计数与控制面", "STATE_DB、aclshow\ncaclmgrd、Everflow", "P13 – P15", "LuShield"],
    ["D", "排障与动手", "典型问题\nspine2 实操回顾", "P17 – P18", "LuWrench"],
  ], "ACL 是最常用的「策略」功能：PFC watchdog、Everflow、控制面防护都建立在它之上。", 1);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  CONCEPTS & CONFIG", "概念与配置", "表、规则、阶段、绑定，以及它们在 CONFIG_DB 里的样子");

  // 4 MODEL
  {
    const s = k.content("PART A  ·  01  ·  MODEL", "ACL 模型：表、规则、阶段、绑定");
    const y = 1.5, h = 0.95;
    k.box(s, { x: 0.55, y: y + 0.17, w: 1.25, h: 0.6, text: "入端口\nEthernet0", size: 9, bold: true, fill: C.navy, color: C.white, line: null });
    k.arrow(s, 1.82, y + 0.47, 2.07, y + 0.47, C.teal, 1.75);
    k.rect(s, { x: 2.1, y, w: 2.75, h, fill: C.tealBg, line: null, sh: false });
    s.addText("INGRESS 阶段", { x: 2.2, y: y + 0.04, w: 2.5, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.tealD, margin: 0 });
    k.box(s, { x: 2.2, y: y + 0.3, w: 1.22, h: 0.55, text: "表 LAB12_ACL\n(L3)", size: 8.5, fill: C.white, color: C.ink, line: C.line });
    k.box(s, { x: 3.53, y: y + 0.3, w: 1.22, h: 0.55, text: "表 DATAACL\n(L3)", size: 8.5, fill: C.white, color: C.ink, line: C.line });
    k.arrow(s, 4.87, y + 0.47, 5.12, y + 0.47, C.teal, 1.75);
    k.box(s, { x: 5.15, y: y + 0.17, w: 1.2, h: 0.6, text: "路由 / 转发", size: 9, bold: true, fill: C.navy, color: C.white, line: null });
    k.arrow(s, 6.37, y + 0.47, 6.62, y + 0.47, C.teal, 1.75);
    k.rect(s, { x: 6.65, y, w: 1.3, h, fill: C.tealBg, line: null, sh: false });
    s.addText("EGRESS 阶段", { x: 6.72, y: y + 0.04, w: 1.2, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.tealD, margin: 0 });
    k.box(s, { x: 6.75, y: y + 0.3, w: 1.1, h: 0.55, text: "egress 表", size: 8.5, fill: C.white, color: C.ink, line: C.line });
    k.arrow(s, 7.97, y + 0.47, 8.22, y + 0.47, C.teal, 1.75);
    k.box(s, { x: 8.25, y: y + 0.17, w: 1.2, h: 0.6, text: "出端口", size: 9, bold: true, fill: C.navy, color: C.white, line: null });
    k.table(s, [
      ["概念", "含义", "在 SONiC 里"],
      ["Table", "一组规则；类型决定能匹配哪些字段、能绑在哪里", "ACL_TABLE|<表>：type · stage · ports"],
      ["Rule", "匹配条件 + 动作 + 优先级", "ACL_RULE|<表>|<规则>"],
      ["Stage", "在流水线的哪个位置查表", "ingress（CLI 默认）/ egress"],
      ["Priority", "数值越大越先匹配；表内命中第一条即执行", "PRIORITY 9000 先于 8000"],
      ["Binding", "表挂在哪些端口上", "PORT / PORTCHANNEL；VLAN 由 CLI 展开成成员口"],
    ], { x: 0.55, y: 2.65, w: 8.9, colW: [1.2, 4.0, 3.7], rowH: 0.38, fontSize: 9, firstColAccent: true, monoCols: [2] });
  }

  // 5 TABLE TYPES
  {
    const s = k.content("PART A  ·  02  ·  TABLE TYPES", "表类型：决定能匹配什么、能绑在哪");
    k.table(s, [
      ["TYPE", "绑定点", "主要匹配字段", "典型用途"],
      ["L3", "PORT, LAG", "ETHER_TYPE · SRC/DST_IP · IP_PROTOCOL · L4 端口 · TCP_FLAGS · ICMP", "IPv4 数据面 ACL"],
      ["L3V6", "PORT, LAG", "SRC/DST_IPV6 · NEXT_HEADER · L4 端口 · ICMPV6", "IPv6 数据面 ACL"],
      ["L3V4V6", "PORT, LAG", "v4 与 v6 字段 + IN_PORTS", "一张表放 v4 和 v6"],
      ["MIRROR(V6)", "PORT, LAG", "L3 字段 + DSCP + IN_PORTS + 端口范围", "Everflow 镜像"],
      ["PFCWD", "PORT", "TC", "PFC 风暴时丢包"],
      ["CTRLPLANE", "—", "（空类型，不下 SAI）", "控制面 ACL"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.25, 1.0, 4.65, 2.0], rowH: 0.33, fontSize: 8.5, firstColAccent: true, monoCols: [0, 1] });
    s.addText("类型定义见 aclorch.cpp  initDefaultTableTypes()；MIRROR 等类型只在芯片支持时注册", { x: 0.55, y: 4.02, w: 8.9, h: 0.2, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
    k.strip(s, { x: 0.55, y: 4.3, w: 5.4, h: 0.75, size: 9, label: "动作", stack: true, text: [t("PACKET_ACTION（FORWARD / DROP / REDIRECT:<目标>）、MIRROR_INGRESS_ACTION、MIRROR_EGRESS_ACTION、DSCP_ACTION 等")] });
    k.strip(s, { x: 6.15, y: 4.3, w: 3.3, h: 0.75, size: 9, label: "SPINE2 能力", stack: true, text: [t("PACKET_ACTION 支持 COPY, DROP, FORWARD")] });
  }

  // 6 CONFIG_DB
  {
    const s = k.content("PART A  ·  03  ·  CONFIG_DB", "CONFIG_DB：三张表描述一切");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 1.95, size: 7.5, file: "spine2（04:38:34）", src: `
$ config acl add table [[LAB12_ACL]] L3 -p Ethernet0 -s ingress -d lab12-demo
$ redis-cli -n 4 hgetall 'ACL_TABLE|LAB12_ACL'
policy_desc lab12-demo    ports@ Ethernet0       // 列表字段名带 @
stage ingress             type L3
$ redis-cli -n 4 hset 'ACL_RULE|LAB12_ACL|[[RULE_ICMP]]' PRIORITY 9000 \\
    PACKET_ACTION FORWARD SRC_IP 10.0.2.1/32 IP_PROTOCOL 1` });
    k.code(s, { x: 6.35, y: 1.45, w: 3.1, h: 1.95, size: 7.5, file: "自定义类型（格式示例）", src: `
ACL_TABLE_TYPE|MY_TYPE
  MATCHES      SRC_IP,DST_IP
  ACTIONS      PACKET_ACTION
  BIND_POINTS  PORT
// 字段名取自 acltable.h
// 本 lab 未下发` });
    k.table(s, [
      ["键", "字段", "说明"],
      ["ACL_TABLE|<表>", "type · stage · ports@ · policy_desc · services@", "services 只对 CTRLPLANE 有意义"],
      ["ACL_RULE|<表>|<规则>", "PRIORITY · 匹配字段 · 动作字段", "字段名即 aclorch.h 的 MATCH_* / ACTION_*"],
      ["ACL_TABLE_TYPE|<类型>", "MATCHES · ACTIONS · BIND_POINTS", "ACL_TABLE 的 type 可以引用它"],
    ], { x: 0.55, y: 3.55, w: 8.9, colW: [2.2, 3.6, 3.1], rowH: 0.3, fontSize: 8.5, firstColAccent: true, monoCols: [0, 1] });
    s.addText("AclOrch 同时订阅 APPL_DB 的同名表（ACL_TABLE_TABLE 等），供其他应用写入", { x: 0.55, y: 4.82, w: 8.9, h: 0.22, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });
  }

  // 7 CLI
  {
    const s = k.content("PART A  ·  04  ·  TOOLS", "两条写入路径：config acl 与 acl-loader");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7, file: "acl_loader/main.py（节选）", src: `
def convert_rule_to_db_schema(self, table_name, rule, ...):
    rule_idx = int(rule.config.sequence_id)
    rule_data = {(table_name, [["RULE_"]] + str(rule_idx)): rule_props}
    rule_props["PRIORITY"] = str(self.[[max_priority - rule_idx]])
    ...
def deny_rule(self, table_name):
    rule_data = {(table_name, [["DEFAULT_RULE"]]): rule_props}
    rule_props["PRIORITY"] = str(self.min_priority)
    rule_props["PACKET_ACTION"] = "DROP"
    ...
def full_update(self):
    for key in self.rules_db_info:          // 先删掉该表所有旧规则
        ...
        self.configdb.mod_entry(self.ACL_RULE, key, None)
    self.configdb.mod_config({self.ACL_RULE: self.rules_info})

// max_priority = 10000, min_priority = 1` });
    k.strip(s, { x: 6.35, y: 1.45, w: 3.1, h: 1.55, size: 9, label: "CONFIG ACL ADD TABLE", stack: true, text: [t("只写 ACL_TABLE。VLAN 会被展开成成员口；端口必须在 PORT 表或是 PortChannel。")] });
    k.punch(s, { x: 6.35, y: 3.15, w: 3.1, h: 1.9, label: "LAB 发现", size: 10, italic: false, text: "spine2 上 acl-loader update 直接崩溃：pyangbind 0.8.1 在 Python 3.11 下找不到 collections.MutableSequence。show 子命令正常。" });
  }

  // 8 DIVIDER B
  k.divider("div_pipe.jpg", "PART B  ·  ACLORCH", "AclOrch 代码路径", "一张表、一条规则，各自变成了哪些 SAI 对象");

  // 9 TABLE FLOW
  {
    const s = k.content("PART B  ·  01  ·  TABLE TASK", "doAclTableTask：一张表的处理路径");
    const steps = [
      ["CONFIG_DB\nACL_TABLE", C.navy], ["doTask\n按表名分发", C.navy], ["解析 type\nstage · ports", C.navy],
      ["validate()", C.teal], ["addAclTable\ncreate + bind", C.teal], ["STATE_DB\nstatus", C.navy],
    ];
    steps.forEach(([txt, c], i) => {
      const x = 0.55 + i * 1.5;
      k.box(s, { x, y: 1.5, w: 1.3, h: 0.62, text: txt, size: 8.5, bold: true, fill: c, color: C.white, line: null });
      if (i < steps.length - 1) k.arrow(s, x + 1.32, 1.81, x + 1.48, 1.81, C.teal, 1.75);
    });
    k.code(s, { x: 0.55, y: 2.3, w: 5.6, h: 2.75, size: 7, file: "orchagent/aclorch.cpp  AclOrch::doAclTableTask()（节选）", src: `
if (bAllAttributesOk && newTable.[[validate]]())
{
    sai_object_id_t table_oid = getTableById(table_id);
    if (table_oid != SAI_NULL_OBJECT_ID && ...)   // type、stage 都没变
    {   updateAclTable(...); ...   }              // 原地更新
    else
    {
        if ([[addAclTable]](table_id, newTable, orignalTableTypeName))
            setAclTableStatus(table_id, AclObjectStatus::ACTIVE);
        else
            setAclTableStatus(table_id, AclObjectStatus::PENDING_CREATION);
    }
}
else
    setAclTableStatus(table_id, AclObjectStatus::INACTIVE);` });
    k.table(s, [
      ["STATE_DB status", "含义"],
      ["Active", "已下发成功"],
      ["Inactive", "配置非法，任务被丢弃"],
      ["Pending creation", "SAI 失败，留在 m_toSync 重试"],
      ["Pending removal", "删除失败，下次再删"],
    ], { x: 6.35, y: 2.3, w: 3.1, colW: [1.3, 1.8], rowH: 0.36, fontSize: 8.5, firstColAccent: true });
    s.addText("type 或 stage 变化时，会删表再重建", { x: 6.35, y: 4.25, w: 3.1, h: 0.4, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 10 RULES
  {
    const s = k.content("PART B  ·  02  ·  RULE TASK", "规则：makeShared 按动作挑子类");
    k.code(s, { x: 0.55, y: 1.45, w: 4.9, h: 3.6, size: 7, file: "aclorch.cpp  AclRule::makeShared()（节选）", src: `
for (const auto& itr: kfvFieldsValues(data))
{
    auto action = to_upper(fvField(itr));
    if (aclMirrorStageLookup.find(action) != ...)
        return make_shared<[[AclRuleMirror]]>(...);
    else if (aclL3ActionLookup.find(action) != ...)
        return make_shared<[[AclRulePacket]]>(...);
    else if (aclInnerActionLookup.find(action) != ...)
        return make_shared<AclRuleInnerSrcMacRewrite>(...);
    else if (acl->isUsingEgrSetDscp(table) || ...)
        return make_shared<AclRuleUnderlaySetDscp>(...);
    else if (aclDTelActionLookup.find(action) != ...)
        return make_shared<AclRuleDTelWatchListEntry>(...);
}
throw runtime_error("ACL rule action is not found ...");` });
    k.table(s, [
      ["子类", "谁会用到"],
      ["AclRulePacket", "PACKET_ACTION / REDIRECT；PFCWD 的丢包规则也是它"],
      ["AclRuleMirror", "MIRROR_*_ACTION，等 session active 才下发"],
      ["AclRuleDTelWatchListEntry", "DTel 动作，需要 DTelOrch"],
      ["AclRuleUnderlaySetDscp", "UNDERLAY_SET_DSCP 表"],
    ], { x: 5.65, y: 1.45, w: 3.8, colW: [1.9, 1.9], rowH: 0.45, fontSize: 8, firstColAccent: true, monoCols: [0] });
    k.strip(s, { x: 5.65, y: 3.85, w: 3.8, h: 1.2, size: 8.5, text: [br("doAclRuleTask 的两个细节", { bold: true, color: C.tealD }), t("SET 按 PRIORITY 从高到低排序后下发，减少 TCAM 搬移；SAI 返回资源满时，规则进入 retry cache，等同表有规则删除后再试。")] });
  }

  // 11 SAI OBJECTS
  {
    const s = k.content("PART B  ·  03  ·  SAI OBJECTS", "SAI 对象：一张表绑一个口，会建出什么");
    const bw = 1.95, bh = 0.6, x1 = 0.55, x2 = 3.05, y1 = 1.5, y2 = 2.55, y3 = 3.6;
    const ob = (x, y, name, oid, fill) => {
      k.box(s, { x, y, w: bw, h: bh, fill, line: null });
      s.addText([br(name, { bold: true, color: C.white, fontSize: 8 }), t(oid, { color: fill === C.teal ? C.white : C.tealL, fontSize: 7.5 })], { x, y, w: bw, h: bh, fontFace: M, align: "center", valign: "middle", margin: 0 });
    };
    ob(x1, y1, "PORT Ethernet0", "oid:0x1000000000002", C.navy);
    ob(x1, y2, "ACL_TABLE_GROUP", "…5ee  PARALLEL", C.navy);
    ob(x1, y3, "ACL_TABLE_GROUP_MEMBER", "…5ef  PRIORITY 100", C.navy);
    ob(x2, y3, "ACL_TABLE", "…5ed  LAB12_ACL", C.teal);
    ob(x2, y2, "ACL_ENTRY", "…5f1  PRIO 9000 FORWARD", C.teal);
    ob(x2, y1, "ACL_COUNTER", "…5f0  PACKETS / BYTES", C.teal);
    const lbl = (txt, x, y, w = 1.2) => s.addText(txt, { x, y, w, h: 0.2, fontFace: M, fontSize: 7, color: C.tealD, bold: true, margin: 0 });
    k.arrow(s, x1 + bw / 2, y1 + bh, x1 + bw / 2, y2, C.teal, 1.5); lbl("INGRESS_ACL", x1 + bw / 2 + 0.08, y1 + bh + 0.12);
    k.arrow(s, x1 + bw / 2, y3, x1 + bw / 2, y2 + bh, C.teal, 1.5); lbl("GROUP_ID", x1 + bw / 2 + 0.08, y2 + bh + 0.12);
    k.arrow(s, x1 + bw, y3 + bh / 2, x2, y3 + bh / 2, C.teal, 1.5); lbl("TABLE_ID", x1 + bw + 0.05, y3 + 0.05, 0.55);
    k.arrow(s, x2 + bw / 2, y2 + bh, x2 + bw / 2, y3, C.teal, 1.5); lbl("TABLE_ID", x2 + bw / 2 + 0.08, y2 + bh + 0.12);
    k.arrow(s, x2 + bw / 2, y2, x2 + bw / 2, y1 + bh, C.teal, 1.5); lbl("ACTION_COUNTER", x2 + bw / 2 + 0.08, y1 + bh + 0.12);
    k.strip(s, { x: 0.55, y: 4.35, w: 4.45, h: 0.7, size: 8.5, text: "TABLE_GROUP 按「端口 + 阶段」懒创建：第一张表绑上时创建，最后一张解绑时删除" });
    k.code(s, { x: 5.2, y: 1.45, w: 4.25, h: 3.6, size: 7.5, file: "spine2  sairedis.rec（精简）", src: `
04:38:35.137 c ACL_TABLE        …5ed
04:38:35.142 c ACL_TABLE_GROUP  …5ee
04:38:35.147 s PORT …002 [[INGRESS_ACL]]=…5ee
04:38:35.150 c ACL_TABLE_GROUP_MEMBER …5ef
// 写入 RULE_ICMP
04:38:37.230 c ACL_COUNTER      …5f0
04:38:37.233 c ACL_ENTRY        …5f1
04:38:37.235 p ACL_STAT_COUNTER:…5f0
// 删除：顺序正好相反
04:40:06.198 r ACL_ENTRY        …5f1
04:40:06.200 r ACL_COUNTER      …5f0
04:40:08.517 r ACL_TABLE_GROUP_MEMBER …5ef
04:40:08.520 s PORT …002 INGRESS_ACL=oid:0x0
04:40:08.522 r ACL_TABLE_GROUP  …5ee
04:40:08.524 r ACL_TABLE        …5ed` });
  }

  // 12 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  STATE & CONTROL PLANE", "状态、计数与控制面", "下发成功了吗？命中了多少？送往 CPU 的流量谁来管？");

  // 13 STATE & COUNTERS
  {
    const s = k.content("PART C  ·  01  ·  STATE & COUNTERS", "STATE_DB 看结果，aclshow 看命中");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.95, size: 7.5, file: "spine2（04:38:41）", src: `
$ redis-cli -n 6 hgetall 'ACL_RULE_TABLE|LAB12_ACL|RULE_ICMP'      →  status [[Active]]
$ redis-cli -n 6 hgetall 'ACL_RULE_TABLE|LAB12_ACL|RULE_BAD'       →  status [[Inactive]]
$ acl-loader show rule LAB12_ACL
Table      Rule       Priority    Action    Match                      Status
LAB12_ACL  RULE_ICMP  9000        FORWARD   IP_PROTOCOL: 1             Active
                                            SRC_IP: 10.0.2.1/32
LAB12_ACL  RULE_BAD   8000        DROP      SRC_IPV6: 2001:db8::1/128  Inactive` });
    k.code(s, { x: 0.55, y: 3.55, w: 5.4, h: 1.5, size: 7.5, file: "ping 10.0.2.1 二十次后", src: `
$ redis-cli -n 2 hgetall ACL_COUNTER_RULE_MAP
LAB12_ACL:RULE_ICMP   oid:0x90000000005f0
$ redis-cli -n 2 hgetall COUNTERS:oid:0x90000000005f0
(empty)                              // vs 不产生 ACL 计数
$ aclshow -a -t LAB12_ACL
RULE_ICMP  LAB12_ACL  9000  [[N/A]]  N/A` });
    k.strip(s, { x: 6.15, y: 3.55, w: 3.3, h: 1.5, size: 8.5, text: [br("计数怎么来的", { bold: true, color: C.tealD }), br("ACL_COUNTER 由 syncd 周期读取，写入 COUNTERS_DB；"), br("所属 flex counter 组是 ACL_STAT_COUNTER。"), br(" ", { fontSize: 4 }), t("aclshow 默认只显示 DATAACL，看别的表要加 -t。")] });
  }

  // 14 CONTROL PLANE
  {
    const s = k.content("PART C  ·  02  ·  CONTROL PLANE", "控制面 ACL：同样的表，落到 iptables");
    k.table(s, [
      ["", "数据面 ACL", "控制面 ACL"],
      ["TYPE", "L3 / L3V6 / MIRROR …", "CTRLPLANE"],
      ["谁处理", "orchagent（AclOrch）", "caclmgrd（host 服务）"],
      ["下发到", "ASIC（SAI ACL_ENTRY）", "iptables INPUT 链"],
      ["管什么", "经过交换机转发的流量", "送往本机的 SSH / SNMP / NTP 等"],
      ["绑定字段", "ports@", "services@"],
    ], { x: 0.55, y: 1.45, w: 4.1, colW: [0.9, 1.6, 1.6], rowH: 0.42, fontSize: 8.5, firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.15, w: 4.1, h: 0.9, size: 8.5, text: "lab：docker-sonic-vs 不运行 caclmgrd，spine2 的 iptables -S 只有三条默认 ACCEPT。右下代码取自 sonic-host-services，未在 lab 复现。" });
    k.code(s, { x: 4.8, y: 1.45, w: 4.65, h: 1.75, size: 7, file: "aclorch.cpp  addAclTable() / doAclRuleTask()", src: `
if (newTable.type.getName() == [[TABLE_TYPE_CTRLPLANE]])
{
    m_ctrlAclTables.emplace(table_id, newTable);
    return true;                    // 不建任何 SAI 对象
}
...
if (m_ctrlAclTables.find(table_id) != ...)
    it = consumer.m_toSync.erase(it);   // 规则直接跳过` });
    k.code(s, { x: 4.8, y: 3.35, w: 4.65, h: 1.7, size: 7, file: "sonic-host-services  scripts/caclmgrd", src: `
if table_data["type"] != self.ACL_TABLE_TYPE_CTRLPLANE:
    continue
acl_services = table_data["services"]
...
rule_cmd += ["-A", "INPUT"]
...
... ['iptables', '-A', 'INPUT', '-j', '[[DROP]]'])` });
  }

  // 15 EVERFLOW
  {
    const s = k.content("PART C  ·  03  ·  EVERFLOW", "Everflow：命中规则后镜像给分析器");
    const fl = [["入端口流量", C.navy], ["MIRROR 表\n规则命中", C.teal], ["mirror session\nERSPAN / GRE", C.navy], ["远端分析器", C.navy]];
    fl.forEach(([txt, c], i) => {
      const x = 0.55 + i * 1.15;
      k.box(s, { x, y: 1.5, w: 1.0, h: 0.62, text: txt, size: 8, bold: true, fill: c, color: C.white, line: null });
      if (i < 3) k.arrow(s, x + 1.01, 1.81, x + 1.14, 1.81, C.teal, 1.5);
    });
    k.code(s, { x: 0.55, y: 2.3, w: 4.45, h: 2.75, size: 7, file: "aclorch.cpp  AclRuleMirror::activate()（节选）", src: `
if (!m_pMirrorOrch->sessionExists(m_sessionName))
{
    SWSS_LOG_ERROR("Mirror rule references mirror
        session \\"%s\\" that does not exist yet", ...);
    return [[false]];
}
...
if (!state)
    return [[true]];         // session 未 active，先不下发
...
if (!AclRule::createRule())
    return false;
m_pMirrorOrch->increaseRefCount(m_sessionName);` });
    k.rows(s, [
      ["session 不存在", "创建失败，规则留在 m_toSync 重试"],
      ["session 存在但未 active", "STATE_DB 显示 Active，ASIC 里却没有 ACL_ENTRY"],
      ["session 变为 active", "onUpdate 收到通知，自动 activate"],
      ["修改已有 mirror 规则", "未实现（update 直接报错），只能删了重建"],
    ], { x: 5.2, y: 1.45, w: 4.25, rowH: 0.7, gap: 0.08, hot: [1], titleSize: 10, bodySize: 8.5 });
    s.addText("本页未在 lab 复现，取自源码", { x: 5.2, y: 4.62, w: 4.25, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 16 DIVIDER D
  k.divider("div_hands.jpg", "PART D  ·  TROUBLESHOOT & LAB", "排障与动手", "规则不生效时，按层次查 STATE_DB、syslog、ASIC_DB");

  // 17 ISSUES
  {
    const s = k.content("PART D  ·  01  ·  ISSUES", "典型问题：现象、证据、原因");
    k.table(s, [
      ["现象", "去哪看", "常见原因"],
      ["规则 Inactive", "STATE_DB · syslog validateAclRuleMatch", "匹配字段不在表类型里（lab 复现）"],
      ["Pending creation", "STATE_DB · sairedis.rec", "SAI 创建失败；资源满时进 retry cache"],
      ["表 Active，端口没生效", "ASIC_DB 端口 INGRESS_ACL", "端口尚未创建，暂存在 pendingPortSet"],
      ["Mirror 规则 Active 无条目", "ASIC_DB ACL_ENTRY", "mirror session 未 active"],
      ["aclshow 不显示我的表", "aclshow -t <表>", "默认只列 DATAACL"],
      ["计数一直是 N/A", "COUNTERS:<counter oid>", "先查 flex counter ACL 轮询是否启用（lab 未启用，见 09）"],
      ["acl-loader update 崩溃", "Traceback", "lab 镜像 pyangbind 与 Python 3.11 不兼容"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.1, 3.1, 3.7], rowH: 0.34, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    k.code(s, { x: 0.55, y: 4.3, w: 8.9, h: 0.75, size: 7.5, file: "spine2 syslog（RULE_BAD，04:38:39）", src: `
ERR #orchagent: validateAclRuleMatch: Match [[SAI_ACL_ENTRY_ATTR_FIELD_SRC_IPV6]] in rule RULE_BAD is not supported by table LAB12_ACL` });
  }

  // 18 HANDS-ON
  {
    const s = k.content("PART D  ·  02  ·  HANDS-ON", "动手：spine2 上的完整一轮（已恢复）");
    k.rows(s, [
      ["记录基线", "CONFIG_DB 无 ACL_*；ASIC 只有一张开机自带的 DTel 表"],
      ["建表并写规则", "config acl add table；redis-cli 写 ACL_RULE"],
      ["逐层检查", "STATE_DB、ASIC_DB、COUNTERS_DB、syslog"],
      ["清理", "删两条规则，config acl remove table"],
      ["验证恢复", "ACL 键清空、对象回到基线、BGP 全部建立"],
    ], { x: 0.55, y: 1.45, w: 4.3, rowH: 0.64, gap: 0.08, hot: [4], titleSize: 10, bodySize: 8.5 });
    k.code(s, { x: 5.05, y: 1.45, w: 4.4, h: 3.6, size: 7.5, file: "恢复后验证（04:40:10）", src: `
$ redis-cli -n 4 keys 'ACL_*'
(empty)
$ redis-cli -n 6 keys 'ACL_RULE_TABLE*'
(empty)
$ redis-cli -n 1 keys '*OBJECT_TYPE_ACL*'
…ACL_TABLE:oid:0x70000000000e1
// 开机时 createDTelWatchListTables()
// 建的 SWITCH 级表，操作前就在
$ vtysh -c 'show ip bgp summary'
10.0.2.1  65101 … 01w1d01h  2
10.0.2.3  65102 … 01w1d01h  2
10.0.2.5  65103 … 01w1d01h  2
10.0.2.7  65104 … 01w1d01h  2
// 4 个邻居全部 Established` });
  }

  // 19 TAKEAWAYS
  k.takeaways([
    ["表定框架", "表类型决定能匹配哪些字段、能绑在哪里；规则超出范围会变成 Inactive。"],
    ["数大优先", "PRIORITY 越大越先匹配；acl-loader 会补一条优先级 1 的 DEFAULT_RULE。"],
    ["五类对象", "TABLE、GROUP、MEMBER、ENTRY、COUNTER；端口通过 INGRESS_ACL 指向 group。"],
    ["先看状态", "STATE_DB 的 status 加 syslog，能回答绝大多数「为什么不生效」。"],
    ["两个平面", "CTRLPLANE 表由 caclmgrd 翻译成 iptables，AclOrch 完全跳过。"],
  ]);

  // 20 Q&A
  k.qa("cover_acl.jpg", "下一讲", "13 Buffer / QoS / PFC", "DSCP 怎么映射到队列？无损以太网的缓存怎么分？\nPFC watchdog 又是怎样借用今天讲的 ACL 的？");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
