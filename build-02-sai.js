const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "02-SAI-Basics-Training.pptx");
const k = createKit({ title: "SAI 入门 Training", foot: "SAI 入门  —  Training" });
const { pres } = k;

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_sai.jpg", eyebrow: "SONiC TRAINING  ·  NETWORKING 102", title: "SAI 入门", sub: "交换机芯片的「通用驱动接口」",
    quote: [br("上层只说「建一条路由」，"), t("至于哪家芯片、怎么写寄存器，交给 "), t("SAI", { bold: true, color: C.tealL }), t("。")],
    tags: "Object Model  ·  OID  ·  Attributes  ·  sairedis  ·  syncd  ·  ASIC_DB",
    note: "示例数据均采集自 SONiC Lab leaf1（docker-sonic-vs 202511）",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "为什么需要 SAI", "N × M 适配难题、SAI 是什么、在 SONiC 中的位置", "P4 – P6", "LuPuzzle"],
    ["B", "对象模型", "对象与属性、OID 编码\nEntry 对象", "P8 – P13", "LuBoxes"],
    ["C", "API 与调用", "函数表、CRUD、bulk、返回码、通知", "P15 – P19", "LuCode"],
    ["D", "sairedis / syncd", "两进程架构、一次调用的旅程、ASIC_DB、录制文件", "P21 – P26", "LuDatabase"],
    ["E", "动手", "从一条路由读出整张对象图、命令速查", "P27 – P28", "LuTerminal"],
  ], "前置知识：上一讲《交换机转发基础》中的 RIF、邻居、下一跳、ECMP 等概念。");

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  WHY SAI", "为什么需要 SAI", "不同厂商的芯片，怎么用同一套软件来驱动？");

  // 4 N x M
  {
    const s = k.content("PART A  ·  01  ·  THE PROBLEM", "没有 SAI 的世界：N × M 种适配");
    const panel = (x, ttl, withSai) => {
      k.rect(s, { x, y: 1.45, w: 4.3, h: 2.85 });
      s.addText(ttl, { x: x + 0.2, y: 1.52, w: 3.9, h: 0.32, fontFace: H, fontSize: 12.5, bold: true, color: withSai ? C.tealD : C.ink, margin: 0 });
      const xs = [x + 0.2, x + 1.6, x + 3.0];
      xs.forEach((bx, i) => k.box(s, { x: bx, y: 1.95, w: 1.1, h: 0.42, text: `NOS ${"ABC"[i]}`, size: 9, bold: true, fill: C.navy, color: C.white, line: null }));
      const sdk = withSai ? ["libsai\n(厂商 1)", "libsai\n(厂商 2)", "libsai\n(厂商 3)"] : ["SDK\n厂商 1", "SDK\n厂商 2", "SDK\n厂商 3"];
      if (withSai) {
        xs.forEach((bx) => { k.line(s, bx + 0.55, 2.37, bx + 0.55, 2.8, C.teal, 1.5); k.line(s, bx + 0.55, 3.2, bx + 0.55, 3.55, C.teal, 1.5); });
        k.box(s, { x: x + 0.2, y: 2.8, w: 3.9, h: 0.4, text: "SAI（统一的 C 接口）", size: 10, bold: true, fill: C.teal, color: C.white, line: null });
      } else {
        xs.forEach((a) => xs.forEach((b) => k.line(s, a + 0.55, 2.37, b + 0.55, 3.55, "94A3B8", 1)));
      }
      xs.forEach((bx, i) => k.box(s, { x: bx, y: 3.55, w: 1.1, h: 0.55, text: sdk[i], size: 8.5, fill: withSai ? C.tealBg : "E2E8F0", color: withSai ? C.tealD : C.body, line: null }));
    };
    panel(0.55, "没有 SAI：每个 NOS 要适配每家 SDK", false);
    panel(5.15, "有了 SAI：各自只对接一次", true);
    k.arrow(s, 4.9, 2.85, 5.12, 2.85, C.teal, 2);
    k.punch(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, label: "一句话", labelW: 0.8, size: 12.5, text: "SAI 把 N × M 的适配工作，变成了 N + M" });
  }

  // 5 WHAT IS SAI
  {
    const s = k.content("PART A  ·  02  ·  WHAT IS SAI", "SAI 是什么：Switch Abstraction Interface");
    const cards = [
      ["LuFileCode", "一套 C 头文件", "saiswitch.h · saiport.h · sairoute.h · saineighbor.h……每个功能一个头文件，只定义接口，不含实现。"],
      ["LuFactory", "由芯片厂商实现", "每家 ASIC 厂商提供自己的 libsai.so，内部再调用自家 SDK 去操作芯片寄存器和表项。"],
      ["LuGlobe", "OCP 开放标准", "2015 年由微软等在 OCP（开放计算项目）提出，在 GitHub opencomputeproject/SAI 开源维护。"],
      ["LuRepeat", "上层与芯片解耦", "SONiC 用它，其他网络操作系统也可以用；换一家芯片，上层代码基本不用改。"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, h1, d] = cards[i];
      await k.card(s, { x: i % 2 ? 5.075 : 0.55, y: i < 2 ? 1.45 : 3.3, w: 4.375, h: 1.7, ic, title: h1, titleSize: 13, bodySize: 10, body: d });
    }
  }

  // 6 SAI IN SONiC
  {
    const s = k.content("PART A  ·  03  ·  WHERE IT SITS", "SAI 在 SONiC 里的位置");
    const layers = [
      ["orchagent（swss 容器）", C.navy, C.white],
      ["libsairedis：SAI 接口的 Redis 版实现", C.tealBg, C.tealD],
      ["ASIC_DB（Redis 1 号库）", C.white, C.ink],
      ["syncd（syncd 容器）", C.navy, C.white],
      ["libsai.so：厂商实现（lab 中是 libsaivs）", C.tealBg, C.tealD],
      ["厂商 SDK / 驱动", C.white, C.ink],
      ["交换 ASIC", C.teal, C.white],
    ];
    layers.forEach(([n, fill, color], i) => {
      const y = 1.45 + i * 0.5;
      k.box(s, { x: 0.55, y, w: 4.8, h: 0.42, text: n, size: 10, bold: true, fill, color, line: fill === C.white ? C.line : null });
      if (i < 6) k.arrow(s, 2.95, y + 0.42, 2.95, y + 0.5, C.tealD, 1.25);
    });
    await k.iconPanel(s, { x: 5.6, y: 1.45, w: 3.85, h: 1.08, ic: "LuMessageSquare", title: "orchagent「以为」在调 SAI", body: "实际调用的是 sairedis 提供的同名函数，参数被序列化后写进 Redis" });
    await k.iconPanel(s, { x: 5.6, y: 2.66, w: 3.85, h: 1.08, ic: "LuCpu", title: "syncd 才真正调用厂商 SAI", body: "从 Redis 取出请求，翻译 ID 后调用 libsai.so，再把结果写回" });
    await k.iconPanel(s, { x: 5.6, y: 3.87, w: 3.85, h: 1.08, ic: "LuMonitor", title: "lab 中的 libsaivs", body: "用软件模拟 ASIC，前面板口映射成 Linux 网卡，用来学习和测试" });
  }

  // 7 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  OBJECT MODEL", "对象模型", "在 SAI 眼里，交换机就是一堆互相引用的对象");

  // 8 EVERYTHING IS AN OBJECT
  {
    const s = k.content("PART B  ·  04  ·  OBJECTS", "一切皆对象：类型 + 属性");
    await k.card(s, { x: 0.55, y: 1.45, w: 3.6, h: 1.55, ic: "LuBox", title: "对象 = 类型 + 属性", titleSize: 12.5, bodySize: 9.5,
      body: "创建对象、修改属性、删除对象 —— 这就是上层对芯片的全部操作。" });
    await k.card(s, { x: 0.55, y: 3.15, w: 3.6, h: 1.9, ic: "LuKeyRound", title: "两种对象", titleSize: 12.5, bodySize: 9.5, body: [
      br("OID 对象：创建时分配一个 64 位 ID，如 PORT、NEXT_HOP", { breakLine: true }),
      t("Entry 对象：没有 ID，用一组字段做 key，如 ROUTE_ENTRY、NEIGHBOR_ENTRY"),
    ] });
    k.table(s, [
      ["对象类型（省略 SAI_OBJECT_TYPE_）", "数量", "种类"],
      ["QUEUE", "672", "OID"], ["PORT", "33", "OID"], ["ROUTE_ENTRY", "25", "Entry"],
      ["HOSTIF_TRAP", "16", "OID"], ["ROUTER_INTERFACE", "6", "OID"], ["NEIGHBOR_ENTRY", "6", "Entry"],
      ["NEXT_HOP", "5", "OID"], ["NEXT_HOP_GROUP_MEMBER", "4", "OID"], ["FDB_ENTRY", "2", "Entry"], ["NEXT_HOP_GROUP", "1", "OID"],
    ], { x: 4.35, y: 1.45, w: 5.1, colW: [3.1, 0.9, 1.1], rowH: 0.29, fontSize: 9, firstColAccent: true, monoCols: [0, 1] });
    s.addText("lab leaf1 的 ASIC_DB 里共有 40 种对象类型（节选）", { x: 4.35, y: 4.78, w: 5.1, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 9 OID ENCODING
  {
    const s = k.content("PART B  ·  05  ·  OID", "OID：64 位里藏着对象类型");
    s.addText("oid:0x50000000005f7  补齐 16 位十六进制 =", { x: 0.55, y: 1.45, w: 8.9, h: 0.3, fontFace: M, fontSize: 11, color: C.ink, margin: 0 });
    const segs = [["00", "switch 索引", 1.3, "E2E8F0", C.body], ["05", "对象类型", 1.3, C.teal, C.white], ["00", "全局上下文", 1.3, "E2E8F0", C.body], ["00000005f7", "对象序号（40 位）", 2.6, C.navy, C.tealL]];
    let x = 0.55;
    segs.forEach(([v, n, w, fill, color]) => {
      k.box(s, { x, y: 1.85, w, h: 0.55, text: v, font: M, size: 15, bold: true, fill, color, line: null, radius: 0.03 });
      s.addText(n, { x, y: 2.45, w, h: 0.25, fontFace: B, fontSize: 9, color: C.muted, align: "center", margin: 0 });
      x += w + 0.06;
    });
    s.addText("左边是高位，右边是低位", { x: 6.2, y: 1.45, w: 3.25, h: 0.3, align: "right", fontFace: B, fontSize: 9, color: C.muted, margin: 0 });
    k.table(s, [
      ["lab 中的 OID", "类型码", "对象"],
      ["oid:0x21000000000000", "0x21", "SWITCH"],
      ["oid:0x1000000000004", "0x01", "PORT（Ethernet0）"],
      ["oid:0x3000000000008", "0x03", "VIRTUAL_ROUTER（默认 VR）"],
      ["oid:0x40000000005f5", "0x04", "NEXT_HOP（10.0.1.0）"],
      ["oid:0x50000000005f7", "0x05", "NEXT_HOP_GROUP"],
      ["oid:0x60000000005e9", "0x06", "ROUTER_INTERFACE（Ethernet0）"],
    ], { x: 0.55, y: 2.85, w: 5.55, colW: [2.2, 0.8, 2.55], rowH: 0.3, fontSize: 9, monoCols: [0, 1] });
    k.strip(s, { x: 6.3, y: 2.85, w: 3.15, h: 2.2, size: 9.5, text: [
      br("VID 与 RID", { bold: true, color: C.tealD }),
      br("orchagent 看到的是 VID（sairedis 分配），芯片里用的是 RID（厂商分配）。"),
      br(" ", { fontSize: 4 }),
      t("syncd 用 ASIC_DB 中的 VIDTORID / RIDTOVID 互相翻译。lab 共 1495 条，例如 RIF …5e9 ↔ RID oid:0x600000001。"),
    ] });
  }

  // 10 ATTRIBUTES
  {
    const s = k.content("PART B  ·  06  ·  ATTRIBUTES", "属性：对象的每一个「参数」");
    k.table(s, [
      ["ROUTER_INTERFACE 的属性", "lab 中的值", "标志"],
      ["TYPE", "TYPE_PORT", "必填 · 只能创建时给"],
      ["VIRTUAL_ROUTER_ID", "oid:0x3000000000008", "必填 · 只能创建时给"],
      ["PORT_ID", "oid:0x1000000000004", "TYPE=PORT 时必填"],
      ["SRC_MAC_ADDRESS", "9A:76:F1:B8:0E:7A", "可创建、可修改"],
      ["MTU", "9100", "可创建、可修改"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [1.95, 1.95, 1.7], rowH: 0.36, fontSize: 9, firstColAccent: true, monoCols: [0, 1] });
    s.addText("ASIC_STATE:SAI_OBJECT_TYPE_ROUTER_INTERFACE:oid:0x60000000005e9（属性名省略前缀 SAI_ROUTER_INTERFACE_ATTR_）", { x: 0.55, y: 3.68, w: 5.6, h: 0.4, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.strip(s, { x: 0.55, y: 4.2, w: 5.6, h: 0.85, size: 9.5, text: "想把路由口改成 VLAN 接口？TYPE 是只能创建时给的属性，只能删掉重建 RIF。" });
    const flags = [
      ["MANDATORY_ON_CREATE", "创建时必须给"],
      ["CREATE_ONLY", "只能创建时给，之后不能改"],
      ["CREATE_AND_SET", "创建时可给，之后也能改"],
      ["READ_ONLY", "只能读，如端口的 OPER_STATUS"],
    ];
    flags.forEach(([f, d], i) => {
      const y = 1.45 + i * 0.91;
      k.rect(s, { x: 6.35, y, w: 3.1, h: 0.8 });
      s.addText([br(f, { fontFace: M, bold: true, fontSize: 9.5, color: C.tealD }), t(d, { fontSize: 9.5, color: C.body })], { x: 6.5, y, w: 2.85, h: 0.8, fontFace: B, valign: "middle", margin: 0 });
    });
  }

  // 11 OBJECT GRAPH
  {
    const s = k.content("PART B  ·  07  ·  OBJECT GRAPH", "对象之间互相引用：一条 ECMP 路由的对象图");
    const cols = [
      ["ROUTE_ENTRY", 0.55, 1.35], ["NEXT_HOP_GROUP", 2.15, 1.35], ["NHG_MEMBER", 3.75, 1.3], ["NEXT_HOP", 5.3, 1.45], ["ROUTER_INTF", 6.95, 1.15], ["PORT", 8.3, 1.15],
    ];
    cols.forEach(([n, x, w]) => s.addText(n, { x, y: 1.4, w, h: 0.22, fontFace: M, fontSize: 8, bold: true, color: C.tealD, align: "center", margin: 0 }));
    const ys = [1.75, 2.45, 3.15, 3.85], h = 0.52;
    k.box(s, { x: 0.55, y: 2.6, w: 1.35, h: 0.75, text: "192.168.2.0/24", font: M, size: 8.5, bold: true, fill: C.teal, color: C.white, line: null });
    k.box(s, { x: 2.15, y: 2.6, w: 1.35, h: 0.75, text: "…5f7", font: M, size: 9, bold: true, fill: C.navy, color: C.tealL, line: null });
    k.arrow(s, 1.9, 2.975, 2.15, 2.975, C.tealD, 1.75);
    const mem = ["…5f8", "…5f9", "…5fa", "…5fb"], nh = ["…5f5\n10.0.1.0", "…5f4\n10.0.2.0", "…5f3\n10.0.3.0", "…5f6\n10.0.4.0"];
    const rif = ["…5e9", "…5ea", "…5eb", "…5ec"], port = ["Ethernet0", "Ethernet4", "Ethernet8", "Ethernet12"];
    ys.forEach((y, i) => {
      k.arrow(s, 3.75, y + h / 2, 3.5, 2.975, C.line, 1);
      k.box(s, { x: 3.75, y, w: 1.3, h, text: mem[i], font: M, size: 8.5, fill: C.white, line: C.line });
      k.arrow(s, 5.05, y + h / 2, 5.3, y + h / 2, C.tealD, 1.25);
      k.box(s, { x: 5.3, y, w: 1.45, h, text: nh[i], font: M, size: 8, fill: C.tealBg, color: C.tealD, line: null });
      k.arrow(s, 6.75, y + h / 2, 6.95, y + h / 2, C.tealD, 1.25);
      k.box(s, { x: 6.95, y, w: 1.15, h, text: rif[i], font: M, size: 8.5, fill: C.white, line: C.line });
      k.arrow(s, 8.1, y + h / 2, 8.3, y + h / 2, C.tealD, 1.25);
      k.box(s, { x: 8.3, y, w: 1.15, h, text: port[i], font: M, size: 8, fill: C.navy, color: C.white, line: null });
    });
    s.addText("成员指向组（GROUP_ID），也指向下一跳（NEXT_HOP_ID）", { x: 2.15, y: 3.45, w: 1.45, h: 0.9, fontFace: B, fontSize: 7.5, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.punch(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.55, label: "规则", labelW: 0.6, size: 11, text: "被引用的对象必须先建、后删 —— orchagent 里大量「等依赖」的逻辑都源于此" });
  }

  // 12 ENTRY OBJECTS
  {
    const s = k.content("PART B  ·  08  ·  ENTRY OBJECTS", "Entry 对象：用一组字段当 key");
    k.table(s, [
      ["对象", "key 由哪些字段组成", "主要属性"],
      ["ROUTE_ENTRY", "switch_id + vr + dest（前缀）", "NEXT_HOP_ID · PACKET_ACTION"],
      ["NEIGHBOR_ENTRY", "switch_id + rif + ip", "DST_MAC_ADDRESS"],
      ["FDB_ENTRY", "switch_id + mac + bvid（VLAN / bridge）", "BRIDGE_PORT_ID · TYPE"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.8, 3.9, 3.2], rowH: 0.36, fontSize: 9.5, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 0.55, y: 3.05, w: 5.9, h: 2.0, size: 8, file: "leaf1$ redis-cli -n 1 hgetall '<NEIGHBOR_ENTRY key>'", src: `
// key：没有 OID，而是一段 JSON
ASIC_STATE:SAI_OBJECT_TYPE_NEIGHBOR_ENTRY:
  {"ip":"[[10.0.1.0]]","rif":"[[oid:0x60000000005e9]]",
   "switch_id":"oid:0x21000000000000"}
// value：
SAI_NEIGHBOR_ENTRY_ATTR_DST_MAC_ADDRESS  72:98:2F:41:C2:CC` });
    k.punch(s, { x: 6.65, y: 3.05, w: 2.8, h: 2.0, label: "注意", size: 11.5, text: "Entry 对象没有 OID，别的对象无法引用它；删除时必须给出完整的 key。" });
  }

  // 13 SWITCH OBJECT
  {
    const s = k.content("PART B  ·  09  ·  SWITCH", "Switch：所有对象的根");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "/var/log/swss/sairedis.rec 开头（省略时间戳，长行折行）", src: `
a|INIT_VIEW
A|SAI_STATUS_SUCCESS
c|SAI_OBJECT_TYPE_SWITCH:[[oid:0x21000000000000]]
   |SAI_SWITCH_ATTR_INIT_SWITCH=true
   |SAI_SWITCH_ATTR_SRC_MAC_ADDRESS=9A:76:F1:B8:0E:7A
   |SAI_SWITCH_ATTR_PORT_STATE_CHANGE_NOTIFY=0x58c3342a6580
g|SAI_OBJECT_TYPE_SWITCH:oid:0x21000000000000
   |SAI_SWITCH_ATTR_DEFAULT_VIRTUAL_ROUTER_ID=oid:0x0
G|SAI_STATUS_SUCCESS
   |SAI_SWITCH_ATTR_DEFAULT_VIRTUAL_ROUTER_ID=[[oid:0x3000000000008]]
c|SAI_OBJECT_TYPE_ROUTER_INTERFACE:oid:0x6000000000137
   |...VIRTUAL_ROUTER_ID=oid:0x3000000000008
   |...TYPE=SAI_ROUTER_INTERFACE_TYPE_LOOPBACK` });
    k.rows(s, [
      ["第一个创建的对象", "INIT_SWITCH=true 让 SAI 初始化芯片"],
      ["自动生成默认对象", "默认 VR、CPU 端口、各端口和队列"],
      ["用 get 读回 OID", "例如默认 VR = oid:0x3000000000008"],
      ["其他对象都挂在下面", "Entry 对象的 key 里都有 switch_id"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.82, gap: 0.1, hot: [1], titleSize: 10.5, bodySize: 9 });
  }

  // 14 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  API", "API 与调用", "函数表、CRUD、bulk、返回码，以及反方向的通知");

  // 15 API STYLE
  {
    const s = k.content("PART C  ·  10  ·  API STYLE", "SAI API 长什么样");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 3.6, size: 8.5, file: "SAI API 调用方式（示意）", src: `
// 1. 按功能取「函数表」
sai_route_api_t *sai_route_api;
sai_api_query(SAI_API_ROUTE, (void **)&sai_route_api);

// 2. 每类对象都只有四种操作
sai_route_api->[[create_route_entry]](&entry, n, attrs);
sai_route_api->[[remove_route_entry]](&entry);
sai_route_api->[[set_route_entry_attribute]](&entry, &attr);
sai_route_api->[[get_route_entry_attribute]](&entry, n, attrs);

// 3. OID 对象：create 时通过出参拿到 ID
sai_next_hop_api->create_next_hop(&nh_id, switch_id, n, attrs);` });
    await k.card(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.13, title: "API = 函数表", titleSize: 12, bodySize: 9, body: "orchagent 启动时用 sai_api_query 一次性取好" });
    await k.card(s, { x: 6.15, y: 2.68, w: 3.3, h: 1.13, title: "CRUD 四件套", titleSize: 12, bodySize: 9, body: "create / remove / set / get，所有对象都一样" });
    await k.card(s, { x: 6.15, y: 3.91, w: 3.3, h: 1.14, title: "属性列表传参", titleSize: 12, bodySize: 9, body: "sai_attribute_t = id + value，一次可带多个" });
  }

  // 16 REAL CODE
  {
    const s = k.content("PART C  ·  11  ·  REAL CODE", "orchagent 真实代码：创建一个下一跳");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "orchagent/neighorch.cpp  NeighOrch::addNextHop()（节选）", src: `
// ① 组属性列表：类型、IP、出接口 RIF
next_hop_attr.id = SAI_NEXT_HOP_ATTR_TYPE;
next_hop_attr.value.s32 = SAI_NEXT_HOP_TYPE_IP;
next_hop_attrs.push_back(next_hop_attr);
next_hop_attr.id = SAI_NEXT_HOP_ATTR_IP;
copy(next_hop_attr.value.ipaddr, nexthop.ip_address);
next_hop_attrs.push_back(next_hop_attr);
next_hop_attr.id = SAI_NEXT_HOP_ATTR_ROUTER_INTERFACE_ID;
next_hop_attr.value.oid = rif_id;
next_hop_attrs.push_back(next_hop_attr);
// ② 调用 SAI create
sai_status_t status = sai_next_hop_api->[[create_next_hop]](
    &next_hop_id, gSwitchId, (uint32_t)next_hop_attrs.size(),
    next_hop_attrs.data());
// ③ 处理返回码
if (status != SAI_STATUS_SUCCESS) {
    ... handleSaiCreateStatus(SAI_API_NEXT_HOP, status);
}` });
    k.code(s, { x: 6.35, y: 1.45, w: 3.1, h: 2.05, size: 7.5, file: "结果：ASIC_DB", src: `
NEXT_HOP:[[oid:0x40000000005f5]]
 TYPE  SAI_NEXT_HOP_TYPE_IP
 IP    10.0.1.0
 ROUTER_INTERFACE_ID
       oid:0x60000000005e9` });
    k.strip(s, { x: 6.35, y: 3.65, w: 3.1, h: 1.4, size: 9.5, text: "代码里的三个属性，一一对应 ASIC_DB 中的三个字段；OID 由 create 的出参返回。" });
  }

  // 17 BULK
  {
    const s = k.content("PART C  ·  12  ·  BULK API", "Bulk：一次调用下发一批对象");
    k.code(s, { x: 0.55, y: 1.45, w: 5.9, h: 3.6, size: 7.5, file: "sairedis.rec：一个 ECMP 组的诞生（03:34:43，精简）", src: `
c|SAI_OBJECT_TYPE_NEXT_HOP_GROUP:[[oid:0x50000000005f7]]
   |TYPE=SAI_NEXT_HOP_GROUP_TYPE_DYNAMIC_UNORDERED_ECMP
[[C]]|SAI_OBJECT_TYPE_NEXT_HOP_GROUP_MEMBER
   ||oid:0x2d0000000005f8|GROUP_ID=…5f7|NEXT_HOP_ID=…5f5
   ||oid:0x2d0000000005f9|GROUP_ID=…5f7|NEXT_HOP_ID=…5f4
   ||oid:0x2d0000000005fa|GROUP_ID=…5f7|NEXT_HOP_ID=…5f3
   ||oid:0x2d0000000005fb|GROUP_ID=…5f7|NEXT_HOP_ID=…5f6
[[C]]|SAI_OBJECT_TYPE_ROUTE_ENTRY
   ||{"dest":"10.255.2.2/32",...}|NEXT_HOP_ID=…5f7
   ||{"dest":"192.168.2.0/24",...}|NEXT_HOP_ID=…5f7` });
    k.rows(s, [
      ["为什么要 bulk", "路由动辄几万条，逐条调用太慢"],
      ["orchagent 怎么用", "Bulker 攒一批 → flush → 逐条看结果"],
      ["记录里怎么认", "大写 C / R / S；|| 分隔多个对象"],
    ], { x: 6.65, y: 1.45, w: 2.8, rowH: 1.1, gap: 0.15, hot: [0], titleSize: 10.5, bodySize: 9 });
  }

  // 18 STATUS CODES
  {
    const s = k.content("PART C  ·  13  ·  STATUS CODES", "返回码：orchagent 怎么处理 create 失败");
    k.table(s, [
      ["SAI 返回码", "含义", "handleSaiCreateStatus 的处理"],
      ["SUCCESS", "成功", "task_success"],
      ["ITEM_ALREADY_EXISTS", "对象已存在", "当作成功（打 NOTICE）"],
      ["ITEM_NOT_FOUND · ADDR_NOT_FOUND · OBJECT_IN_USE", "create 时不该出现", "当作成功（打 WARN）"],
      ["TABLE_FULL · NO_MEMORY\nINSUFFICIENT_RESOURCES\nNV_STORAGE_FULL", "资源不够", "task_need_retry：留在队列里下轮重试"],
      ["其他：FAILURE、NOT_SUPPORTED 等", "真的失败", "handleSaiFailure：打 ERR、发事件、触发 SAI dump → task_failed"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [3.6, 1.6, 3.7], rowH: [0.32, 0.32, 0.32, 0.45, 0.45, 0.45], fontSize: 9, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 0.55, y: 3.95, w: 8.9, h: 1.1, size: 8, file: "lab leaf1 /var/log/syslog（真实报错，排障一讲会追到根因）", src: `
ERR #orchagent: :- handleSaiFailure: Encountered failure in [[create]] operation,
    SAI API: [[SAI_API_HOSTIF]], status: [[SAI_STATUS_FAILURE]]` });
  }

  // 19 NOTIFICATIONS
  {
    const s = k.content("PART C  ·  14  ·  NOTIFICATIONS", "反方向：芯片主动通知上层");
    k.box(s, { x: 0.55, y: 1.5, w: 2.0, h: 0.5, text: "orchagent", font: M, size: 10, bold: true, fill: C.navy, color: C.tealL, line: null });
    k.box(s, { x: 0.55, y: 3.9, w: 2.0, h: 0.5, text: "ASIC / SAI", font: M, size: 10, bold: true, fill: C.teal, color: C.white, line: null });
    k.arrow(s, 1.1, 2.0, 1.1, 3.9, C.navy, 2);
    k.arrow(s, 2.0, 3.9, 2.0, 2.0, C.teal, 2, "dash");
    s.addText("调用\ncreate / set", { x: 0.0, y: 2.6, w: 1.05, h: 0.6, fontFace: B, fontSize: 8, color: C.body, align: "right", margin: 0 });
    s.addText("通知\n（回调）", { x: 2.08, y: 2.6, w: 0.9, h: 0.6, fontFace: B, fontSize: 8, bold: true, color: C.tealD, margin: 0 });
    k.table(s, [
      ["通知", "什么时候发"],
      ["port_state_change", "端口 up / down"],
      ["fdb_event", "MAC 学到、老化、移动"],
      ["switch_shutdown_request", "芯片出严重故障"],
    ], { x: 3.2, y: 1.45, w: 6.25, colW: [2.6, 3.65], rowH: 0.33, fontSize: 9.5, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 3.2, y: 2.95, w: 6.25, h: 1.25, size: 7.5, file: "sairedis.rec：把 Ethernet0 shutdown 时收到的通知（排障一讲的案例）", src: `
n|port_state_change|[{"port_error_status":"SAI_PORT_ERROR_STATUS_MAC_LOCAL_FAULT",
  "port_id":"[[oid:0x1000000000004]]","port_state":"[[SAI_PORT_OPER_STATUS_DOWN]]"}]` });
    k.strip(s, { x: 3.2, y: 4.35, w: 6.25, h: 0.7, size: 9, text: "注册方式：创建 switch 时把回调函数作为属性传进去，如 PORT_STATE_CHANGE_NOTIFY（见第 13 页）" });
  }

  // 20 DIVIDER D
  k.divider("div_pipe.jpg", "PART D  ·  SAIREDIS & SYNCD", "sairedis 与 syncd", "SONiC 为什么不让 orchagent 直接调用厂商 SAI？");

  // 21 WHY TWO PROCESSES
  {
    const s = k.content("PART D  ·  15  ·  WHY SPLIT", "为什么拆成两个进程");
    const items = [
      ["LuShieldCheck", "故障隔离", "厂商 SDK 崩溃只影响 syncd，orchagent 的业务状态还在"],
      ["LuEye", "状态可见", "ASIC_DB 就是「芯片里有什么」的完整镜像，redis-cli 直接看"],
      ["LuVideo", "可录制、可回放", "sairedis.rec 记下每一次调用，问题可以复现"],
      ["LuRefreshCw", "支持 warm reboot", "重启后 syncd 比较新旧视图，只下发差异，业务不断流"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, h1, d] = items[i];
      await k.iconPanel(s, { x: i % 2 ? 5.075 : 0.55, y: i < 2 ? 1.45 : 2.65, w: 4.375, h: 1.05, ic, title: h1, body: d });
    }
    k.punch(s, { x: 0.55, y: 3.9, w: 8.9, h: 1.15, label: "代价", size: 12.5, text: "多了一跳进程间通信。所以 SONiC 用 bulk 接口批量下发，并支持同步 / 异步两种模式来权衡时延与可靠性。" });
  }

  // 22 JOURNEY
  {
    const s = k.content("PART D  ·  16  ·  ONE CALL", "一次 create_next_hop 的旅程");
    const lanes = [["orchagent", 1.2], ["sairedis", 2.95], ["ASIC_DB", 4.75], ["syncd", 6.55], ["libsai / ASIC", 8.45]];
    lanes.forEach(([n, cx], i) => {
      k.box(s, { x: cx - 0.7, y: 1.45, w: 1.4, h: 0.42, text: n, font: M, size: 9, bold: true, fill: i === 2 ? C.white : i === 4 ? C.teal : C.navy, color: i === 2 ? C.ink : C.white, line: i === 2 ? C.line : null });
      k.line(s, cx, 1.87, cx, 4.75, C.line, 1, "dash");
    });
    const X = lanes.map((l) => l[1]);
    const steps = [
      [0, 1, "① 调 create_next_hop()"],
      [1, 2, "② 分配 VID …5f5，序列化写入"],
      [2, 3, "③ syncd 取出请求"],
      [3, 4, "④ 调厂商 SAI，拿到 RID，记下 VID↔RID"],
      [3, 1, "⑤ 返回状态（同步模式）"],
      [1, 0, "⑥ orchagent 拿到结果"],
    ];
    steps.forEach(([a, b, label], i) => {
      const y = 2.3 + i * 0.42;
      k.arrow(s, X[a], y, X[b], y, b > a ? C.teal : C.tealD, 1.5);
      const lx = Math.min(X[a], X[b]);
      s.addText(label, { x: lx + 0.05, y: y - 0.24, w: Math.abs(X[b] - X[a]) - 0.1 < 1.6 ? 2.6 : Math.abs(X[b] - X[a]) - 0.1, h: 0.22, fontFace: B, fontSize: 8.5, bold: true, color: C.ink, margin: 0 });
    });
    s.addText("lab 中 orchagent 和 syncd 都带 -s 参数（同步模式）：每次调用都等 syncd 返回真实结果。", { x: 0.55, y: 4.8, w: 8.9, h: 0.25, fontFace: B, fontSize: 9, italic: true, color: C.muted, margin: 0 });
  }

  // 23 ASIC_DB
  {
    const s = k.content("PART D  ·  17  ·  ASIC_DB", "ASIC_DB 里存了什么");
    k.table(s, [
      ["key", "内容"],
      ["ASIC_STATE:<类型>:<OID/key>", "每个 SAI 对象一个 hash，字段 = 属性"],
      ["VIDTORID / RIDTOVID", "VID 与 RID 的双向映射"],
      ["TEMP_ASIC_STATE:…", "apply view 之前的临时视图"],
    ], { x: 0.55, y: 1.45, w: 4.3, colW: [2.2, 2.1], rowH: 0.45, fontSize: 8.5, firstColAccent: true, monoCols: [0] });
    k.strip(s, { x: 0.55, y: 3.45, w: 4.3, h: 1.6, size: 9.5, stack: true, label: "REDIS 库编号", text: [mono("0", { bold: true }), t(" APPL_DB · "), mono("1", { bold: true }), t(" ASIC_DB · "), mono("2", { bold: true }), t(" COUNTERS_DB · "), mono("4", { bold: true }), t(" CONFIG_DB · "), mono("6", { bold: true }), t(" STATE_DB")] });
    k.code(s, { x: 5.05, y: 1.45, w: 4.4, h: 3.6, size: 7.5, file: "leaf1$ 按对象类型统计 ASIC_DB", src: `
$ redis-cli -n 1 --scan --pattern 'ASIC_STATE:*' \\
    | cut -d: -f2 | sort | uniq -c | sort -rn
  672 SAI_OBJECT_TYPE_QUEUE
  416 SAI_OBJECT_TYPE_SCHEDULER_GROUP
  256 SAI_OBJECT_TYPE_INGRESS_PRIORITY_GROUP
   33 SAI_OBJECT_TYPE_PORT
   32 SAI_OBJECT_TYPE_PORT_SERDES
   25 SAI_OBJECT_TYPE_ROUTE_ENTRY
  ...

$ redis-cli -n 1 hlen VIDTORID
[[1495]]` });
  }

  // 24 SAIREDIS.REC
  {
    const s = k.content("PART D  ·  18  ·  RECORDING", "读懂 sairedis.rec 与 swss.rec");
    k.table(s, [
      ["字母", "含义"],
      ["c / r / s", "create / remove / set"],
      ["g / G", "get 请求 / get 响应"],
      ["C / R / S", "bulk create / remove / set"],
      ["n", "芯片发来的通知"],
      ["a / A", "通知 syncd（如 INIT_VIEW）/ 响应"],
      ["q / Q", "能力查询 / 响应"],
      ["p", "计数器轮询配置"],
    ], { x: 0.55, y: 1.45, w: 3.4, colW: [1.0, 2.4], rowH: 0.36, fontSize: 9, firstColAccent: true, monoCols: [0] });
    k.code(s, { x: 4.15, y: 1.45, w: 5.3, h: 1.65, size: 7.5, file: "/var/log/swss/sairedis.rec：orchagent 下发了什么", src: `
[[时间戳]]|[[操作]]|[[类型:OID]]|[[属性=值]]|…
2026-11-30.03:34:28.470410|c|SAI_OBJECT_TYPE_ROUTER_INTERFACE:
  oid:0x60000000005e9|…TYPE=SAI_ROUTER_INTERFACE_TYPE_PORT
  |…PORT_ID=oid:0x1000000000004|…MTU=9100` });
    k.code(s, { x: 4.15, y: 3.25, w: 5.3, h: 1.8, size: 7.5, file: "/var/log/swss/swss.rec：orchagent 收到了什么", src: `
[[时间戳]]|[[表:key]]|[[SET / DEL]]|[[字段:值]]|…
2026-11-30.03:34:43.969191|ROUTE_TABLE:192.168.2.0/24|SET
  |protocol:bgp|nexthop:10.0.1.0,10.0.2.0,10.0.3.0,10.0.4.0
  |ifname:Ethernet0,Ethernet4,Ethernet8,Ethernet12|weight:1,1,1,1` });
  }

  // 25 VIEWS
  {
    const s = k.content("PART D  ·  19  ·  INIT / APPLY VIEW", "INIT / APPLY VIEW：先攒、再比、只改差异");
    k.rows(s, [
      ["orchagent 启动，发 INIT_VIEW", "syncd 进入「攒视图」模式，后续请求只记到临时视图"],
      ["orchagent 把全部状态下发一遍", "端口、RIF、路由……都进入临时视图（TEMP_ASIC_STATE）"],
      ["orchagent 发 APPLY_VIEW", "syncd 比较临时视图与当前硬件视图，只执行差异"],
    ], { x: 0.55, y: 1.45, w: 5.4, rowH: 0.95, gap: 0.12, hot: [2] });
    k.strip(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.0, label: "冷启动", stack: true, size: 9.5, text: "硬件是空的，差异 = 全部，等于全量下发" });
    k.strip(s, { x: 6.15, y: 2.6, w: 3.3, h: 1.0, label: "WARM REBOOT", stack: true, size: 9.5, text: "硬件表项还在，差异很小，业务不中断" });
    k.code(s, { x: 6.15, y: 3.75, w: 3.3, h: 1.3, size: 8, file: "sairedis.rec 第 2–3 行", src: `
a|[[INIT_VIEW]]
A|SAI_STATUS_SUCCESS` });
  }

  // 26 SAI VS
  {
    const s = k.content("PART D  ·  20  ·  VIRTUAL SWITCH", "lab 里的 SAI：libsaivs 虚拟交换机");
    await k.card(s, { x: 0.55, y: 1.45, w: 2.85, h: 2.05, ic: "LuMonitor", title: "软件模拟 ASIC", titleSize: 12, bodySize: 9.5, body: "完整实现 SAI 接口，对象存在内存里；真正的转发由 Linux 内核完成" });
    await k.card(s, { x: 3.575, y: 1.45, w: 2.85, h: 2.05, ic: "LuCable", title: "端口 = Linux 网卡", titleSize: 12, bodySize: 9.5, body: "每个 SAI 端口建一个 tap 口 vEthernetX，绑定容器里的 ethN" });
    await k.card(s, { x: 6.6, y: 1.45, w: 2.85, h: 2.05, ic: "LuTriangleAlert", title: "局限", titleSize: 12, bodySize: 9.5, body: "容量是模拟值，没有真实流水线和性能；lab 计数器 N/A 是因为没开轮询（见 09）" });
    k.code(s, { x: 0.55, y: 3.65, w: 8.9, h: 1.4, size: 7.5, file: "leaf1：容器里只有 eth1–eth6 六条数据链路，其余 26 个端口建 tap 口失败", src: `
$ show interfaces counters      Ethernet0   U   [[N/A]]   N/A   N/A ...
ERR #syncd: :- vs_create_hostif_tap_interface: ifup failed on [[vEthernet24]]
ERR #orchagent: :- handleSaiFailure: Encountered failure in create operation, SAI API: SAI_API_HOSTIF` });
  }

  // 27 HANDS-ON
  {
    const s = k.content("PART E  ·  21  ·  HANDS-ON", "动手：从一条路由，读出整张对象图");
    k.code(s, { x: 0.55, y: 1.45, w: 6.3, h: 3.6, size: 7.5, file: "leaf1（OID 为第一次采集时的快照）", src: `
// ① 路由指向谁
$ redis-cli -n 1 hget 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:{"dest":
    "192.168.2.0/24",...}' SAI_ROUTE_ENTRY_ATTR_NEXT_HOP_ID
[[oid:0x50000000005f7]]           // 类型 0x05 = NEXT_HOP_GROUP
// ② 反查成员：GROUP_ID = …5f7 的 4 个 NHG_MEMBER
oid:0x2d0000000005f8   NEXT_HOP_ID = [[oid:0x40000000005f5]]
// ③ 下一跳
NEXT_HOP …5f5    IP 10.0.1.0   ROUTER_INTERFACE_ID [[oid:0x60000000005e9]]
// ④ RIF
RIF …5e9         TYPE_PORT     PORT_ID [[oid:0x1000000000004]]
// ⑤ 端口 OID → 名字
$ redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0
oid:0x1000000000004              // 就是 Ethernet0` });
    const chain = ["ROUTE 192.168.2.0/24", "NHG …5f7", "MEMBER …5f8", "NEXT_HOP 10.0.1.0", "RIF …5e9", "PORT Ethernet0"];
    chain.forEach((n, i) => {
      const y = 1.45 + i * 0.55;
      k.box(s, { x: 7.05, y, w: 2.4, h: 0.4, text: n, font: M, size: 8.5, bold: true, fill: i === 0 ? C.teal : i === 5 ? C.navy : C.white, color: i === 0 || i === 5 ? C.white : C.ink, line: i === 0 || i === 5 ? null : C.line });
      if (i < 5) k.arrow(s, 8.25, y + 0.4, 8.25, y + 0.55, C.tealD, 1.25);
    });
    s.addText("OID 会变：把 Ethernet0 shutdown 再 startup 后，这个 NHG 先后变成了 …5fd、…602", { x: 7.05, y: 4.75, w: 2.4, h: 0.45, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 28 CHEAT SHEET
  {
    const s = k.content("PART E  ·  22  ·  CHEAT SHEET", "SAI 相关命令速查");
    k.table(s, [
      ["命令", "用途"],
      ["redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*'", "列出所有路由对象"],
      ["redis-cli -n 1 hgetall 'ASIC_STATE:<类型>:<OID>'", "看一个对象的全部属性"],
      ["redis-cli -n 1 hget VIDTORID <VID>", "VID → 芯片里的 RID"],
      ["redis-cli -n 2 hgetall COUNTERS_PORT_NAME_MAP", "端口名 ↔ 端口 OID"],
      ["grep '|c|SAI_OBJECT_TYPE_NEXT_HOP:' /var/log/swss/sairedis.rec", "查某类对象的创建历史"],
      ["grep 'Encountered failure' /var/log/syslog", "查 SAI 调用失败"],
      ["swssloglevel -l INFO -c orchagent", "临时调高 orchagent 日志级别"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [6.0, 2.9], rowH: 0.38, fontSize: 9, monoCols: [0] });
    s.addText("所有命令在 lab leaf1 容器内执行；生产设备上 show / config 命令通常需要 sudo", { x: 0.55, y: 4.65, w: 8.9, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["SAI 是统一接口", "上层不关心是哪家芯片，厂商负责实现 libsai。"],
    ["一切皆对象", "类型 + 属性；OID 对象有 ID，Entry 对象用字段做 key。"],
    ["对象互相引用", "先建被引用的、后删；这是 orchagent「等依赖」的根源。"],
    ["两进程架构", "orchagent → sairedis → ASIC_DB → syncd → 厂商 SAI。"],
    ["会看数据", "ASIC_DB 和 sairedis.rec 告诉你芯片里到底写了什么。"],
  ]);

  // 30 Q&A
  k.qa("cover_sai.jpg", "下一讲", "orchagent 培训", "Orch、Consumer、m_toSync 与重试机制：调用这些 SAI 接口的框架是怎么组织的。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
