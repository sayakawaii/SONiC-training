const path = require("path");
const { createKit, C, B, H, br, t } = require("../lib");

const OUT = path.join(__dirname, "Arch-Risk-Review-FTA-FMEA.pptx");

const bullets = (items, size = 9.5) => items.map((s, i) => ({
  text: s, options: { bullet: { indent: 12 }, fontSize: size, breakLine: i < items.length - 1, paraSpaceAfter: 4 },
}));

async function build() {
  const k = createKit({ title: "新架构风险评审：故障树 + FMEA", foot: "新架构风险评审  —  FTA + FMEA" });

  async function problem({ eyebrow, title, issues, fixes, accept, issueSize = 11, rowH }) {
    const s = k.content(eyebrow, title);
    k.rect(s, { x: 0.55, y: 1.45, w: 4.2, h: 2.95 });
    s.addShape(k.pres.shapes.RECTANGLE, { x: 0.55, y: 1.45, w: 4.2, h: 0.05, fill: { color: "DC2626" }, line: { type: "none" } });
    k.label(s, "问题点", 0.75, 1.58);
    s.addText(bullets(issues, issueSize), { x: 0.72, y: 1.88, w: 3.9, h: 2.45, fontFace: B, color: C.body, valign: "top", margin: 0 });
    k.label(s, "方案建议", 4.95, 1.4);
    const n = fixes.length, rh = rowH || (n === 4 ? 0.6 : 0.82), gap = n === 4 ? 0.07 : 0.08;
    k.rows(s, fixes.map(([h1, d]) => [h1, d.split("|").join("\n")]), { x: 4.95, y: 1.68, w: 4.5, rowH: rh, gap, titleSize: 10.5, bodySize: 8.8 });
    k.strip(s, { x: 0.55, y: 4.52, w: 8.9, h: 0.5, label: "验收标准", text: accept, size: 10 });
    return s;
  }

  // 1 COVER
  k.cover({
    img: "cover_overview.jpg", eyebrow: "ARCHITECTURE REVIEW  ·  FTA + FMEA", title: "新架构风险评审",
    sub: "自研 NOS · SYSDB · 自研 BMC · 算网协同",
    quote: [t("方向可行。先把"), t("四个单点", { bold: true, color: C.tealL }), t("补上，再谈性能和生态。")],
    tags: "Fault Tree  ·  Minimal Cut Set  ·  Common Cause  ·  FMEA  ·  Severity First",
    note: "依据：《简介》13 页、AI 算力中心组网技术白皮书 V2、每日知识第 52 课方法；分数为示意估计",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "评审结论", "一句话结论\n对原分析的复核", "P4 – P6", "LuClipboardCheck"],
    ["B", "架构对比", "与白皮书、业界比\nPPT 内部不一致", "P8 – P9", "LuGitCompare"],
    ["C", "故障树", "四个顶事件\n最小割集与单点", "P11 – P15", "LuNetwork"],
    ["D", "FMEA", "18 个失效模式\n按严重度排序", "P17 – P19", "LuTable"],
    ["E", "问题与方案", "9 个问题点逐项给方案\n开放问题与落地顺序", "P21 – P31", "LuWrench"],
  ], "先看结论和复核，再看推导过程；E 部分可以直接拿去当设计评审的检查清单。", 4);

  // ===== PART A
  k.divider("div_arch.jpg", "PART A  ·  VERDICT", "评审结论", "原分析基本成立，有 4 处修正、6 项补充");

  // 4 VERDICT
  {
    const s = k.content("PART A  ·  01  ·  VERDICT", "结论：方向可行，四个单点要先补");
    const cards = [
      ["LuDatabase", "状态没有回写", "“写状态、收通知、反应”只有单向链路。芯片下发失败时 SYSDB 仍是“成功”，流量静默黑洞。"],
      ["LuGitCompare", "两库只比计数器", "Config-DB 与 SYSDB 开机只比 DSC 计数。计数相同不代表内容相同，可能加载错误配置且不报错。"],
      ["LuServer", "BMC 不独立", "统一架构下，救命通道和被救对象共用平台框架与驱动。NOS 一坏，远程恢复手段可能一起失效。"],
      ["LuTriangleAlert", "drain 没有上限", "“故障域一起 drain”遇到空调、同批固件这类共因事件，会让大片算力同时下线。"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, ttl, body] = cards[i];
      await k.card(s, { x: 0.55 + i * 2.25, y: 1.45, w: 2.15, h: 2.55, ic, title: ttl, body, bodySize: 9.5, titleSize: 12, titleFont: B, dark: i === 0 });
    }
    k.punch(s, { x: 0.55, y: 4.15, w: 8.9, h: 0.85, label: "判断", size: 12.5, labelW: 0.7,
      text: "这四处都是一阶割集或共因失效，PPT 里没有写防护措施。它们不是性能问题，而是“出事时会不会被发现、能不能恢复”的问题。" });
  }

  // 5 RE-CHECK
  {
    const s = k.content("PART A  ·  02  ·  RE-CHECK", "复核：原分析哪些成立，哪些要修正");
    const OK = { text: "成立", options: { color: "15803D", bold: true, fontFace: B } };
    const FIX = { text: "修正", options: { color: "B91C1C", bold: true, fontFace: B } };
    const ADD = { text: "补充", options: { color: C.tealD, bold: true, fontFace: B } };
    k.table(s, [
      ["原分析的结论", "复核", "说明与依据"],
      ["NOS 路线即白皮书“FRR + 自研 SAI 适配层”加 EOS 式状态库", OK, "白皮书 10.6.5、10.6.12；PPT 第 6、11 页"],
      ["第 6 页“共同 SAI 底座”与第 10 页“不受 SAI 约束”矛盾", OK, "第 9 页还写了“SONiC platform API + SAI”，矛盾更明显"],
      ["顶事件一的割集 A、C、D、E、F；BMC、算网协同两棵树", OK, "与 PPT 第 1、7、8、11、12 页描述一致"],
      ["SYSDB 崩溃列在“转发不一致且未被发现”下", FIX, "崩溃很容易被发现（检测分 3），不符合“未被发现”；改为单独顶事件"],
      ["按作业改网络配置“与白皮书 13.1 冲突”", FIX, "13.1 只说“一般不会”，13.9、13.11 还把作业联动列为差异化方向；应表述为偏离 RoCE 常规做法，风险要控制"],
      ["“Meta、NVIDIA 的做法相反”", FIX, "NVIDIA UFM 在 InfiniBand 上会按作业配分区；RoCE 侧未见按作业改交换机配置"],
      ["第 5 页 CBFC 描述“错误”", FIX, "降级为用词不准：信用由接收方下发，发送方按信用发，不是“探测”"],
      ["遗漏项", ADD, "四路准入半成功、检查器故障进 FMEA；通信底座丢消息；时钟同步；scale-up 选型；双镜像"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [3.35, 0.6, 4.95], rowH: 0.39, fontSize: 8.5, valign: "middle" });
  }

  // 6 METHOD
  {
    const s = k.content("PART A  ·  03  ·  METHOD", "方法：第 52 课的两把尺子");
    await k.card(s, { x: 0.55, y: 1.45, w: 4.35, h: 2.4, ic: "LuNetwork", title: "故障树（从结果往下拆）", bodySize: 9.5, body: bullets([
      "先定“最不希望发生的顶事件”，用或门、与门往下拆。",
      "拆到最小割集：同时发生就会导致顶事件的最小事件组合。",
      "只含一个事件的割集（一阶割集）就是单点故障，优先处理。",
      "共因失效：两个“冗余”部件因同一原因同时坏，β 接近 1 时冗余等于没有。",
    ]) });
    await k.card(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.4, ic: "LuTable", title: "FMEA（逐个零件问坏了会怎样）", bodySize: 9.5, body: bullets([
      "每个部件列失效模式、影响、严重度（S）、检测难度（D）。",
      "按严重度先排，不用风险优先数（RPN）设阈值。",
      "D 越高越难发现。S 高且 D 高是最危险的组合。",
      "分析依赖假设，假设要写出来；设计方给出答案后要重新打分。",
    ]) });
    k.strip(s, { x: 0.55, y: 4.0, w: 8.9, h: 0.45, label: "输入", text: "《简介》13 页（含图片页 2、3）、组网技术白皮书 V2 第 10、13 章、第 52 课方法。" });
    k.strip(s, { x: 0.55, y: 4.55, w: 8.9, h: 0.45, label: "边界", text: "只看到简介材料，没有详细设计。若实际设计已解决某项，对应风险应降级；分数是示意估计。" });
  }

  // ===== PART B
  k.divider("div_core.jpg", "PART B  ·  COMPARISON", "架构对比", "和白皮书、业界主流相比，变了什么");

  // 8 COMPARE
  {
    const s = k.content("PART B  ·  01  ·  COMPARE", "七个维度：白皮书 vs 新 PPT vs 业界");
    k.table(s, [
      ["维度", "白皮书", "新 PPT", "业界主流"],
      ["NOS 路线", "团队有限时以 SONiC + FRR 为基线（10.6.5）", "自研 NOS 为主，SONiC 可选，双栈共用 SAI", "微软、阿里 SONiC；Meta FBOSS；商用 EOS"],
      ["路由进芯片", "FRR 经 FPM 进 orchagent，再到 SAI", "ZAPI 直接适配到 SAI，跳过 orchagent", "SONiC 走 orchagent；EOS 自研驱动"],
      ["状态库", "留在 Redis，只借鉴 EOS 思想", "CLIXON 配置库（持久化）+ SYSDB（部分持久化），DSC 同步；高频走共享内存", "EOS 单一 SysDB，不持久化；SONiC 多个 Redis 库"],
      ["北向管理", "YANG、gNMI、NETCONF，重视 OpenConfig", "CLIXON；gNMI 重写，一期只做 STREAM", "UEC 1.1、UALink 2.0 点名 YANG + gNMI"],
      ["BMC", "只在安全与 UALink 管理中提 Redfish", "自研 BMC，独立 / 统一两种；白盒 + 蓝盒交付", "OpenBMC + Redfish（OCP）；蓝盒来自 Arista"],
      ["Scale-up", "放第三期，标准仍在演进", "SUE Mesh 放核心，超节点是调度原子", "NVLink 为主；SUE、UALink、ESUN 推进中"],
      ["网管与调度", "后端拓扑固定，作业一般不改配置（13.1）", "编排器：意图拆四路，准入时占网络切片和预留队列", "多为放置层联动（UFM + Slurm、HPN segment）"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.95, 2.45, 2.85, 2.65], rowH: 0.44, fontSize: 8, firstColAccent: true });
  }

  // 9 INCONSISTENCIES
  {
    const s = k.content("PART B  ·  02  ·  INCONSISTENCIES", "PPT 自身的不一致与事实错误");
    k.rows(s, [
      ["SAI 到底走不走", "第 6、9 页写共同 SAI 底座；第 10 页把“C 插件直连 ASIC 与 SDK，不受 SAI 约束”列为 CLIXON 的优点。"],
      ["Scale-up 选型没讲清", "第 2 页列 NVLink、UALink、OISA；第 1、5 页又以 SUE Mesh 为核心，没说明为什么选它。"],
      ["Mesh 与交换混在一起", "第 5 页说 Mesh 点到点直达，又说“交换只需 lookup 很少几位”。SUE 本身也支持经交换机组网。"],
      ["“不必解决 SONiC 缺陷”", "第 6 页的说法回避了一点：跳过 orchagent 后，它的工作要在自研适配层里重做一遍。"],
      ["文字错误", "QCDCN 应为 DCQCN；CBFC 是接收方下发信用、发送方按信用发送，“先探再发”用词不准。"],
    ], { x: 0.55, y: 1.45, w: 8.9, rowH: 0.64, gap: 0.08, hot: [0], titleSize: 11, bodySize: 9.5 });
  }

  // ===== PART C
  k.divider("div_loop.jpg", "PART C  ·  FAULT TREE", "故障树分析", "四个顶事件，拆到最小割集");

  async function tree(eyebrow, ttl, src, notes) {
    const s = k.content(eyebrow, ttl);
    k.code(s, { x: 0.55, y: 1.45, w: 5.5, h: 3.55, size: 10, file: "故障树（青色高亮 = 一阶割集，即单点故障）", src });
    notes.forEach(([label, text], i) => {
      k.strip(s, { x: 6.2, y: 1.45 + i * 0.9, w: 3.25, h: 0.82, label, text, size: 9, stack: true });
    });
    return s;
  }

  await tree("PART C  ·  01  ·  TOP EVENT 1", "顶事件一：转发与意图不一致，且未被发现", `
顶事件（或门）
├─ A  SAI 下发失败，SYSDB 仍记“成功”
│     [[一阶割集]]
├─ C  与门：两库内容不同 × DSC 计数相同
├─ D  与门：进程重启 × 读回过期持久化状态
├─ E  与门：共享内存半更新 × 读者无版本校验
├─ G  与门：通信底座丢消息 × 无全量重同步
│     （本次补充）
└─ F  libsai / 芯片 SDK 缺陷
      [[一阶割集，两条栈共因，β≈1]]`, [
    ["A 是最大隐患", "状态驱动天然是单向的；PPT 没画芯片结果回到 SYSDB 的路径。"],
    ["C 的根源", "DSC 只是计数器。写到一半掉电、confirmed-commit 回滚都会让计数和内容脱节。"],
    ["F 是共因", "双栈共用 libsai，价值在生态选择，不能当冗余卖。"],
    ["G 为补充项", "第 12 页有水位检查，但没写缓冲满后丢了怎么补。"],
  ]);

  await tree("PART C  ·  02  ·  TOP EVENT 2", "顶事件二：控制面失去状态源", `
顶事件（或门）
├─ SYSDB 进程崩溃
│     [[一阶割集]]
├─ SYSDB 死锁或内存耗尽
│     [[一阶割集]]
├─ 与门：SYSDB 重启 × 恢复流程会复位芯片
│        → 状态源恢复了，但转发中断
└─ 与门：Config-DB 文件损坏 × 无备份或回滚点`, [
    ["为什么单列", "原分析把它放在“未被发现”下。崩溃很容易发现，问题在于恢复代价。"],
    ["PPT 的前提", "“进程可随时崩溃而不丢状态”成立的前提是 SYSDB 自己不坏。"],
    ["参照 EOS", "EOS 的 SysDB 出问题通常要整机重载。PPT 没写 SYSDB 怎么恢复。"],
    ["要回答的问题", "SYSDB 重启时芯片是否复位？恢复要多久？"],
  ]);

  await tree("PART C  ·  03  ·  TOP EVENT 3", "顶事件三：设备故障后无法远程恢复", `
顶事件（或门）
├─ 统一 BMC + NOS：NOS 侧故障带走
│  共用的平台框架或驱动
│     [[一阶割集（共因）]]
├─ 与门：NOS 卡死 × BMC 复位通道失效
├─ 与门：升级变砖 × 没有双镜像或回退分区
└─ 与门：管理口经 NOS 网络栈 × NOS 网络栈挂死`, [
    ["BMC 的意义", "NOS 坏了还能看串口、复位、刷镜像。它必须和 NOS 不同命。"],
    ["第 8 页的问题", "电源、风扇、Monitor/Reset 和 NOS 在同一个平台框架上，防线和被保护对象绑在一起。"],
    ["第 7 页没问题", "完全独立的 BMC 系统没有这个共因。"],
    ["检测难度 9", "平时一切正常，只有出事那天才发现救不回来。"],
  ]);

  await tree("PART C  ·  04  ·  TOP EVENT 4", "顶事件四：算网协同导致大片算力不可用", `
顶事件（或门）
├─ 编排器宕机，且准入必须经过它
│     [[一阶割集]]
├─ 统一资源图漂移
│     [[一阶割集]]
├─ 与门：共因告警 × 联合 drain 无上限
├─ 与门：错误归因 × 自动动作无人工确认
├─ 与门：按作业改配置失败 × 无回读回滚
├─ 与门：四路准入部分成功 × 无回滚（补充）
└─ 与门：某平面检查器坏了 × “三平面同意”
         → 节点回不来，容量静默流失`, [
    ["fail-closed", "第 1 页写“缺一则拒收”，所以编排器宕机就是单点。"],
    ["资源图", "重新布线后 GPU、网卡、端口映射不对，准入和 drain 都作用到错的对象。"],
    ["与门的陷阱", "“三平面都同意才上线”减少误上线，但任一检查器坏了就永远回不来。"],
    ["共因", "一次空调故障可同时触发 GPU、链路、BMC 告警。"],
  ]);

  // 15 CUT SETS
  {
    const s = k.content("PART C  ·  05  ·  CUT SETS", "汇总：6 个单点故障和共因失效");
    k.table(s, [
      ["一阶割集", "顶事件", "为什么是单点", "首要对策"],
      ["芯片下发结果不回写", "一", "没有任何其他事件需要同时发生", "结果回写 SYSDB + 周期对账"],
      ["libsai / SDK 缺陷", "一", "两条栈共用同一份 libsai（共因）", "双栈不算冗余；版本冻结与厂商回归"],
      ["SYSDB 崩溃、死锁或内存耗尽", "二", "所有模块的唯一状态源", "重启不复位芯片；看门狗与资源配额"],
      ["统一 BMC + NOS", "三", "救命通道与被救对象同命（共因）", "BMC 运行时独立，只统一模型和代码"],
      ["编排器宕机", "四", "准入 fail-closed（“缺一则拒收”）", "宕机时放行，退回调度器原生能力"],
      ["统一资源图漂移", "四", "所有协同动作都以它为准", "LLDP + 网卡侧发现自动对账"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.3, 0.7, 3.0, 2.9], rowH: 0.42, fontSize: 9, firstColAccent: true });
    k.punch(s, { x: 0.55, y: 4.5, w: 8.9, h: 0.52, label: "读法", size: 11.5, labelW: 0.7,
      text: "二阶以上的割集靠“与门”另一侧的防护兜底；一阶割集没有兜底，必须在设计阶段消掉。" });
  }

  // ===== PART D
  k.divider("div_pipe.jpg", "PART D  ·  FMEA", "FMEA", "逐个部件问：坏了会怎样，能不能发现");

  const fmeaOpts = { x: 0.55, y: 1.45, w: 8.9, colW: [1.3, 2.05, 1.75, 0.35, 0.35, 3.1], rowH: 0.355, fontSize: 7.8, firstColAccent: true };
  const hdr = ["部件", "失效模式", "影响", "S", "D", "建议措施"];
  {
    const s = k.content("PART D  ·  01  ·  NOS SIDE", "FMEA（一）：NOS 设备侧 9 项");
    k.table(s, [hdr,
      ["1 状态驱动链路", "SAI 下发失败，状态仍记“成功”", "流量静默黑洞", "9", "8", "结果写回 SYSDB；周期与芯片表项对账"],
      ["2 SYSDB", "崩溃、死锁或内存耗尽", "全部模块失去状态源", "9", "3", "重启不复位芯片；重建后对账；资源配额"],
      ["3 两库同步 DSC", "计数相同但内容不同", "开机加载错误配置且不报错", "8", "8", "按子树内容哈希 + 版本号；开机回读校验"],
      ["4 部分持久化", "恢复出过期运行态", "端口、邻居、路由状态错", "8", "7", "只持久化配置意图和 warm 快照；运行态重学"],
      ["5 共享内存", "读到半更新；写者重启后读者用旧映射", "下发错误路由", "8", "8", "seqlock / 版本号 + 校验；写者代次号"],
      ["6 ZAPI→SAI 适配层", "ECMP 组、EVPN 等覆盖不全；重启不对账", "功能缺口，重启断流", "8", "5", "对照 orchagent 功能清单；sonic-mgmt 回归"],
      ["7 libsai / SDK", "缺陷或属性不支持", "两条栈同时中招", "8", "6", "双栈不算冗余；版本冻结，厂商回归后升级"],
      ["8 通信底座", "慢消费者导致缓冲满", "丢状态更新或阻塞生产者", "7", "6", "状态合并、事件反压；丢弃即告警并全量重同步"],
      ["9 CLIXON gNMI", "一期只有 STREAM，无 Set、gNOI、OpenConfig", "接不进客户网管", "7", "2", "独立 gNMI 服务直读 SYSDB；补 OpenConfig 子集"],
    ], fmeaOpts);
  }
  {
    const s = k.content("PART D  ·  02  ·  BMC & ORCHESTRATION", "FMEA（二）：BMC、算网协同与运维 9 项");
    k.table(s, [hdr,
      ["10 统一 BMC", "与 NOS 共因失效", "无法远程恢复，需现场", "9", "9", "BMC 独立 SoC、OS、供电、网口；只统一模型"],
      ["11 升级", "升级变砖", "设备离线", "8", "3", "A/B 双镜像 + 看门狗回退；BMC 可刷 NOS"],
      ["12 联合 drain", "共因告警触发大面积 drain", "算力大片下线", "9", "4", "按故障域和时间窗设 drain 预算，超出人工确认"],
      ["13 四路准入", "部分平面预留成功，其余失败未回滚", "资源泄漏或作业半上线", "8", "6", "两阶段预留（先占后提交）+ 超时释放"],
      ["14 按作业改配置", "下发失败波及其他作业", "训练网不稳定", "8", "5", "静态 QoS 模板 + 预置切片，作业只选不改"],
      ["15 统一资源图", "映射漂移", "准入和 drain 打错对象", "8", "7", "LLDP + 网卡侧发现自动对账；不一致标不可信"],
      ["16 三平面健康门", "某个检查器自身故障", "节点回不来，容量静默流失", "7", "8", "检查器自检与超时；“待上线”节点进告警"],
      ["17 编排器", "宕机", "新作业全部排队", "7", "2", "宕机时放行，退回调度器原生拓扑感知"],
      ["18 SeerAnalyzer", "设备间时钟不同步", "时延归因错误，引发误动作", "6", "7", "PTP 同步并监控偏差；超限结果标不可信"],
    ], fmeaOpts);
  }

  // 19 MATRIX
  {
    const s = k.content("PART D  ·  03  ·  RANKING", "排序：先看严重度，再看能否发现");
    const gx = 1.55, gy = 1.75, cw = 2.6, ch = 0.66;
    const cols = ["容易发现（D 1–3）", "中等（D 4–6）", "难发现（D 7–10）"];
    const rowsS = ["S 9", "S 8", "S 7", "S 6"];
    const cells = {
      "0,0": "2 SYSDB", "0,1": "12 联合 drain", "0,2": "1 状态回写 · 10 统一 BMC",
      "1,0": "11 升级", "1,1": "6 适配层 · 7 libsai\n13 四路准入 · 14 按作业配置", "1,2": "3 DSC · 4 部分持久化\n5 共享内存 · 15 资源图",
      "2,0": "9 gNMI · 17 编排器", "2,1": "8 通信底座", "2,2": "16 健康门",
      "3,2": "18 时钟同步",
    };
    cols.forEach((c, j) => s.addText(c, { x: gx + j * (cw + 0.05), y: 1.42, w: cw, h: 0.3, fontFace: B, fontSize: 9, bold: true, color: C.tealD, align: "center", margin: 0 }));
    rowsS.forEach((r, i) => {
      s.addText(r, { x: 0.55, y: gy + i * (ch + 0.05), w: 0.9, h: ch, fontFace: H, fontSize: 14, bold: true, color: C.ink, align: "center", valign: "middle", margin: 0 });
      cols.forEach((_, j) => {
        const hot = (i === 0 && j >= 1) || (i === 1 && j === 2) || (i === 0 && j === 0);
        const fill = i === 0 ? (j === 2 ? "7F1D1D" : "B91C1C") : i === 1 ? (j === 2 ? "B91C1C" : "FEE2E2") : i === 2 ? "FEF3C7" : "F1F5F9";
        const dark = ["7F1D1D", "B91C1C"].includes(fill);
        k.box(s, { x: gx + j * (cw + 0.05), y: gy + i * (ch + 0.05), w: cw, h: ch, text: cells[`${i},${j}`] || "", fill, color: dark ? C.white : C.ink, size: 9.5, bold: hot, line: "E2E8F0" });
      });
    });
    k.strip(s, { x: 0.55, y: 4.65, w: 8.9, h: 0.4, label: "优先级", text: "S9 全部先处理；S8 中“难发现”的四项紧随其后。编号对应 FMEA 表的行号。", size: 9.5 });
  }

  // ===== PART E
  k.divider("div_hands.jpg", "PART E  ·  ISSUES & FIXES", "问题与方案", "9 个问题点，每个给出可落地的做法和验收标准");

  await problem({
    eyebrow: "PART E  ·  01  ·  WRITE-BACK", title: "问题 1：芯片下发结果没有回写",
    issues: [
      "第 11 页只有“写状态、收通知、反应”，没有芯片结果回到 SYSDB 的路径。",
      "SAI 调用会因表满、属性不支持、参数非法而失败；不回写时 SYSDB 里仍是期望状态。",
      "结果是流量黑洞，上层看到的却都是“正常”。",
      "对应：顶事件一 A；FMEA 第 1 行（S9 / D8）。",
    ],
    fixes: [
      ["意图与硬件状态分开存", "SYSDB 区分 intent 和 hw-status 两棵子树；|适配层把 SAI 返回码写回 hw-status，失败带原因码。"],
      ["周期性和芯片对账", "后台按表读回芯片表项，与 SYSDB 比对；|差异计数进遥测并告警。"],
      ["下发成功后再通告", "类似 FRR 的 suppress-fib-pending：|路由装进芯片后 BGP 才通告，不把流量引进黑洞。"],
    ],
    accept: "路由表注满后再加路由：CLI 和 gNMI 能看到失败原因，对账在一个周期内报出差异。",
  });

  await problem({
    eyebrow: "PART E  ·  02  ·  SYSDB HA", title: "问题 2：SYSDB 自己是单点",
    issues: [
      "第 11 页说“进程可随时崩溃、重启而不丢状态”，前提是 SYSDB 自己不坏。",
      "SYSDB 崩溃、死锁或内存耗尽时，所有模块同时失去状态源。",
      "PPT 没写 SYSDB 如何恢复，也没写它重启时芯片会不会复位。",
      "对应：顶事件二；FMEA 第 2 行（S9 / D3）。",
    ],
    fixes: [
      ["SYSDB 重启不复位芯片", "数据面按现有表项继续转发；|SYSDB 用快照和各模块重报来重建，再与芯片对账。"],
      ["资源隔离与看门狗", "SYSDB 设内存和 CPU 配额，订阅者过多或过慢时降级；|看门狗负责检测死锁。"],
      ["恢复时间写成指标", "定义 SYSDB 重启到全部模块恢复的目标时间，|纳入每次版本回归。"],
    ],
    accept: "转发压测中 kill -9 SYSDB：流量不中断，在目标时间内恢复，对账差异为零。",
  });

  await problem({
    eyebrow: "PART E  ·  03  ·  DUAL DB", title: "问题 3：两库一致性只靠一个计数器",
    issues: [
      "开机时比较两库的 DSC，相同就直接把 SYSDB 的数据同步给各模块。",
      "计数相同不代表内容相同：写到一半掉电、confirmed-commit 超时回滚、手工恢复备份都会让两者脱节。",
      "SYSDB“部分持久化”，存了什么、何时写盘没有写明；EOS 的 SysDB 刻意不持久化。",
      "对应：顶事件一 C、D；FMEA 第 3、4 行。",
    ],
    fixes: [
      ["DSC 改成内容校验", "按子树算内容哈希加单调版本号；|不一致的子树以 Config-DB 为准重建。"],
      ["写盘原子化", "先写临时文件再 rename，或用带校验和的日志；|文件损坏就丢弃并告警，不加载半份数据。"],
      ["收窄持久化范围", "只存配置意图和带版本的 warm restart 快照；|邻居、路由和端口状态全部重新学习。"],
    ],
    accept: "提交过程中随机断电 100 次：重启后两库哈希一致，或明确报出不一致并自动修复。",
  });

  await problem({
    eyebrow: "PART E  ·  04  ·  SHARED MEMORY & MESSAGING", title: "问题 4：共享内存和通信底座的一致性",
    issues: [
      "BGP 等高频数据走共享内存，PPT 只写了“单写多读”，没写读者如何避免读到半更新的数据。",
      "写者重启后，读者可能还拿着旧映射或旧代次的数据。",
      "第 12 页的通信底座有水位检查，但缓冲满时是丢弃、合并还是反压没写，丢了怎么补也没写。",
      "对应：顶事件一 E、G；FMEA 第 5、8 行。",
    ],
    fixes: [
      ["seqlock 或版本号", "写者写前写后各递增序号，读者校验一致才采用；|条目另带校验和。"],
      ["写者代次号", "写者每次启动递增代次号；|读者发现代次变化就重新映射、全量重读。"],
      ["缓冲满策略写进设计", "状态类消息按 key 合并只留最新值，事件类反压；|丢弃要计数、告警，并触发全量重同步。"],
    ],
    accept: "高频路由抖动叠加随机 kill 写者：读者不出现半条路由，丢弃和重同步次数可观测。",
  });

  await problem({
    issueSize: 10, eyebrow: "PART E  ·  05  ·  SAI ADAPTER", title: "问题 5：SAI 路线未定，适配层风险集中",
    issues: [
      "第 6、9 页写共同 SAI 底座，第 10 页却把“直连 ASIC 与 SDK，不受 SAI 约束”当优点。",
      "白皮书 10.6.5：自研适配层工作量大、风险集中，ECMP、邻居、ACL、QoS、PFC/ECN 都要重做。",
      "两条栈共用一份 libsai，SDK 缺陷会让两边同时中招，所以双栈不能算冗余。",
      "对应：顶事件一 F；FMEA 第 6、7 行。",
    ],
    fixes: [
      ["定原则：数据面只经 SAI", "SAI 之外的能力走扩展属性或 Extend API，|集中在一个模块；CLIXON 插件不直连 SDK。"],
      ["对照 orchagent 列清单", "按 RouteOrch、NeighOrch、NhgOrch、QosOrch、|BufferOrch 列出对象和重启对账逻辑。"],
      ["双栈定位为生态选择", "材料里不写成可靠性卖点；|SAI / SDK 版本冻结，厂商回归后再升级。"],
    ],
    accept: "适配层通过选定的 sonic-mgmt 用例集；warm restart 后芯片表项与 SYSDB 一致。",
  });

  await problem({
    eyebrow: "PART E  ·  06  ·  BMC", title: "问题 6：统一 BMC 会和 NOS 一起失效",
    issues: [
      "BMC 的价值是 NOS 坏了还能远程救：看串口、复位、刷镜像。",
      "第 8 页统一架构里，电源、风扇、Monitor/Reset 与 NOS 共用平台框架和驱动，NOS 一坏，救命通道也跟着坏。",
      "第 13 页把“黑盒是否和 NOS 架构融合”列为开放点，现在正是定下来的时候。",
      "对应：顶事件三；FMEA 第 10、11 行（S9 / D9）。",
    ],
    fixes: [
      ["运行时独立", "BMC 用独立的 SoC、OS、供电和管理网口（第 7 页）；|只统一 Redfish 模型、代码库和工具链。"],
      ["恢复链路不依赖 NOS", "BMC 独立完成串口重定向、主 CPU 复位或断电，|以及切换、刷写 NOS 镜像。"],
      ["A/B 双镜像 + 看门狗", "NOS 和 BMC 固件都做双分区；|启动失败自动回退，升级先灰度。"],
    ],
    accept: "NOS 内核 panic、业务管理口不通时，只通过 BMC 就能远程恢复设备。",
  });

  await problem({
    eyebrow: "PART E  ·  07  ·  COORDINATOR", title: "问题 7：算网协同可能放大故障",
    issueSize: 9.5,
    issues: [
      "第 1 页准入“缺一则拒收”，属于 fail-closed：编排器宕机就不能上新作业。",
      "“故障域一起 drain”没有上限，一次空调故障就可能下线一大片。",
      "“三平面同意才上线”是与门：任一检查器坏了，节点就一直回不来，也不报警。",
      "每个作业占网络切片和预留队列。若靠运行时改交换机配置，就偏离了 RoCE 后端“一次配置、运行少改”的常规做法（白皮书 13.1），变更风险高。",
      "对应：顶事件四；FMEA 第 12–17 行。",
    ],
    fixes: [
      ["编排器宕机时放行", "退回调度器原生的拓扑感知（Slurm、Kueue）；|运行中的作业不受影响。"],
      ["drain 预算", "按故障域和时间窗限制 drain 比例；|超出预算时人工确认后才执行。"],
      ["静态切片，作业只选不改", "QoS 与队列模板上线时一次配好，预置少量切片；|准入用两阶段预留加超时释放。"],
      ["健康门与资源图可观测", "检查器自检加超时，“待上线”节点数进告警；|资源图用 LLDP 和网卡侧发现自动对账。"],
    ],
    accept: "模拟一列机柜空调告警：drain 不超过预算；停掉编排器后，新作业仍能被调度。",
  });

  await problem({
    issueSize: 10, eyebrow: "PART E  ·  08  ·  NORTHBOUND & TELEMETRY", title: "问题 8：北向管理与时延测量的前提",
    issues: [
      "CLIXON 的 gNMI 只是原型，一期只做 STREAM；Get / Set、gNOI、gNSI 和 OpenConfig 模型都没有。",
      "UEC 1.1、UALink 2.0 管理规范都点名 YANG + gNMI，客户网管多按 OpenConfig 对接。",
      "CLIXON 核心维护者集中，bus factor 风险高。",
      "SeerAnalyzer 的 DPL、RTT、DAL 和 IO 时延靠多台设备的时间戳相减，PPT 没写时钟同步方式和精度。",
    ],
    fixes: [
      ["独立 gNMI 服务", "遥测直接订阅 SYSDB，Set 经 CLIXON 事务落库；|先补接口、QoS、BGP 的 OpenConfig 模型。"],
      ["CLIXON fork 策略", "锁定版本，建立内部 fork 和上游同步节奏；|关键插件接口加自有测试。"],
      ["时钟同步是前提", "全网 PTP 并持续监控偏差；|偏差超限时，时延结果不进入自动归因。"],
    ],
    accept: "gNMI Get / Set / Subscribe 通过 OpenConfig 一致性测试；时延测量误差有明确上限。",
  });

  await problem({
    eyebrow: "PART E  ·  09  ·  SCALE-UP & WORDING", title: "问题 9：Scale-up 选型与材料细节",
    issues: [
      "第 2 页列 NVLink、UALink、OISA，第 1、5 页又以 SUE Mesh 为核心，选型理由没写。",
      "全 Mesh 每个 GPU 需要 N−1 个端口，点对点带宽随规模下降，超节点规模受端口数限制。",
      "第 5 页把 Mesh 直连和“交换只查很少几位”写在一起；SUE 本身也支持经交换机组网。",
      "QCDCN 应为 DCQCN。CBFC 的“先探再发”应改为：接收方下发信用，发送方按信用发送。",
    ],
    fixes: [
      ["写清标准与拓扑", "明确选 SUE、UALink 还是 OISA；|写清 Mesh 和交换式各自适用的规模。"],
      ["超节点规模对齐调度原子", "按选定拓扑算出单个超节点的 GPU 数和带宽，|再定调度器的放置粒度。"],
      ["下一版材料修正文字", "DCQCN、CBFC 描述、SUE 拓扑三处更正，|避免在客户面前被挑错。"],
    ],
    accept: "材料里每个 scale-up 结论都能对应到具体的标准文档和拓扑参数。",
  });

  // 30 OPEN QUESTIONS
  {
    const s = k.content("PART E  ·  10  ·  OPEN QUESTIONS", "设计方需要先回答的 10 个问题");
    k.table(s, [
      ["#", "问题", "答案会影响"],
      ["1", "SYSDB 自己崩溃时怎么恢复？重启时芯片复位吗？", "问题 2；FMEA 2"],
      ["2", "芯片下发失败怎么回报给 SYSDB 和上层？", "问题 1；FMEA 1"],
      ["3", "SYSDB 持久化哪些数据？什么时候写盘？", "问题 3；FMEA 3、4"],
      ["4", "共享内存靠什么保证读写一致？通信底座缓冲满怎么办？", "问题 4；FMEA 5、8"],
      ["5", "数据面是否只经 SAI？Extend API 放在哪一层？", "问题 5；FMEA 6、7"],
      ["6", "BMC 采用第 7 页还是第 8 页的架构？", "问题 6；FMEA 10"],
      ["7", "编排器宕机时，准入是放行还是拒绝？drain 有没有上限？", "问题 7；FMEA 12、17"],
      ["8", "作业准入时会不会改交换机配置？切片是预置的吗？", "问题 7；FMEA 13、14"],
      ["9", "Scale-up 选哪个标准？超节点多大？", "问题 9"],
      ["10", "时延测量用什么时钟同步？精度多少？", "问题 8；FMEA 18"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [0.45, 6.1, 2.35], rowH: 0.325, fontSize: 9 });
  }

  // 31 ROADMAP
  {
    const s = k.content("PART E  ·  11  ·  ROADMAP", "落地顺序：先拍板，再写清，最后注入故障");
    const cols = [
      ["LuClipboardCheck", "阶段 0：先拍板", "设计评审前定下来", [
        "数据面是否只经 SAI",
        "BMC 独立还是统一（建议独立）",
        "准入改不改交换机配置（建议不改）",
        "Scale-up 标准和超节点规模",
      ]],
      ["LuShieldCheck", "阶段 1：设计里写清", "每项都有文档和负责人", [
        "芯片结果回写与周期对账",
        "SYSDB 恢复流程与恢复时间指标",
        "持久化范围、内容哈希、原子写盘",
        "共享内存协议、缓冲满策略",
        "drain 预算、fail-open、两阶段预留",
      ]],
      ["LuGauge", "阶段 2：故障注入验收", "进入每次版本回归", [
        "kill SYSDB 与写者进程",
        "注满表项、提交中断电",
        "NOS panic 后只靠 BMC 恢复",
        "模拟空调告警、停掉编排器",
      ]],
    ];
    for (let i = 0; i < 3; i++) {
      const [ic, ttl, sub, items] = cols[i];
      await k.card(s, { x: 0.55 + i * 3.0, y: 1.45, w: 2.9, h: 3.55, ic, title: ttl, titleSize: 13, dark: i === 0,
        body: [t(sub, { italic: true, color: i === 0 ? C.tealL : C.tealD, fontSize: 10.5, breakLine: true, paraSpaceAfter: 8 }), ...bullets(items, 10.5)] });
    }
  }

  // 32 TAKEAWAYS
  k.takeaways([
    ["方向可行，问题在恢复", "四处单点和共因不影响性能，影响的是出事时能否发现、能否恢复。"],
    ["状态驱动必须闭环", "芯片结果回写 SYSDB 并周期对账；DSC 计数器换成内容哈希。"],
    ["SYSDB 自身要能重启", "重启不复位芯片、有恢复时间指标，否则它就是整机的单点。"],
    ["BMC 和 NOS 不能同命", "运行时独立，只统一模型和代码；双镜像加看门狗。"],
    ["协同动作要有上限", "编排器宕机时放行，drain 有预算，切片预置，作业只选不改。"],
  ], "带走这五句话");

  // 33 Q&A
  k.qa("cover_overview.jpg", "下一步", "架构设计评审",
    "请设计方先回答 10 个开放问题，\n按答案给 FMEA 重新打分，再确认阶段 0 的四项决策。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
