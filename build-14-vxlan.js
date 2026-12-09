const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "14-VXLAN-EVPN-Training.pptx");
const k = createKit({ title: "VXLAN / EVPN Training", foot: "VXLAN / EVPN  —  Training" });
const { pres } = k;

// two-line box: bold title + small mono subtitle
function node(s, { x, y, w, h, title, sub, fill = C.white, dark = false, size = 10, subSize = 7.5 }) {
  k.box(s, {
    x, y, w, h, fill, line: dark ? null : C.line,
    text: [br(title, { bold: true, fontSize: size, color: dark ? C.white : C.ink, fontFace: B }), t(sub || "", { fontSize: subSize, fontFace: M, color: dark ? C.tealL : C.tealD })],
  });
}

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_vxlan.jpg", eyebrow: "SONiC TRAINING  ·  FEATURE 14", title: "VXLAN / EVPN", sub: "把二层网络装进 UDP，用 BGP 告诉对端",
    quote: [t("VXLAN 负责"), t("封装", { bold: true, color: C.tealL }), t("，EVPN 负责"), t("发现", { bold: true, color: C.tealL }), t("；SONiC 把两者翻译成一组 SAI 隧道对象。")],
    tags: "VTEP  ·  VNI  ·  vxlanmgrd  ·  VxlanTunnelOrch  ·  fdbsyncd  ·  SAI TUNNEL  ·  FRR EVPN",
    note: "实验在 SONiC Lab spine3 / spine4 上实际执行（2026-12-08 04:39–04:43），结束后已恢复原状",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "概念", "VXLAN 封装、VTEP、VNI\nEVPN Type 2 / 3 / 5", "P3 – P5", "LuPackage"],
    ["B", "SONiC 实现", "配置表、vxlanmgrd、\n各个 Orch 与 SAI 对象", "P6 – P10", "LuLayers"],
    ["C", "实验：两台 spine", "EVPN 会话、IMET 建隧道、\n远端 MAC、L3 VNI", "P11 – P15", "LuFlaskConical"],
    ["D", "排障与速查", "典型问题、命令速查、\n拆除顺序", "P16 – P18", "LuWrench"],
  ], "本讲所有表项与 SAI 记录都来自 spine3 / spine4 的真实输出；Type-5 与数据面转发未在 lab 复现。", 2);

  // 3 DIVIDER A
  k.divider("div_l2.jpg", "PART A  ·  CONCEPTS", "VXLAN 与 EVPN", "封装解决「怎么送过去」，EVPN 解决「送给谁」");

  // 4 ENCAP
  {
    const s = k.content("PART A  ·  01  ·  ENCAPSULATION", "VXLAN 封装：在原始帧外面再包 50 字节");
    const hdr = [
      ["外层 Ethernet", "14 B", 1.45, C.navy],
      ["外层 IPv4", "20 B · src/dst = VTEP", 2.05, C.navy],
      ["UDP", "8 B · dst 4789", 1.4, C.navy],
      ["VXLAN", "8 B · VNI 24 bit", 1.65, C.teal],
      ["原始以太网帧", "inner MAC · payload", 2.4, "475569"],
    ];
    let x = 0.55;
    hdr.forEach(([a, b, w, f]) => {
      k.box(s, { x, y: 1.5, w: w - 0.05, h: 0.75, fill: f, line: null, text: [br(a, { bold: true, fontSize: 10, color: C.white }), t(b, { fontSize: 8, color: "CBD5E1", fontFace: M })] });
      x += w;
    });
    k.line(s, 0.55, 2.4, 7.05, 2.4, C.tealD, 1);
    s.addText("VXLAN 新增 50 字节（外层不带 VLAN tag 时）：underlay MTU 至少要比 overlay 大 50 字节", { x: 0.55, y: 2.45, w: 6.5, h: 0.25, fontFace: B, fontSize: 8.5, italic: true, color: C.tealD, align: "center", margin: 0 });
    await k.card(s, { x: 0.55, y: 2.95, w: 2.9, h: 2.1, ic: "LuServer", title: "VTEP", titleSize: 13, bodySize: 9.5, body: "隧道端点：负责封装和解封装。SONiC 里就是一条 VXLAN_TUNNEL，src_ip 通常取 Loopback0 地址。" });
    await k.card(s, { x: 3.55, y: 2.95, w: 2.9, h: 2.1, ic: "LuTag", title: "VNI", titleSize: 13, bodySize: 9.5, body: "24 位的网段编号，约 1600 万个，远多于 VLAN 的 4094 个。一个 VNI 对应本地的一个 VLAN（L2）或一个 VRF（L3）。" });
    await k.card(s, { x: 6.55, y: 2.95, w: 2.9, h: 2.1, ic: "LuLayers", title: "Underlay / Overlay", titleSize: 12, bodySize: 9.5, body: "底层就是普通 IP 路由，只需让各 VTEP 地址互通。上层才是租户的二层 / 三层网络。" });
  }

  // 5 VNI + ROUTE TYPES
  {
    const s = k.content("PART A  ·  02  ·  VNI & ROUTE TYPES", "L2 VNI、L3 VNI 与三种 EVPN 路由");
    k.table(s, [
      ["", "L2 VNI", "L3 VNI"],
      ["绑定对象", "VLAN", "VRF"],
      ["解决什么", "同网段跨 VTEP 互通", "跨网段路由（对称 IRB）"],
      ["SONiC 配置", "VXLAN_TUNNEL_MAP", "VRF|<name> 的 vni 字段"],
      ["SAI 映射", "VNI_TO_VLAN_ID", "VNI_TO_VIRTUAL_ROUTER_ID"],
    ], { x: 0.55, y: 1.45, w: 4.3, colW: [1.0, 1.55, 1.75], rowH: 0.42, fontSize: 8.5, firstColAccent: true });
    k.table(s, [
      ["类型", "含义", "SONiC 落点"],
      ["Type 2", "MAC / IP 通告：某个 MAC 在哪个 VTEP 后面", "VXLAN_FDB_TABLE"],
      ["Type 3", "IMET：我在这个 VNI 里，BUM 流量发给我", "VXLAN_REMOTE_VNI_TABLE"],
      ["Type 5", "IP 前缀：VRF 路由带 L3 VNI 和 router MAC", "ROUTE_TABLE:<vrf>"],
    ], { x: 5.05, y: 1.45, w: 4.4, colW: [0.7, 2.05, 1.65], rowH: 0.52, fontSize: 8.5, firstColAccent: true, monoCols: [2] });
    k.strip(s, { x: 0.55, y: 3.75, w: 4.3, h: 1.3, size: 9, text: [br("BUM 怎么发", { bold: true, color: C.tealD }), t("SONiC EVPN 只支持 ingress replication（头端复制）：收到几条 Type-3，就向几个远端 VTEP 各发一份。")] });
    k.strip(s, { x: 5.05, y: 3.75, w: 4.4, h: 1.3, size: 9, text: [br("lab 里看到的", { bold: true, color: C.tealD }), t("Type 2 / 3 均在 spine3 / spine4 上实际收发（第 12–14 页）。Type 5 取自 HLD 与 routeorch.cpp 的 vni_label / router_mac 字段，未在 lab 复现。")] });
  }

  // 6 DIVIDER B
  k.divider("div_arch.jpg", "PART B  ·  IN SONiC", "配置到芯片的链路", "三张 CONFIG_DB 表、六个 Orch、七个 SAI 对象");

  // 7 CONFIG TABLES
  {
    const s = k.content("PART B  ·  01  ·  CONFIG", "配置：四条命令，三张 VXLAN 表");
    k.code(s, { x: 0.55, y: 1.45, w: 3.9, h: 2.35, size: 7.5, file: "spine3（12-08 04:39:18）", src: `
$ config vlan add 100
$ config vxlan add [[vtep]] 10.255.1.3
$ config vxlan evpn_nvo add [[nvo]] vtep
$ config vxlan map add vtep 100 [[10100]]

# L3 VNI（第 15 页）
$ config vrf add Vrf-evpn
$ config vrf add_vrf_vni_map Vrf-evpn 10999` });
    k.table(s, [
      ["CONFIG_DB 键", "字段", "写入的 APPL_DB 表"],
      ["VXLAN_TUNNEL|vtep", "src_ip 10.255.1.3", "VXLAN_TUNNEL_TABLE"],
      ["VXLAN_EVPN_NVO|nvo", "source_vtep vtep", "VXLAN_EVPN_NVO_TABLE"],
      ["VXLAN_TUNNEL_MAP|vtep|\nmap_10100_Vlan100", "vlan Vlan100\nvni 10100", "VXLAN_TUNNEL_MAP_TABLE"],
      ["VRF|Vrf-evpn", "vni 10999", "VXLAN_VRF_TABLE"],
    ], { x: 4.65, y: 1.45, w: 4.8, colW: [1.7, 1.35, 1.75], rowH: 0.4, fontSize: 7.5, monoCols: [0, 1, 2] });
    k.code(s, { x: 0.55, y: 3.95, w: 8.9, h: 1.1, size: 7.5, file: "swss.rec：vxlanmgrd 依次写入 APPL_DB（VXLAN_VRF_TABLE 则由 vrfmgrd 写入）", src: `
04:39:19.364784|VXLAN_TUNNEL_TABLE:vtep|SET|src_ip:10.255.1.3
04:39:19.721613|VXLAN_EVPN_NVO_TABLE:nvo|SET|source_vtep:vtep
04:39:20.078657|[[VXLAN_TUNNEL_MAP_TABLE]]:vtep:map_10100_Vlan100|SET|vlan:Vlan100|vni:10100` });
  }

  // 8 COMPONENTS
  {
    const s = k.content("PART B  ·  02  ·  COMPONENTS", "全景：两条路径汇到 orchagent");
    node(s, { x: 0.55, y: 1.5, w: 1.35, h: 0.65, title: "CONFIG_DB", sub: "VXLAN_*", fill: C.tealBg });
    node(s, { x: 2.25, y: 1.5, w: 1.6, h: 0.65, title: "vxlanmgrd", sub: "cfgmgr/vxlanmgr.cpp", dark: true, fill: C.navy });
    node(s, { x: 4.2, y: 1.5, w: 1.85, h: 0.65, title: "APPL_DB（配置类）", sub: "TUNNEL / MAP / NVO", fill: C.tealBg });
    node(s, { x: 0.55, y: 2.55, w: 1.35, h: 0.7, title: "FRR", sub: "bgpd + zebra", dark: true, fill: C.navy });
    node(s, { x: 2.25, y: 2.55, w: 1.6, h: 0.7, title: "Linux 内核", sub: "vtep-100 ∈ Bridge", fill: C.white });
    node(s, { x: 2.25, y: 3.6, w: 1.6, h: 0.65, title: "fdbsyncd", sub: "fdbsyncd/fdbsync.cpp", dark: true, fill: C.navy });
    node(s, { x: 4.2, y: 3.6, w: 1.85, h: 0.65, title: "APPL_DB（远端类）", sub: "REMOTE_VNI / VXLAN_FDB", fill: C.tealBg });
    k.rect(s, { x: 6.4, y: 1.5, w: 1.6, h: 2.75, fill: C.navy, line: null });
    s.addText([br("orchagent", { bold: true, fontSize: 11, color: C.white, fontFace: B, paraSpaceAfter: 4 }),
      ...["VxlanTunnelOrch", "EvpnNvoOrch", "VxlanTunnelMapOrch", "VxlanVrfMapOrch", "EvpnRemoteVni*", "FdbOrch"].map((o, i, a) => (i < a.length - 1 ? br : t)(o, { fontSize: 7.5, fontFace: M, color: C.tealL }))],
      { x: 6.48, y: 1.5, w: 1.5, h: 2.75, align: "center", valign: "middle", margin: 0 });
    node(s, { x: 8.3, y: 2.5, w: 1.15, h: 0.75, title: "ASIC_DB", sub: "→ syncd", fill: C.tealBg });
    k.arrow(s, 1.9, 1.825, 2.23, 1.825); k.arrow(s, 3.85, 1.825, 4.18, 1.825); k.arrow(s, 6.05, 1.825, 6.38, 1.825);
    k.arrow(s, 3.05, 2.15, 3.05, 2.53);
    k.arrow(s, 1.9, 2.8, 2.23, 2.8); k.arrow(s, 2.23, 3.0, 1.92, 3.0);
    k.arrow(s, 3.05, 3.25, 3.05, 3.58); k.arrow(s, 3.85, 3.925, 4.18, 3.925); k.arrow(s, 6.05, 3.925, 6.38, 3.925);
    k.arrow(s, 8.0, 2.875, 8.28, 2.875);
    s.addText("建 vtep 设备", { x: 3.1, y: 2.22, w: 1.1, h: 0.25, fontFace: B, fontSize: 7.5, color: C.muted, margin: 0 });
    s.addText("远端 fdb", { x: 3.1, y: 3.3, w: 1.0, h: 0.25, fontFace: B, fontSize: 7.5, color: C.muted, margin: 0 });
    s.addText("读 VNI / 写远端", { x: 0.55, y: 3.3, w: 1.6, h: 0.25, fontFace: B, fontSize: 7.5, color: C.muted, margin: 0 });
    k.strip(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.6, size: 9.5, text: [t("上半是配置驱动：", { bold: true, color: C.tealD }), t("本地 VTEP 和 VNI 映射。"), t("   下半是控制面驱动：", { bold: true, color: C.tealD }), t("远端 VTEP 与远端 MAC，经内核 bridge fdb 中转。")] });
  }

  // 9 CODE
  {
    const s = k.content("PART B  ·  03  ·  CODE", "两段关键代码：内核设备与延迟建隧道");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.5, size: 7.5, file: "cfgmgr/vxlanmgr.cpp  VxlanMgr::createVxlanNetdevice()（节选）", src: `
vxlan_dev_name = std::string("") + std::string(vxlanTunnelName) + "-" +
                 std::string(vlan_id);                                   // 例如 vtep-100
// ip link add <vxlan_dev_name> type vxlan id <vni> local <src_ip> remote <dst_ip>
// ip link set <vxlan_dev_name> master DOT1Q_BRIDGE_NAME
// bridge vlan add vid <vlan_id> untagged pvid dev <vxlan_dev_name>
// bridge link set dev <vxlan_dev_name> learning off` });
    k.code(s, { x: 0.55, y: 3.1, w: 5.6, h: 1.95, size: 7.5, file: "orchagent/vxlanorch.cpp  VxlanTunnelMapOrch::addOperation()", src: `
if (!tunnel_obj->[[isActive]]())
{
    //@Todo, currently only decap mapper is allowed
    uint8_t mapper_list = 0;
    TUNNELMAP_SET_VLAN(mapper_list);
    TUNNELMAP_SET_VRF(mapper_list);
    bool tunnel_created = tunnel_obj->[[createTunnelHw]](mapper_list,
                                        TUNNEL_MAP_USE_DEDICATED_ENCAP_DECAP);
...
create_tunnel_map_entry(MAP_T::VNI_TO_VLAN_ID, tunnel_map_id, vni_id, vlan_id);` });
    k.strip(s, { x: 6.35, y: 3.1, w: 3.1, h: 1.95, size: 9, text: [br("延迟创建", { bold: true, color: C.tealD }), t("VxlanTunnelOrch 收到 VXLAN_TUNNEL_TABLE 时只建软件对象（19.365 打印 was added）。第一条 VNI map 到达时才 createTunnelHw，20.079 起下发 SAI。")] });
  }

  // 10 SAI OBJECTS
  {
    const s = k.content("PART B  ·  04  ·  SAI OBJECTS", "SAI 对象：一个 VTEP 加一个 VNI 建出 7 个对象");
    const mp = (x, y, a, b, hot) => k.box(s, { x, y, w: 1.65, h: 0.6, fill: hot ? C.tealBg : C.white, line: C.line, text: [br("TUNNEL_MAP", { bold: true, fontSize: 8.5, color: C.ink, fontFace: M }), t(a, { fontSize: 7.5, color: hot ? C.tealD : C.muted, fontFace: M })] });
    mp(0.55, 1.5, "VNI_TO_VIRTUAL_ROUTER_ID");
    mp(0.55, 2.3, "VNI_TO_VLAN_ID", null, true);
    mp(4.35, 1.5, "VIRTUAL_ROUTER_ID_TO_VNI");
    mp(4.35, 2.3, "VLAN_ID_TO_VNI");
    k.box(s, { x: 2.45, y: 1.6, w: 1.7, h: 1.2, fill: C.navy, line: null, text: [br("TUNNEL", { bold: true, fontSize: 11, color: C.white, fontFace: M }), br("TYPE_VXLAN · P2MP", { fontSize: 7.5, color: C.tealL, fontFace: M }), t("src 10.255.1.3", { fontSize: 7.5, color: C.tealL, fontFace: M })] });
    k.arrow(s, 2.43, 1.95, 2.22, 1.8, C.teal, 1.25); k.arrow(s, 2.43, 2.45, 2.22, 2.6, C.teal, 1.25);
    k.arrow(s, 4.17, 1.95, 4.33, 1.8, C.teal, 1.25); k.arrow(s, 4.17, 2.45, 4.33, 2.6, C.teal, 1.25);
    s.addText("DECAP_MAPPERS", { x: 0.55, y: 2.93, w: 1.65, h: 0.2, fontFace: M, fontSize: 7, color: C.muted, align: "center", margin: 0 });
    s.addText("ENCAP_MAPPERS", { x: 4.35, y: 2.93, w: 1.65, h: 0.2, fontFace: M, fontSize: 7, color: C.muted, align: "center", margin: 0 });
    k.box(s, { x: 0.55, y: 3.45, w: 1.65, h: 0.75, fill: C.teal, line: null, text: [br("TUNNEL_MAP_ENTRY", { bold: true, fontSize: 8, color: C.white, fontFace: M }), t("VNI 10100 → VLAN 100", { fontSize: 7.5, color: C.white, fontFace: M })] });
    k.arrow(s, 0.8, 3.43, 0.8, 2.92, C.tealD, 1.5);
    k.box(s, { x: 2.45, y: 3.45, w: 1.7, h: 0.75, fill: C.white, line: C.line, text: [br("TUNNEL_TERM_", { bold: true, fontSize: 8, color: C.ink, fontFace: M }), br("TABLE_ENTRY", { bold: true, fontSize: 8, color: C.ink, fontFace: M }), t("P2MP · DST 10.255.1.3", { fontSize: 7, color: C.tealD, fontFace: M })] });
    k.arrow(s, 3.3, 3.43, 3.3, 2.82, C.tealD, 1.5);
    s.addText("收到 dst = 本机 VTEP 的 VXLAN 包就解封，交给这个 TUNNEL", { x: 4.35, y: 3.45, w: 1.75, h: 0.75, fontFace: B, fontSize: 8, italic: true, color: C.muted, valign: "middle", margin: 0 });
    k.table(s, [
      ["时间", "sairedis.rec（spine3）"],
      ["20.0795", "c TUNNEL_MAP × 4"],
      ["20.0993", "c TUNNEL"],
      ["20.1041", "c TUNNEL_TERM_TABLE_ENTRY"],
      ["20.1100", "c TUNNEL_MAP_ENTRY"],
    ], { x: 6.35, y: 1.5, w: 3.1, colW: [0.8, 2.3], rowH: 0.36, fontSize: 8, firstColAccent: true, monoCols: [0, 1] });
    k.strip(s, { x: 6.35, y: 3.45, w: 3.1, h: 0.75, size: 8.5, text: [br("TUNNEL 的其他属性", { bold: true, color: C.tealD }), t("TTL_MODE = PIPE_MODEL · TTL_VAL = 255", { fontFace: M, fontSize: 8 })] });
    k.punch(s, { x: 0.55, y: 4.4, w: 8.9, h: 0.65, label: "记住", labelW: 0.75, size: 11, text: "TUNNEL_MAP 是映射表，TUNNEL_MAP_ENTRY 是表里的一行：之后每多一个 VNI，只多一条 ENTRY。" });
  }

  // 11 DIVIDER C
  k.divider("div_hands.jpg", "PART C  ·  LAB", "两台 spine 之间的 EVPN", "从 Type-3 建隧道，到 Type-2 写进 FDB");

  // 12 EVPN SESSION
  {
    const s = k.content("LAB  ·  01  ·  EVPN SESSION", "只开 l2vpn evpn 的一条 iBGP 会话");
    k.code(s, { x: 0.55, y: 1.45, w: 4.1, h: 2.4, size: 7.5, file: "spine3 vtysh（04:39:47）", src: `
router bgp 65100
 neighbor [[172.31.254.11]] remote-as 65100
 address-family ipv4 unicast
  no neighbor 172.31.254.11 activate
 exit-address-family
 address-family [[l2vpn evpn]]
  neighbor 172.31.254.11 activate
  [[advertise-all-vni]]
 exit-address-family` });
    k.code(s, { x: 4.85, y: 1.45, w: 4.6, h: 2.4, size: 7.5, file: "spine3$ show bgp l2vpn evpn route（04:40:16）", src: `
Route Distinguisher: 10.255.1.3:2
 *>  [3]:[0]:[32]:[10.255.1.3]
                    10.255.1.3        32768 i
                    ET:8 RT:65100:10100
Route Distinguisher: 10.255.1.4:2
 *>i [[[3]:[0]:[32]:[10.255.1.4]]]
                    10.255.1.4   100      0 i
                    RT:65100:10100 ET:8
Displayed 2 prefixes (2 paths)` });
    k.strip(s, { x: 0.55, y: 4.0, w: 5.6, h: 1.05, size: 9, text: [br("为什么走 eth0", { bold: true, color: C.tealD }), br("两台 spine 同为 AS 65100，彼此的 loopback 因 AS_PATH 环路学不到。"), t("所以借管理网 eth0 建一条 iBGP，并关掉 ipv4 unicast，不改动 fabric 路由。")] });
    k.strip(s, { x: 6.35, y: 4.0, w: 3.1, h: 1.05, size: 9, text: [br("范围", { bold: true, color: C.tealD }), t("只验证控制面和各层表项；两端 VTEP 之间没有 underlay 可达性，未打流。")] });
  }

  // 13 IMET
  {
    const s = k.content("LAB  ·  02  ·  TYPE-3 → TUNNEL", "收到 Type-3：自动建一条到对端的 P2P 隧道");
    const steps = [
      ["zebra 写内核", "00:00:00:00:00:00\ndst 10.255.1.4"],
      ["fdbsyncd", "imetAddRoute()"],
      ["APPL_DB  50.588", "VXLAN_REMOTE_VNI_TABLE:\nVlan100:10.255.1.4"],
      ["EvpnRemoteVnip2pOrch", "addTunnelUser()"],
    ];
    steps.forEach(([a, b], i) => {
      const x = 0.55 + i * 2.25;
      node(s, { x, y: 1.5, w: 2.0, h: 0.85, title: a, sub: b, fill: i === 3 ? C.navy : C.white, dark: i === 3, size: 9.5, subSize: 7.5 });
      if (i < 3) k.arrow(s, x + 2.02, 1.925, x + 2.23, 1.925);
    });
    k.table(s, [
      ["时间", "sairedis.rec（spine3）"],
      ["50.5895", "c TUNNEL  PEER_MODE_P2P  ENCAP_DST_IP=10.255.1.4"],
      ["50.5923", "c BRIDGE_PORT  TYPE_TUNNEL  LEARNING_MODE_DISABLE"],
      ["50.5944", "c VLAN_MEMBER  Vlan100  UNTAGGED"],
    ], { x: 0.55, y: 2.55, w: 5.0, colW: [0.75, 4.25], rowH: 0.36, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1] });
    s.addText("P2P 隧道复用 P2MP 隧道的 4 个 mapper；STATE_DB 新增 VXLAN_TUNNEL_TABLE|EVPN_10.255.1.4", { x: 0.55, y: 4.1, w: 5.0, h: 0.5, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
    k.code(s, { x: 5.75, y: 2.55, w: 3.7, h: 2.5, size: 8, file: "vxlanorch.cpp  VxlanTunnelOrch 构造函数", src: `
status =
  sai_query_attribute_enum_values_capability(
    gSwitchId, SAI_OBJECT_TYPE_TUNNEL,
    SAI_TUNNEL_ATTR_PEER_MODE, &values);
...
if (values.list[idx] ==
        SAI_TUNNEL_PEER_MODE_P2P)
{
    [[is_dip_tunnel_supported]] = true;
// orchdaemon.cpp：true 用 EvpnRemoteVnip2pOrch，
// 否则用 EvpnRemoteVnip2mpOrch` });
  }

  // 14 TYPE-2
  {
    const s = k.content("LAB  ·  03  ·  TYPE-2 → FDB", "远端 MAC：从 spine4 的 FDB 到 spine3 的芯片");
    s.addText("spine4", { x: 0.55, y: 1.45, w: 1.0, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, margin: 0 });
    s.addText("spine3", { x: 0.55, y: 2.72, w: 1.0, h: 0.25, fontFace: B, fontSize: 9, bold: true, color: C.tealD, margin: 0 });
    const r1 = [["FDB_TABLE", "static · Ethernet16"], ["ASIC FDB_ENTRY", "13.427"], ["fdbsyncd → 内核", "master Bridge static"], ["bgpd", "Type-2 通告"]];
    const r2 = [["bgpd", "[2]:[0]:[48]:[00:aa:…:01]"], ["zebra → 内核", "dst 10.255.1.4 self"], ["VXLAN_FDB_TABLE", "13.5005"], ["ASIC FDB_ENTRY", "13.5008"]];
    r1.forEach(([a, b], i) => { const x = 0.55 + i * 2.25; node(s, { x, y: 1.72, w: 2.0, h: 0.7, title: a, sub: b, size: 9.5 }); if (i < 3) k.arrow(s, x + 2.02, 2.07, x + 2.23, 2.07); });
    r2.forEach(([a, b], i) => { const x = 0.55 + (3 - i) * 2.25; node(s, { x, y: 2.99, w: 2.0, h: 0.7, title: a, sub: b, size: 9.5, fill: i === 3 ? C.navy : C.white, dark: i === 3 }); if (i < 3) k.arrow(s, x - 0.02, 3.34, x - 0.23, 3.34); });
    k.arrow(s, 7.3, 2.44, 7.3, 2.97, C.tealD, 2);
    k.code(s, { x: 0.55, y: 3.9, w: 5.6, h: 1.15, size: 7.5, file: "spine3 ASIC_DB", src: `
SAI_OBJECT_TYPE_FDB_ENTRY:{"bvid":"oid:0x2600…5ed","mac":"00:AA:BB:CC:DD:01"}
SAI_FDB_ENTRY_ATTR_BRIDGE_PORT_ID  oid:[[0x3a0000000005f6]]
SAI_FDB_ENTRY_ATTR_ENDPOINT_IP     [[10.255.1.4]]` });
    k.punch(s, { x: 6.35, y: 3.9, w: 3.1, h: 1.15, label: "全程约 73 ms", size: 10, italic: false, text: "BRIDGE_PORT …5f6 正是上一页 IMET 建出来的隧道 bridge port。" });
  }

  // 15 L3 VNI
  {
    const s = k.content("LAB  ·  04  ·  L3 VNI", "L3 VNI：VRF 绑定后，VLAN 映射让位");
    k.code(s, { x: 0.55, y: 1.45, w: 4.3, h: 1.85, size: 7.5, file: "spine3 swss.rec（04:41:56）", src: `
56.443|VXLAN_TUNNEL_MAP_TABLE:vtep:map_10999_Vlan999
       |SET|vlan:Vlan999|vni:10999
56.863|VRF_TABLE:Vrf-evpn|SET|NULL:NULL
57.259|[[VXLAN_VRF_TABLE]]:vtep:evpn_map_10999_Vrf-evpn
       |SET|vni:10999|vrf:Vrf-evpn
57.265|VRF_TABLE:Vrf-evpn|SET|NULL:NULL|vni:10999` });
    k.table(s, [
      ["时间", "SAI", "对象"],
      ["56.443", "c", "MAP_ENTRY  VNI_TO_VLAN_ID  999"],
      ["56.864", "c", "VIRTUAL_ROUTER（Vrf-evpn）"],
      [{ text: "57.260", options: { color: "DC2626", bold: true, fontFace: M } }, { text: "r", options: { color: "DC2626", bold: true, fontFace: M } }, { text: "MAP_ENTRY  VNI_TO_VLAN_ID  999", options: { color: "DC2626", fontFace: M } }],
      ["57.262", "c", "MAP_ENTRY  VRID_TO_VNI"],
      ["57.263", "c", "MAP_ENTRY  VNI_TO_VRID"],
    ], { x: 5.05, y: 1.45, w: 4.4, colW: [0.75, 0.35, 3.3], rowH: 0.3, fontSize: 7.5, firstColAccent: true, monoCols: [0, 1, 2] });
    k.code(s, { x: 0.55, y: 3.45, w: 4.3, h: 1.6, size: 7.5, file: "vxlanorch.cpp  VxlanVrfMapOrch::addOperation()", src: `
entry.isL2Vni = vxlan_tun_map_orch->isVniVlanMapExists(...);
if (entry.isL2Vni)
{
    [[remove_tunnel_map_entry]](tnl_map_entry_id);
    // The VLAN map remains configured, but its SAI
    // entry is owned by the L3 mapping ...` });
    k.strip(s, { x: 5.05, y: 3.45, w: 4.4, h: 1.6, size: 9, text: [br("FRR 那一侧", { bold: true, color: C.tealD }), t("此时 show evpn vni 仍把 10999 显示为 L2：FRR 里没有配置 vrf Vrf-evpn 下的 vni 10999。L3 VNI 要 SONiC 与 FRR 两边都配，Type-5 才会生效。")] });
  }

  // 16 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  PLAYBOOK", "排障与速查", "大多数问题是「顺序」和「另一半没配」");

  // 17 ISSUES
  {
    const s = k.content("PLAYBOOK  ·  01  ·  ISSUES", "典型问题：现象、原因、怎么查");
    k.table(s, [
      ["现象", "原因", "怎么查"],
      ["VNI map 进不了 APPL_DB", "VLAN 还没建，vxlanmgrd 返回 false 等待（lab 复现）", "STATE_DB VLAN_TABLE；建好 VLAN 后自动补上"],
      ["ASIC 里没有 TUNNEL", "只配了 VXLAN_TUNNEL，没有任何 VNI map", "redis-cli -n 1 keys '*TUNNEL*'"],
      ["没有远端 VTEP", "EVPN 会话未起、缺 advertise-all-vni、RT 不匹配", "show bgp l2vpn evpn summary / route"],
      ["远端 MAC 不进芯片", "内核 bridge fdb 没有该 MAC，或 fdbsyncd 未写表", "bridge fdb show dev vtep-100"],
      ["L3 VNI 显示为 L2", "FRR 缺 vrf … vni 配置（lab 复现）", "show evpn vni"],
      ["手工写 APPL_DB 无效", "redis-cli hset 不触发通知（lab 复现）", "改用 swssconfig"],
      ["映射被拒绝", "同一 VLAN 或 VNI 重复映射；NVO 只允许一个", "syslog 中 vxlanmgrd 的 ERR"],
      ["大包不通", "underlay MTU 没有预留 50 字节", "逐跳检查 MTU"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.0, 3.85, 3.05], rowH: 0.39, fontSize: 8, firstColAccent: true, monoCols: [2] });
  }

  // 18 CHEAT SHEET
  {
    const s = k.content("PLAYBOOK  ·  02  ·  CHEAT SHEET", "命令速查与拆除顺序");
    k.table(s, [
      ["想看", "命令"],
      ["VTEP / VNI 映射", "show vxlan interface · show vxlan vlanvnimap"],
      ["APPL_DB", "redis-cli -n 0 keys '*VXLAN*'"],
      ["SAI 对象", "redis-cli -n 1 keys '*TUNNEL*'"],
      ["EVPN 会话", "show bgp l2vpn evpn summary"],
      ["VNI 与远端 VTEP", "show evpn vni <vni>"],
      ["远端 MAC", "show evpn mac vni <vni> · bridge fdb show dev vtep-<vlan>"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [1.45, 4.15], rowH: 0.42, fontSize: 8.5, firstColAccent: true, monoCols: [1] });
    k.rows(s, [
      ["VRF 的 vni 与 VRF", "del_vrf_vni_map 后再 vrf del"],
      ["FRR 邻居与 advertise-all-vni", "远端 MAC 与 IMET 随之撤销"],
      ["VNI map", "TUNNEL 与 4 个 MAP 一起删除"],
      ["NVO、VTEP、VLAN", "最后删 VLAN"],
    ], { x: 6.35, y: 1.45, w: 3.1, rowH: 0.66, gap: 0.08, hot: [2], titleSize: 9.5, bodySize: 8.5 });
    s.addText("lab 中 config vlan del 结尾报 docker 不存在（容器内调用 docker），VLAN 已删除", { x: 0.55, y: 4.55, w: 8.9, h: 0.3, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0 });
  }

  // 19 TAKEAWAYS
  k.takeaways([
    ["封装与发现分开", "VXLAN 只管把帧装进 UDP 4789；谁在哪个 VNI、MAC 在哪，由 EVPN 告诉你。"],
    ["vxlanmgrd 是翻译者", "一张 VXLAN_TUNNEL_MAP 同时变成内核 vtep 设备和 APPL_DB 表项。"],
    ["隧道延迟创建", "第一条 VNI map 到达时才建 TUNNEL、4 个 MAP 和 TERM 条目。"],
    ["远端都绕内核", "zebra 写 bridge fdb，fdbsyncd 再写 REMOTE_VNI 和 VXLAN_FDB。"],
    ["两边都要配", "L3 VNI 需要 SONiC 的 VRF vni 和 FRR 的 vrf vni 同时存在。"],
  ]);

  // 20 Q&A
  k.qa("cover_vxlan.jpg", "下一讲", "15 Dual-ToR / MUX", "一台服务器接两台 ToR：MuxOrch 怎么在 active / standby 之间切换，standby 侧的流量又怎么走隧道。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
