const path = require("path");
const { createKit, C, B, t } = require("../lib");

const OUT = path.join(__dirname, "Arch-Risk-Review-Leader.pptx");

async function build() {
  const k = createKit({ title: "新架构风险评审（Leader 版）", foot: "新架构风险评审  —  Leader 版" });

  // 1 CONCLUSION + RISKS
  {
    const s = k.content("CONCLUSION  ·  FTA + FMEA", "结论：方向可行，4 个单点要先补");
    k.strip(s, { x: 0.55, y: 1.42, w: 8.9, h: 0.55, label: "分析方法", size: 9.5, text:
      "故障树（FTA）：从 4 个最坏结果往下拆，找出 6 个单点与共因失效。FMEA：逐项分析 18 个失效模式，按严重度排序。下面 4 项都是最高严重度（S9），且 PPT 未设防护。" });
    const cards = [
      ["LuDatabase", "状态驱动不闭环", "芯片下发失败或两库不一致时，流量黑洞，但所有系统都显示正常。", "FTA 单点 · FMEA S9 / D8"],
      ["LuServer", "SYSDB 是单点", "SYSDB 一崩溃，所有模块同时失去状态，可能要整机重启。", "FTA 单点 · FMEA S9 / D3"],
      ["LuShieldCheck", "BMC 与 NOS 同命", "统一架构下，NOS 故障时远程恢复手段一起失效，只能派人到现场。", "FTA 共因 · FMEA S9 / D9"],
      ["LuTriangleAlert", "协同放大故障", "编排器宕机就不能上新作业，一次空调告警还可能让大片算力下线。", "FTA 单点 · FMEA S9 / D4"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, ttl, body, basis] = cards[i];
      await k.card(s, { x: 0.55 + i * 2.25, y: 2.1, w: 2.15, h: 2.3, ic, title: ttl, titleSize: 11.5, titleFont: B, dark: i === 0, bodySize: 11,
        body: [t(body, { breakLine: true, paraSpaceAfter: 8 }), t(basis, { bold: true, fontSize: 8.5, color: i === 0 ? C.tealL : C.tealD })] });
    }
    k.punch(s, { x: 0.55, y: 4.52, w: 8.9, h: 0.5, label: "一句话", size: 12, labelW: 0.8,
      text: "不是性能问题，而是出事时发现不了、恢复不了。D 为检测难度，越高越难发现。" });
  }

  // 2 FIXES + ROADMAP
  {
    const s = k.content("SOLUTION", "方案：4 个风险怎么补");
    k.rows(s, [
      ["状态驱动闭环", "芯片下发结果写回 SYSDB 并周期对账；两库校验从计数器改为内容哈希；路由装进芯片后再通告。"],
      ["SYSDB 可独立重启", "SYSDB 重启时芯片不复位、转发不中断；定出恢复时间指标，纳入每次版本回归。"],
      ["BMC 运行时独立", "独立的 SoC、供电和管理网口，只统一 Redfish 模型和代码库；NOS 与 BMC 都做双镜像。"],
      ["协同动作设上限", "编排器宕机时放行；drain 按故障域设预算，超出需人工确认；网络切片预置，作业只选不改。"],
    ], { x: 0.55, y: 1.42, w: 8.9, rowH: 0.58, gap: 0.08, titleSize: 11, bodySize: 9.5 });
    const steps = [
      ["阶段 0  先拍板", "4 项决策（见下页）"],
      ["阶段 1  写进设计", "每项方案有文档、有负责人"],
      ["阶段 2  故障注入验收", "kill SYSDB、NOS panic、模拟空调告警"],
    ];
    steps.forEach(([h1, d], i) => {
      const x = 0.55 + i * 3.05;
      k.box(s, { x, y: 4.22, w: 2.75, h: 0.8, fill: i === 0 ? C.navy : C.white, sh: true, line: i === 0 ? null : "E2E8F0",
        text: [t(h1, { bold: true, fontSize: 11, color: i === 0 ? C.tealL : C.ink, breakLine: true }), t(d, { fontSize: 9, color: i === 0 ? "E2E8F0" : C.body })] });
      if (i < 2) k.arrow(s, x + 2.78, 4.62, x + 3.02, 4.62);
    });
  }

  // 3 DECISIONS
  {
    const s = k.content("DECISIONS", "需要拍板的 4 项决策");
    k.table(s, [
      ["决策", "建议", "理由"],
      ["数据面是否只经 SAI", "只经 SAI；SAI 之外的能力集中在一个扩展模块", "PPT 第 6、10 页说法矛盾；直连 SDK 会让双栈无法复用"],
      ["BMC 独立还是统一", "独立（PPT 第 7 页方案）", "统一架构是共因失效，检测难度 9，出事那天才发现"],
      ["作业准入改不改交换机配置", "不改：静态模板 + 预置切片", "RoCE 后端常规是一次配置、运行少改；动态改配置会波及其他作业"],
      ["Scale-up 选哪个标准", "先定标准和超节点规模，再定调度粒度", "PPT 第 2 页与第 1、5 页不一致；全 Mesh 规模受端口限制"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [2.2, 3.0, 3.7], rowH: 0.52, fontSize: 9.5, firstColAccent: true });
    k.punch(s, { x: 0.55, y: 4.45, w: 8.9, h: 0.57, label: "下一步", size: 11.5, labelW: 0.8,
      text: "决策定下来后按 FMEA 重新打分。完整的故障树、FMEA 和逐项方案见工程版（33 页）。" });
  }

  // 4 BACKUP: RISK MATRIX
  {
    const s = k.content("BACKUP  ·  FMEA RANKING", "备用：18 个失效模式的风险排序");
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
      s.addText(r, { x: 0.55, y: gy + i * (ch + 0.05), w: 0.9, h: ch, fontFace: "Georgia", fontSize: 14, bold: true, color: C.ink, align: "center", valign: "middle", margin: 0 });
      cols.forEach((_, j) => {
        const fill = i === 0 ? (j === 2 ? "7F1D1D" : "B91C1C") : i === 1 ? (j === 2 ? "B91C1C" : "FEE2E2") : i === 2 ? "FEF3C7" : "F1F5F9";
        const dark = ["7F1D1D", "B91C1C"].includes(fill);
        k.box(s, { x: gx + j * (cw + 0.05), y: gy + i * (ch + 0.05), w: cw, h: ch, text: cells[`${i},${j}`] || "", fill, color: dark ? C.white : C.ink, size: 9.5, bold: dark, line: "E2E8F0" });
      });
    });
    k.strip(s, { x: 0.55, y: 4.62, w: 8.9, h: 0.42, label: "对应关系", size: 9, text:
      "编号为工程版 FMEA 行号。状态驱动不闭环含 1、3、4、5、8；SYSDB 含 2；BMC 含 10、11；协同含 12–17。" });
  }

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
