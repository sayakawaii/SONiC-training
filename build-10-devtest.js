const path = require("path");
const { createKit, C, H, B, M, br, t, mono } = require("./lib");

const OUT = path.join(__dirname, "10-Dev-Test-Training.pptx");
const k = createKit({ title: "开发与测试 Training", foot: "开发与测试  —  Training" });
const { pres } = k;

const RED = "DC2626";
const OK = (s) => ({ text: s, options: { bold: true, color: C.tealD } });
const BAD = (s) => ({ text: s, options: { bold: true, color: RED } });
const note = (s, text, y = 4.95) => s.addText(text, { x: 0.55, y, w: 8.9, h: 0.2, fontFace: B, fontSize: 8, italic: true, color: C.muted, margin: 0 });

async function build() {
  // 1 COVER
  k.cover({
    img: "cover_devtest.jpg", eyebrow: "SONiC TRAINING  ·  DEEP DIVE", title: "开发与测试", sub: "从改一行 orchagent 到 PR 合入",
    quote: [t("改 orchagent 的顺序：先写一个"), t("会失败的测试", { bold: true, color: C.tealL }), t("，再改代码，最后让 CI 证明它。")],
    tags: "sonic-buildimage  ·  build-env  ·  mock_tests  ·  DVS  ·  sonic-mgmt  ·  SWSS_LOG  ·  saiplayer  ·  Azure CI  ·  HLD",
    note: "lab 实验在 spine1 上执行（2026-12-08 04:52–04:59 UTC），仅临时调高日志级别并已恢复；编译和测试命令取自仓库文件，未在本机运行",
  });

  // 2 AGENDA
  await k.agenda([
    ["A", "仓库与编译", "仓库地图 · 两种编法\nCI 流水线", "P3 – P7", "LuGitBranch"],
    ["B", "代码与单元测试", "目录与 Orch 约定\nmock_tests · gmock", "P8 – P13", "LuCode"],
    ["C", "集成测试", "DVS · dvs fixture\nsonic-mgmt", "P14 – P18", "LuContainer"],
    ["D", "日志与调试", "SWSS_LOG · swssloglevel\ngdb · saiplayer", "P19 – P23", "LuBug"],
    ["E", "贡献流程", "PR · CLA · CI · HLD\n一个真实 PR", "P24 – P28", "LuGitPullRequest"],
  ], "前九讲都在读代码；这一讲回答「我要改它，怎么编、怎么测、怎么提交」。", 1);

  // 3 DIVIDER A
  k.divider("div_arch.jpg", "PART A  ·  REPOS & BUILD", "仓库与编译", "代码在哪、怎么编出 swss deb、CI 做了什么");

  // 4 REPO MAP
  {
    const s = k.content("PART A  ·  01  ·  REPO MAP", "仓库地图：一个镜像，七个仓库");
    k.table(s, [
      ["仓库", "放什么", "产物", "本讲依据"],
      ["sonic-buildimage", "镜像构建系统，其余仓库以 submodule 挂在 src/", "sonic-vs.bin · docker-*.gz", "本地 a5805b1"],
      ["sonic-swss", "orchagent、*mgrd、*syncd、tests", "swss / swss-dbg deb", "本地 e1aa62a5"],
      ["sonic-swss-common", "DB 访问、Select、Logger、表抽象", "libswsscommon(-dev)", "上游 master 文件"],
      ["sonic-sairedis", "sairedis 库、syncd、vslib、saiplayer", "libsairedis · libsaivs · syncd", "本地仓库"],
      ["sonic-utilities", "show / config / counterpoll 等 CLI", "sonic-utilities 包", "本地仓库"],
      ["sonic-mgmt", "testbed 部署与系统测试用例", "—", "上游 master 文档"],
      ["SONiC", "HLD、测试计划模板、治理文档", "—", "本地 3a18996"],
    ], { x: 0.55, y: 1.45, w: 8.9, colW: [1.85, 3.45, 2.2, 1.4], rowH: 0.37, fontSize: 8.5, monoCols: [0], firstColAccent: true });
    k.strip(s, { x: 0.55, y: 4.5, w: 4.35, h: 0.55, size: 9, text: "依赖方向：swss 依赖 swss-common 和 sairedis，CLI 只读写 redis" });
    k.strip(s, { x: 5.1, y: 4.5, w: 4.35, h: 0.55, size: 9, text: "spine1 上 swss、libsairedis、libswsscommon 版本号都是 1.0.0" });
  }

  // 5 BUILD VIA BUILDIMAGE
  {
    const s = k.content("PART A  ·  02  ·  SONIC-BUILDIMAGE", "路线一：在 sonic-buildimage 里编 swss deb");
    k.code(s, { x: 0.55, y: 1.45, w: 4.95, h: 2.0, size: 7.5, file: "sonic-buildimage  README.md · README.buildsystem.md", src: `
$ make init                       // 拉取 submodule
$ make configure PLATFORM=vs
$ make target/debs/bookworm/[[swss_1.0.0_amd64.deb]]
$ make target/debs/bookworm/swss_1.0.0_amd64.deb-clean
$ make sonic-slave-bash           // 进入编译容器
$ make KEEP_SLAVE_ON=yes <target> // 编完不退出
$ make BUILD_SKIP_TEST=y <target> // 跳过测试
// README 示例写作 target/debs/swss_…deb；
// slave.mk：DEBS_PATH = $(TARGET_PATH)/debs/$(BLDENV)` });
    k.code(s, { x: 5.7, y: 1.45, w: 3.75, h: 2.0, size: 7.5, file: "rules/swss.mk（节选）", src: `
SWSS = swss_1.0.0_$(CONFIGURED_ARCH).deb
$(SWSS)_SRC_PATH = [[$(SRC_PATH)/sonic-swss]]
$(SWSS)_DEPENDS += $(LIBSAIREDIS_DEV) \\
    $(LIBSAIMETADATA_DEV) $(LIBTEAM_DEV) \\
    $(LIBSWSSCOMMON_DEV) $(LIBSAIVS_DEV) \\
    ...
SONIC_DPKG_DEBS += $(SWSS)
SWSS_DBG = swss-dbg_1.0.0_$(CONFIGURED_ARCH).deb` });
    k.strip(s, { x: 0.55, y: 3.6, w: 4.35, h: 0.95, size: 9, text: [br("submodule 固定版本", { bold: true, color: C.tealD }), t("src/sonic-swss 指向 commit fd85d2c。要编自己的改动，在 src/sonic-swss 里切到你的分支即可。")] });
    k.strip(s, { x: 5.1, y: 3.6, w: 4.35, h: 0.95, size: 9, text: [br("sonic-slave", { bold: true, color: C.tealD }), t("第一次 make 会自动构建 sonic-slave-<发行版> 镜像，所有编译都在里面进行；不支持 root。")] });
    k.strip(s, { x: 0.55, y: 4.65, w: 8.9, h: 0.4, size: 9, text: "产物进镜像：docker-orchagent.gz 就是 SWSS 的容器（README 的 target 列表）" });
  }

  // 6 STANDALONE BUILD
  {
    const s = k.content("PART A  ·  03  ·  STANDALONE", "路线二：在 sonic-swss 仓库里单独编");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 2.15, size: 7.5, file: "build-env/README.md · build-env/build.sh", src: `
// 本地编译容器
$ cd build-env && ./env_init.sh
$ docker compose up -d swss-bookworm
$ docker exec -it -u "\${USER}" swss-bookworm-master bash
$ ./build-env/build.sh          // 可加 GCOV=true / ASAN=true

// build.sh 的核心（CI 也调用它）
./autogen.sh
RUSTFLAGS=-Dwarnings [[dpkg-buildpackage]] -us -uc -b -j"$(nproc)"
RUSTFLAGS=-Dwarnings cargo test --locked` });
    k.code(s, { x: 6.15, y: 1.45, w: 3.3, h: 1.2, size: 7.5, file: "README.md  纯 autotools", src: `
./autogen.sh
./configure
make && sudo make install
// 不会运行 mock_tests` });
    k.strip(s, { x: 6.15, y: 2.75, w: 3.3, h: 0.85, size: 8.5, text: [br("先装依赖", { bold: true, color: C.tealD }), t("libswsscommon-dev、libsairedis-dev、libsaivs-dev，SAI 头文件在 /usr/include/sai")] });
    k.table(s, [
      ["dpkg-buildpackage 步骤", "debian/rules 里做了什么"],
      ["dh_auto_configure", "按 ENABLE_ASAN / ENABLE_GCOV 加 configure 选项"],
      ["dh_auto_build", "make，再 cargo build --release（countersyncd）"],
      ["dh_auto_test", "make check：运行 mock_tests 的 TESTS"],
      ["dh_auto_install", "装到 debian/swss；GCOV 时额外收集覆盖率"],
    ], { x: 0.55, y: 3.75, w: 5.4, colW: [1.75, 3.65], rowH: 0.26, fontSize: 8, monoCols: [0], firstColAccent: true });
    k.strip(s, { x: 6.15, y: 3.75, w: 3.3, h: 1.3, size: 8.5, text: [br("mock_tests 何时编译", { bold: true, color: C.tealD }), br("configure.ac 检查 libsai："), br("找不到（HAVE_SAI 为 false）"), t("才生成 mock_tests 的 Makefile")] });
  }

  // 7 CI
  {
    const s = k.content("PART A  ·  04  ·  CI", "CI：azure-pipelines.yml 的各个阶段");
    const col = [0.55, 2.6, 4.65], w = 1.75, h = 0.55;
    const rows = [
      [["Build", "amd64 · bookworm"], ["BuildDocker", "docker-sonic-vs"], ["Test", "DVS pytest"]],
      [["BuildAsan", "--enable-asan"], ["BuildDockerAsan", "docker-sonic-vs-asan"], ["TestAsan", "continue_on_error"]],
      [["BuildArm", "armhf · arm64"], ["BuildTrixie", "amd64 · armhf · arm64"], ["Gcov", "condition: false"]],
    ];
    rows.forEach((r, ri) => {
      const y = 1.5 + ri * 0.85;
      r.forEach(([a, b], ci) => {
        const hot = ri === 0 && ci !== 1;
        const off = ri === 2 && ci === 2;
        k.box(s, { x: col[ci], y, w, h, fill: hot ? C.navy : C.white, line: hot ? null : C.line, text: [br(a, { bold: true, fontSize: 10, color: hot ? C.tealL : off ? C.muted : C.ink }), t(b, { fontSize: 8, fontFace: M, color: hot ? C.white : off ? C.muted : C.tealD })] });
        if (ci < 2 && !(ri === 2 && ci === 1)) k.arrow(s, col[ci] + w + 0.03, y + h / 2, col[ci + 1] - 0.03, y + h / 2, C.teal, 1.5);
      });
    });
    k.punch(s, { x: 6.75, y: 1.5, w: 2.7, h: 2.25, label: "两类测试", size: 10, italic: false, text: [br("Build 阶段运行 build.sh："), br("编 deb，顺带跑 mock_tests"), br("和 cargo test"), br(" ", { fontSize: 5 }), br("Test 阶段才起 docker-sonic-vs"), t("运行 tests/*.py")] });
    k.strip(s, { x: 0.55, y: 4.1, w: 5.85, h: 0.95, size: 9, text: [br("触发与依赖", { bold: true, color: C.tealD }), br("PR 与推送的分支：master、202???、201???"), t("sonic-swss-common 取同名分支的构件；Test 另跑 single_asic_voq 模式")] });
    k.strip(s, { x: 6.6, y: 4.1, w: 2.85, h: 0.95, size: 9, text: [br("GitHub Actions", { bold: true, color: C.tealD }), t("codeql-analysis、semgrep")] });
  }

  // 8 DIVIDER B
  k.divider("div_core.jpg", "PART B  ·  CODE & UNIT TEST", "代码与单元测试", "目录约定、Orch 模式、mock_tests 与 gmock");

  // 9 CODE LAYOUT
  {
    const s = k.content("PART B  ·  01  ·  LAYOUT", "目录结构与命名约定");
    k.code(s, { x: 0.55, y: 1.45, w: 4.6, h: 2.4, size: 7.5, file: "sonic-swss/", src: `
orchagent/           // *orch.cpp / *orch.h
  flex_counter/ debug_counter/ p4orch/ ...
  [[orchdaemon.cpp]]     // 创建并注册所有 Orch
  Makefile.am        // orchagent_SOURCES
cfgmgr/              // *mgrd：CONFIG_DB → APPL_DB
portsyncd/ fpmsyncd/ neighsyncd/ ...
lib/  warmrestart/  swssconfig/
crates/countersyncd/ // Rust
tests/               // DVS：test_*.py
  [[mock_tests/]]        // gtest：*_ut.cpp
build-env/  debian/  .azure-pipelines/
.github/             // CODEOWNERS · PR 模板` });
    k.table(s, [
      ["对象", "约定", "例子"],
      ["类", "PascalCase", "RouteOrch"],
      ["方法", "camelCase", "doTask · addRoute"],
      ["常量 / 宏", "UPPER_CASE", "SELECT_TIMEOUT"],
      ["文件名", "小写", "routeorch.cpp"],
      ["缩进", "4 个空格", "C++ 与 Python"],
    ], { x: 5.35, y: 1.45, w: 4.1, colW: [1.0, 1.3, 1.8], rowH: 0.36, fontSize: 8.5, monoCols: [2], firstColAccent: true });
    k.strip(s, { x: 5.35, y: 3.75, w: 4.1, h: 1.3, size: 9.5, text: [br("单线程", { bold: true, color: C.tealD }), br("orchagent 主循环是单线程的，不要在 doTask() 里做阻塞调用"), t("来源：.github/copilot-instructions.md", { fontSize: 8, color: C.muted })] });
    k.strip(s, { x: 0.55, y: 4.0, w: 4.6, h: 1.05, size: 9, text: [br("常见坑", { bold: true, color: C.tealD }), br("检查每个 SAI 返回值"), br("doTask 要么处理完，要么留着重试"), t("新功能要考虑 warm restart")] });
  }

  // 10 ORCH PATTERN
  {
    const s = k.content("PART B  ·  02  ·  ORCH PATTERN", "新增一个 Orch：要改的五个地方");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 2.15, size: 7.5, file: "orchagent/orch.h（节选）", src: `
typedef enum {
    task_success, task_invalid_entry, task_failed,
    [[task_need_retry]], task_ignore, task_duplicated
} task_process_status;

class Orch {
    virtual void [[doTask(Consumer &consumer)]] { };
    virtual void doTask(swss::SelectableTimer &timer) { }
    ...` });
    k.code(s, { x: 0.55, y: 3.75, w: 5.4, h: 1.3, size: 7.5, file: "orchagent/orchdaemon.cpp  init()", src: `
SflowOrch *sflow_orch = new SflowOrch(m_applDb, sflow_tables);
m_orchList = { gSwitchOrch, gCrmOrch, gPortsOrch, ...,
               [[sflow_orch]], gDebugCounterOrch, ... };` });
    k.rows(s, [
      ["1  新文件", "xxxorch.cpp / .h，继承 Orch"],
      ["2  订阅", "构造函数里传入要监听的表"],
      ["3  doTask", "处理 m_toSync；要重试的条目留在队列里"],
      ["4  注册", "orchdaemon.cpp 创建，并加入 m_orchList"],
      ["5  编译", "orchagent 与 mock_tests 的 Makefile.am"],
    ], { x: 6.15, y: 1.45, w: 3.3, rowH: 0.64, gap: 0.1, hot: [3], titleSize: 10, bodySize: 8.5 });
  }

  // 11 MOCK ARCH
  {
    const s = k.content("PART B  ·  03  ·  MOCK_TESTS", "mock_tests：真 orchagent，假数据库");
    k.table(s, [
      ["层", "真还是假", "怎么做到"],
      ["被测代码", OK("真"), "tests_SOURCES 直接编入 orchagent/*.cpp"],
      ["数据库", BAD("假"), "mock_table.cpp 把表放进进程内 map，不连 redis"],
      ["DB 配置", OK("真"), "读当前目录的 ./database_config.json"],
      ["SAI", OK("真（vs）"), "链接 libsaivs，ut_helper::initSaiApi(profile)"],
      ["个别 SAI API", BAD("可替换"), "gmock：mock_sai_api.h"],
      ["私有成员", "可访问", "portal.h：#define private public"],
      ["main()", "—", "-lgtest_main -lgmock_main"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [1.2, 1.15, 3.25], rowH: 0.42, fontSize: 8.5, monoCols: [2], firstColAccent: true });
    k.punch(s, { x: 6.35, y: 1.45, w: 3.1, h: 2.1, label: "README", size: 10.5, text: "只验证「配置进、SAI 属性出」的改动写 mock test；依赖内核、多进程或 warm reboot 时才写 DVS test。" });
    k.strip(s, { x: 6.35, y: 3.7, w: 3.1, h: 1.35, size: 9, text: [br("又快又稳", { bold: true, color: C.tealD }), br("单个用例毫秒级"), br("不用容器，不靠 sleep 等待"), t("来源：tests/README.md", { fontSize: 8, color: C.muted })] });
  }

  // 12 GMOCK
  {
    const s = k.content("PART B  ·  04  ·  GMOCK", "用 gmock 断言 SAI 调用：neighorch_ut");
    k.code(s, { x: 0.55, y: 1.45, w: 5.65, h: 3.6, size: 7.5, file: "tests/mock_tests/neighorch_ut.cpp（节选）", src: `
DEFINE_SAI_API_MOCK(neighbor);          // 文件顶部
...
void PostSetUp() override {
    INIT_SAI_API_MOCK(neighbor);
    INIT_SAI_API_MOCK(next_hop);
    [[MockSaiApis()]];                      // 换上 mock 函数表
}
void PreTearDown() override {
    [[RestoreSaiApis()]];
    DEINIT_SAI_API_MOCK(next_hop);
}
TEST_F(NeighOrchTest, MultiVlanDuplicateNeighbor) {
    [[EXPECT_CALL]](*mock_sai_neighbor_api, create_neighbor_entry);
    LearnNeighbor(VLAN_1000, TEST_IP, MAC1);
    ASSERT_EQ(...m_syncdNeighbors.count(VLAN1000_NEIGH), 1);
    EXPECT_CALL(*mock_sai_neighbor_api, remove_neighbor_entry);
    EXPECT_CALL(*mock_sai_neighbor_api, create_neighbor_entry);
    LearnNeighbor(VLAN_2000, TEST_IP, MAC2);
}` });
    k.rows(s, [
      ["默认透传", "ON_CALL(...).WillByDefault 调回原来的 libsaivs 函数"],
      ["只断言关心的", "EXPECT_CALL 检查次数；Times(0) 断言「不该调用」"],
      ["可注入失败", "让某个 API 返回错误，测重试和回滚路径"],
    ], { x: 6.4, y: 1.45, w: 3.05, rowH: 1.1, gap: 0.15, titleSize: 10.5, bodySize: 8.5 });
  }

  // 13 ADD + RUN
  {
    const s = k.content("PART B  ·  05  ·  ADD & RUN", "加一个测试：改哪里、怎么跑");
    k.code(s, { x: 0.55, y: 1.45, w: 4.35, h: 1.95, size: 7.5, file: "tests/mock_tests/Makefile.am（节选）", src: `
TESTS = tests tests_intfmgrd tests_portsyncd ...
tests_SOURCES = aclorch_ut.cpp \\
                ...
                [[sfloworh_ut.cpp]] \\
                ...
    $(top_srcdir)/orchagent/sfloworch.cpp \\
tests_LDADD = $(LDADD_GTEST) $(LDADD_SAI) ... \\
        -lgtest -lgtest_main -lgmock -lgmock_main
LOG_DRIVER = $(top_srcdir)/run-gtest-suite.py` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 1.95, size: 7.5, file: "运行（标准 gtest 用法，未在本机执行）", src: `
$ ./autogen.sh && ./configure && make -j8
$ cd tests/mock_tests
$ make check              // 跑 TESTS 里的全部
$ ./tests --gtest_list_tests
$ ./tests [[--gtest_filter='SflowOrchTest.*']]
// 需在 tests/mock_tests 下运行，
// 才能找到 ./database_config.json` });
    k.rows(s, [
      ["新用例文件", "加到 tests_SOURCES"],
      ["用到新的 orchagent 源文件", "也要加进 tests_SOURCES，否则链接失败"],
      ["新 daemon 的测试", "仿照 tests_portsyncd 加一个 TESTS 目标"],
    ], { x: 0.55, y: 3.55, w: 8.9, rowH: 0.44, gap: 0.08, titleSize: 9.5, bodySize: 9 });
  }

  // 14 DIVIDER C
  k.divider("div_loop.jpg", "PART C  ·  INTEGRATION TESTS", "集成测试", "DVS 虚拟交换机与 sonic-mgmt");

  // 15 DVS OVERVIEW
  {
    const s = k.content("PART C  ·  01  ·  DVS", "DVS：在容器里跑整套 SWSS");
    k.box(s, { x: 0.55, y: 1.5, w: 2.1, h: 1.6, fill: C.white, line: C.line, text: [br("宿主机 pytest", { bold: true, fontSize: 10.5 }), br("tests/test_*.py", { fontSize: 8.5, fontFace: M, color: C.tealD }), t("conftest.py · dvslib/", { fontSize: 8.5, fontFace: M, color: C.tealD })] });
    k.rect(s, { x: 3.1, y: 1.5, w: 3.3, h: 1.6, fill: C.navy, line: null, sh: false });
    s.addText([br("docker-sonic-vs 容器", { bold: true, color: C.tealL, fontSize: 10.5 }), br("redis · orchagent · syncd + libsaivs", { fontFace: M, fontSize: 8.5, color: C.white }), br("*mgrd · *syncd · supervisord", { fontFace: M, fontSize: 8.5, color: C.white }), t("32 个前面板口（create_vnet -n 32）", { fontSize: 8.5, color: C.white })], { x: 3.2, y: 1.5, w: 3.1, h: 1.6, fontFace: B, valign: "middle", align: "center", margin: 0 });
    k.arrow(s, 2.68, 2.1, 3.07, 2.1, C.teal, 2);
    k.arrow(s, 3.07, 2.5, 2.68, 2.5, C.navy, 2);
    s.addText("写 CONFIG_DB / APPL_DB", { x: 0.55, y: 3.15, w: 3.0, h: 0.22, fontFace: B, fontSize: 8.5, color: C.tealD, margin: 0 });
    s.addText("断言 ASIC_DB / STATE_DB", { x: 0.55, y: 3.37, w: 3.0, h: 0.22, fontFace: B, fontSize: 8.5, color: C.navy, margin: 0 });
    k.punch(s, { x: 6.6, y: 1.5, w: 2.85, h: 2.1, label: "何时用", size: 10.5, italic: false, text: [br("内核与 netns 状态"), br("daemon 之间的真实交互"), t("warm / fast reboot 等整机行为")] });
    k.strip(s, { x: 0.55, y: 3.75, w: 4.35, h: 1.3, size: 8.5, text: [br("环境（tests/README.md）", { bold: true, color: C.tealD }), t("Ubuntu 22.04、team 内核模块、Docker CE；pip3 install docker pytest flaky redis …；docker load < docker-sonic-vs.gz")] });
    k.strip(s, { x: 5.1, y: 3.75, w: 4.35, h: 1.3, size: 8.5, text: [br("和 lab 的关系", { bold: true, color: C.tealD }), t("spine1 也是单容器形态：supervisorctl 显示 orchagent、syncd、bgpd、portsyncd 等进程在同一个容器里运行。")] });
  }

  // 16 CONFTEST
  {
    const s = k.content("PART C  ·  02  ·  CONFTEST", "conftest.py：dvs fixture 从哪来");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 3.6, size: 7.5, file: "tests/conftest.py（节选）", src: `
@pytest.fixture(scope="session")
def [[manage_dvs]](request) -> str:
    name = request.config.getoption("--dvsname")
    ...
    def update_dvs(log_path, new_dvs_env=[]):
        if force_recreate or new_dvs_env != curr_dvs_env \\
           or dvs is None:
            dvs = DockerVirtualSwitch(name, imgname, keeptb, ...)
        else:
            dvs.net_cleanup(); ...; dvs.restart()  // 回到干净状态
        return dvs
    yield update_dvs
    dvs.get_logs(); dvs.destroy()

@pytest.fixture(scope="module")
def [[dvs]](request, manage_dvs) -> DockerVirtualSwitch:
    dvs_env = getattr(request.module, "DVS_ENV", [])
    ...
    return manage_dvs(log_path, dvs_env)` });
    k.table(s, [
      ["选项", "作用"],
      ["--dvsname", "复用已起好的容器"],
      ["--forcedvs", "端口不足 32 时自动补"],
      ["--imgname", "指定镜像 tag"],
      ["--keeptb", "测完保留容器"],
      ["--force-recreate-dvs", "每个模块重建"],
      ["--max_cpu", "限制 CPU 数"],
    ], { x: 6.35, y: 1.45, w: 3.1, colW: [1.5, 1.6], rowH: 0.33, fontSize: 8, monoCols: [0] });
    k.strip(s, { x: 6.35, y: 3.95, w: 3.1, h: 1.1, size: 8.5, text: [br("manage_dvs：整个 session 一份"), br("dvs：每个测试模块取一次"), t("DVS_ENV 变化时才重建容器")] });
  }

  // 17 DVS TEST + RUN
  {
    const s = k.content("PART C  ·  03  ·  WRITE & RUN", "写一个 DVS 用例，再只跑这一个");
    k.code(s, { x: 0.55, y: 1.45, w: 5.6, h: 2.45, size: 7.5, file: "tests/test_drop_counters.py（节选）", src: `
def setup_db(self, dvs):
    self.config_db = swsscommon.DBConnector(4, dvs.redis_sock, 0)
    self.flex_db = swsscommon.DBConnector(5, dvs.redis_sock, 0)
def test_createAndRemoveDropCounterBasic(self, dvs, testlog):
    self.setup_db(dvs)
    self.create_drop_counter(name, PORT_INGRESS_DROPS)
    self.add_drop_reason(name, reason)        // 写 CONFIG_DB
    time.sleep(3)
    self.[[waitForFlexState]]([PORT_STAT_BASE], PORT_DEBUG_COUNTER_LIST)
    assert len(asic_state_table.getKeys()) == 1   // 查 ASIC_DB
def [[test_nonflaky_dummy]]():
    pass` });
    k.strip(s, { x: 6.35, y: 1.45, w: 3.1, h: 1.15, size: 8.5, text: [br("和第 09 讲对应", { bold: true, color: C.tealD }), t("这正是 lab 里 dropconfig 走过的路径，只是换成断言")] });
    k.strip(s, { x: 6.35, y: 2.75, w: 3.1, h: 1.15, size: 8.5, text: [br("末尾的 dummy 用例", { bold: true, color: C.tealD }), t("README：--force-flaky 重试最后一个用例时会丢日志")] });
    k.code(s, { x: 0.55, y: 4.05, w: 8.9, h: 1.0, size: 7.5, file: "tests/README.md 中的用法（未在本机运行）", src: `
$ cd sonic-swss/tests
$ sudo pytest -v test_drop_counters.py::TestDropCounters::[[test_createAndRemoveDropCounterBasic]]
$ sudo pytest --dvsname=vs --forcedvs test_drop_counters.py     // 复用名为 vs 的容器` });
  }

  // 18 SONIC-MGMT
  {
    const s = k.content("PART C  ·  04  ·  SONIC-MGMT", "sonic-mgmt：在 testbed 上跑系统测试");
    k.table(s, [
      ["目录", "内容"],
      ["ansible/", "testbed 部署、拓扑、minigraph"],
      ["tests/", "pytest 用例，如 crm/test_crm.py"],
      ["spytest/ · sdn_tests/", "其他测试框架"],
      ["docs/testbed/", "README.testbed.VsSetup.md 等"],
      ["setup-container.sh", "起开发容器"],
    ], { x: 0.55, y: 1.45, w: 4.0, colW: [1.55, 2.45], rowH: 0.36, fontSize: 8.5, monoCols: [0], firstColAccent: true });
    k.code(s, { x: 4.75, y: 1.45, w: 4.7, h: 2.2, size: 7.5, file: "docs/testbed/README.testbed.VsSetup.md", src: `
$ ./setup-container.sh -n <container name> -d /data
$ ./testbed-cli.sh -t vtestbed.yaml -m veos_vtb \\
      add-topo vms-kvm-t0 password.txt
$ ./testbed-cli.sh -t vtestbed.yaml -m veos_vtb \\
      deploy-mg vms-kvm-t0 veos_vtb password.txt
$ cd tests && [[./run_tests.sh]] -n vms-kvm-t0 \\
      -d vlab-01 -c bgp/test_bgp_fact.py \\
      -f vtestbed.yaml -i ../ansible/veos_vtb` });
    k.table(s, [
      ["", "mock_tests", "DVS", "sonic-mgmt"],
      ["对象", "单个 Orch", "整个 SWSS 容器", "整机加邻居"],
      ["环境", "测试进程内", "docker-sonic-vs", "KVM 或物理 testbed"],
      ["sonic-swss CI", "Build 阶段", "Test 阶段", "不在其中"],
    ], { x: 0.55, y: 3.85, w: 8.9, colW: [1.7, 2.2, 2.4, 2.6], rowH: 0.27, fontSize: 8.5, firstColAccent: true });
  }

  // 19 DIVIDER D
  k.divider("div_adv.jpg", "PART D  ·  LOGGING & DEBUG", "日志与调试", "SWSS_LOG、swssloglevel、gdb 与 saiplayer");

  // 20 SWSS_LOG
  {
    const s = k.content("PART D  ·  01  ·  SWSS_LOG", "SWSS_LOG_*：五个级别加三个辅助宏");
    k.table(s, [
      ["宏（common/logger.h）", "作用"],
      ["SWSS_LOG_ERROR / WARN / NOTICE", "对应 syslog 的 ERR / WARNING / NOTICE"],
      ["SWSS_LOG_INFO / DEBUG", "默认级别 NOTICE 时不输出"],
      ["SWSS_LOG_ENTER()", "DEBUG 下打印 :> func: enter 和 :< func: exit"],
      ["SWSS_LOG_TIMER(msg)", "作用域计时"],
      ["SWSS_LOG_THROW(msg)", "记一条 ERROR 并抛出异常"],
    ], { x: 0.55, y: 1.45, w: 5.6, colW: [2.55, 3.05], rowH: 0.4, fontSize: 8.5, monoCols: [0], firstColAccent: true });
    k.code(s, { x: 0.55, y: 3.95, w: 5.6, h: 1.1, size: 7.5, file: "common/logger.cpp", src: `
void Logger::write(Priority prio, const char *fmt, ...)
{
    if ([[prio > m_minPrio]]) return;   // 过滤在函数里面` });
    k.punch(s, { x: 6.35, y: 1.45, w: 3.1, h: 2.3, label: "注意", size: 10.5, text: "宏本身不判断级别：参数先求值，再进 write() 比较。DEBUG 日志里的表达式在 NOTICE 下照样执行，P27 的 PR 就修了这样一个 bug。" });
    k.strip(s, { x: 6.35, y: 3.95, w: 3.1, h: 1.1, size: 9, text: [br("DEBUG 很吵", { bold: true, color: C.tealD }), br("SWSS_LOG_ENTER 给每个函数加进出两行"), t("P21 的 DEBUG 窗口 10 s 就有 305 行")] });
  }

  // 21 SWSSLOGLEVEL LAB
  {
    const s = k.content("PART D  ·  02  ·  LAB", "实验：临时把 orchagent 调到 INFO / DEBUG");
    k.code(s, { x: 0.55, y: 1.45, w: 5.4, h: 1.85, size: 7.5, file: "spine1  2026-12-08 04:57:59 – 04:58:29", src: `
$ redis-cli -n 4 hgetall 'LOGGER|orchagent'
LOGLEVEL NOTICE  LOGOUTPUT SYSLOG          // 原始状态
$ [[swssloglevel -l INFO -c orchagent]]       // 04:57:59
$ redis-cli -n 4 hget 'LOGGER|orchagent' LOGLEVEL
INFO
$ swssloglevel -l DEBUG -c orchagent      // 04:58:19
$ swssloglevel -l NOTICE -c orchagent     // 04:58:29 恢复` });
    k.table(s, [
      ["时间窗", "orchagent 行数"],
      ["INFO，20 s", "11 INFO · 21 ERR"],
      ["DEBUG，10 s", "305 DEBUG · 6 INFO · 12 ERR"],
      ["恢复后 10 s", OK("0 条 INFO / DEBUG")],
    ], { x: 6.15, y: 1.45, w: 3.3, colW: [1.2, 2.1], rowH: 0.44, fontSize: 8.5, firstColAccent: true });
    k.code(s, { x: 0.55, y: 3.45, w: 8.9, h: 1.0, size: 7.5, file: "/var/log/syslog（DEBUG 窗口）", src: `
04:58:19.424535 spine1 DEBUG #orchagent: :> flush: enter
04:58:19.424647 spine1 DEBUG #orchagent: :> stub_set_switch_attribute: enter
04:58:29.356820 spine1 DEBUG #orchagent: :- [[swssPrioNotify]]: Changing logger minPrio to NOTICE` });
    k.strip(s, { x: 0.55, y: 4.55, w: 8.9, h: 0.5, size: 9, text: "swssloglevel 写 CONFIG_DB 的 LOGGER 表，进程内 settingThread 收到后改 m_minPrio，无需重启。" });
  }

  // 22 READING SYSLOG
  {
    const s = k.content("PART D  ·  03  ·  READING LOGS", "读日志的两个坑：重复折叠与周期性 ERR");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.15, size: 7.5, file: "spine1  /var/log/syslog", src: `
Nov 30 03:32:45 ERR #orchagent: :- addHostIntfs: Failed to create host interface for port Ethernet24
Nov 30 03:32:45 ERR #orchagent: :- handleSaiFailure: Encountered failure in create operation, ...HOSTIF
Dec  8 04:57:41 ERR #orchagent: [[message repeated 361 times]]: [ :- start: Encountered failure in ...]` });
    k.code(s, { x: 0.55, y: 2.75, w: 5.4, h: 2.3, size: 7.5, file: "orchagent/orchdaemon.cpp  start()", src: `
if (diff.count() >= SELECT_TIMEOUT)      // 1000 ms
{
    { TaskTimer t(m_taskStats["flush"]); flush(); }
    string orchHealthError;
    if ([[getSaiFailureStatus]](orchHealthError))
    {
        SWSS_LOG_ERROR("%s", orchHealthError.c_str());
    }
    flush();
}` });
    k.strip(s, { x: 6.15, y: 2.75, w: 3.3, h: 1.08, size: 8.5, text: [br("重复折叠", { bold: true, color: C.tealD }), br("rsyslog.conf 开了 $RepeatedMsgReduction"), t("按行计数会严重低估")] });
    k.strip(s, { x: 6.15, y: 3.97, w: 3.3, h: 1.08, size: 8.5, text: [br("每秒一条 ERR", { bold: true, color: C.tealD }), br("11-30 启动时 hostif 创建失败"), t("此后每秒重报，早于本实验")] });
  }

  // 23 GDB + SAIPLAYER
  {
    const s = k.content("PART D  ·  04  ·  GDB & SAIPLAYER", "gdb 与 saiplayer：现场调试与录制回放");
    k.code(s, { x: 0.55, y: 1.45, w: 4.35, h: 1.5, size: 7.5, file: "spine1  工具检查", src: `
saiplayer      /usr/bin/saiplayer
saidump        /usr/bin/saidump
gdb            [[MISSING]]
core_pattern   |/usr/share/apport/apport ...
ulimit -c      unlimited` });
    k.code(s, { x: 0.55, y: 3.1, w: 4.35, h: 1.95, size: 7.5, file: "spine1  sairedis.rec 第 2 列统计", src: `
23288 q / Q     // 能力查询与响应
  220 g  260 G  // get 与响应
  166 p         // counter polling（第 09 讲）
  107 c   68 s   9 r
   30 a / A     // INIT_VIEW 等通知 syncd
   28 E         // 失败响应` });
    k.code(s, { x: 5.1, y: 1.45, w: 4.35, h: 2.15, size: 7.5, file: "sonic-sairedis/saiplayer/SaiPlayer.cpp  replay()", src: `
switch (op) {
  case 'c': api = SAI_COMMON_API_CREATE; break;
  case 'r': api = SAI_COMMON_API_REMOVE; break;
  case 's': api = SAI_COMMON_API_SET;    break;
  case 'g': api = SAI_COMMON_API_GET;    break;
  case 'q': continue;  // TODO
  case [['p']]: continue;  // TODO: counter polling
  case '#': case 'n': continue;
}` });
    k.strip(s, { x: 5.1, y: 3.75, w: 4.35, h: 1.3, size: 8.5, text: [br("本次未执行", { bold: true, color: C.tealD }), t("回放会真的创建 SAI 对象，只能在独立的 vs 容器里做。gdb 需调试镜像：INSTALL_DEBUG_TOOLS=y 编出 *-dbg docker，源码在 /src。")] });
  }

  // 24 DIVIDER E
  k.divider("div_hands.jpg", "PART E  ·  CONTRIBUTE", "贡献流程与实例", "从 fork 到合入，再看一个真实 PR");

  // 25 PR FLOW
  {
    const s = k.content("PART E  ·  01  ·  PR FLOW", "从 fork 到合入：一个 PR 要经过什么");
    const steps = [
      ["Fork", "建分支"],
      ["commit -s", "Signed-off-by"],
      ["PR 模板", "动机 · 做法 · 验证"],
      ["EasyCLA", "机器人检查 CLA"],
      ["CODEOWNERS", "自动请求 reviewer"],
      ["CI 通过", "maintainer 合入"],
    ];
    const w = 1.36, gap = 0.148;
    steps.forEach(([a, b], i) => {
      const x = 0.55 + i * (w + gap);
      k.box(s, { x, y: 1.55, w, h: 0.8, fill: i === 5 ? C.navy : C.white, line: i === 5 ? null : C.line, text: [br(a, { bold: true, fontSize: 10, color: i === 5 ? C.tealL : C.ink }), t(b, { fontSize: 8, color: i === 5 ? C.white : C.tealD })] });
      k.num(s, x - 0.08, 1.45, i + 1, 0.28);
      if (i < 5) k.arrow(s, x + w + 0.01, 1.95, x + w + gap - 0.01, 1.95, C.teal, 1.5);
    });
    k.code(s, { x: 0.55, y: 2.6, w: 4.35, h: 1.55, size: 7.5, file: "README.md  commit 格式", src: `
[component/folder touched]: Description intent

[List of changes]

Signed-off-by: Your Name your@email.com
$ git commit [[-s]]       // 自动追加 Signed-off-by` });
    k.code(s, { x: 5.1, y: 2.6, w: 4.35, h: 1.55, size: 7.5, file: ".github/CODEOWNERS（节选）", src: `
*                       @prsunny
/orchagent/bufferorch*  @kperumalbfn
/orchagent/pfc*         @kperumalbfn
/orchagent/mux*         @Ndancejic
/orchagent/acl*         @bingwang-ms` });
    k.strip(s, { x: 0.55, y: 4.3, w: 8.9, h: 0.75, size: 9, text: "CONTRIBUTING.md：PR 要附测试和文档，约 48 小时内有人响应；CLA 由 Linux Foundation EasyCLA 管理。每个 PR 最终合成一个 commit。" });
  }

  // 26 HLD
  {
    const s = k.content("PART E  ·  02  ·  HLD", "大功能先写 HLD：SONiC 仓库里的流程");
    k.rows(s, [
      ["1  登记", "在 SONiC 项目里登记 feature，写明目标 release"],
      ["2  写 HLD", "按 doc/guidelines/hld_template.md 写，向 sonic-net/SONiC 提 PR"],
      ["3  评审", "标为 HLD Ready for Review，在每周社区会议上评审"],
      ["4  实现", "按反馈更新 HLD，同时提代码 PR，并链接到 HLD PR"],
      ["5  完成", "HLD PR 与所有代码 PR 都合入后标记 Done"],
    ], { x: 0.55, y: 1.45, w: 5.2, rowH: 0.6, gap: 0.1, hot: [2], titleSize: 10, bodySize: 8.5 });
    k.code(s, { x: 5.95, y: 1.45, w: 3.5, h: 2.75, size: 7.5, file: "hld_template.md 章节", src: `
1. Revision      2. Scope
3. Definitions   4. Overview
5. Requirements
6. Architecture Design
7. [[High-Level Design]]
8. SAI API
9. Configuration and management
10. Warmboot and Fastboot Impact
11. Memory Consumption
12. Restrictions/Limitations
13. [[Testing Requirements/Design]]
14. Open/Action items` });
    k.strip(s, { x: 5.95, y: 4.35, w: 3.5, h: 0.7, size: 8.5, text: [br("第 09 讲对应的 HLD："), t("doc/drop_counters/ · doc/flex_counter/", { fontFace: M, fontSize: 8 })] });
    note(s, "流程来自 SONiC 仓库「Github Project User Guide for SONiC Project.md」");
  }

  // 27 WORKED EXAMPLE
  {
    const s = k.content("PART E  ·  03  ·  WORKED EXAMPLE", "实例 #4518：一行修复加一个用例");
    k.code(s, { x: 0.55, y: 1.45, w: 8.9, h: 1.3, size: 7.5, file: "orchagent/sfloworch.cpp  SflowOrch::doTask()    git show cbcabdc8", src: `
auto sflowInfo = m_sflowPortInfoMap.find(port.m_port_id);
if (sflowInfo != m_sflowPortInfoMap.end()) { rate = ...; admin_state = ...; }
SWSS_LOG_DEBUG(" Existing Cfg portOid %" PRIx64 " admin %d rate %d dir %s", port.m_port_id, ...,
-   sflowInfo->second.m_sample_dir.c_str());
+   [[(sflowInfo != m_sflowPortInfoMap.end()) ? sflowInfo->second.m_sample_dir.c_str() : "n/a"]]);` });
    k.code(s, { x: 0.55, y: 2.9, w: 5.65, h: 2.15, size: 7.5, file: "tests/mock_tests/sfloworh_ut.cpp  新增用例（节选）", src: `
TEST_F(SflowOrchTest, SflowSessionSetOnPortNotInMapDoesNotCrash)
{
    MockSflowOrch mock_orch;
    mock_orch.doSflowTableTask(enable);       // global admin up
    auto session = ...{"Ethernet0", SET_COMMAND,
        {{"admin_state","up"}, {"sample_rate","1000"}, ...}};
    [[EXPECT_NO_THROW]](mock_orch.doSflowSessionTableTask(session));
    auto info = Portal::SflowOrchInternal::getSflowPortInfoMap(...);
    EXPECT_NE(info.find(port.m_port_id), info.end());
}` });
    k.rows(s, [
      ["改动", "2 个文件，+39 / −1"],
      ["为什么", "解引用 end() 属于未定义行为"],
      ["提交", "标题带组件和 PR 号，正文有 Signed-off-by"],
    ], { x: 6.4, y: 2.9, w: 3.05, rowH: 0.62, gap: 0.1, titleSize: 10, bodySize: 8.5 });
  }

  // 28 CHEAT SHEET
  {
    const s = k.content("PLAYBOOK  ·  CHEAT SHEET", "速查与 lab 声明");
    k.table(s, [
      ["想做", "命令"],
      ["编 swss deb（仓库内）", "./build-env/build.sh"],
      ["编 swss deb（buildimage）", "make target/debs/bookworm/swss_1.0.0_amd64.deb"],
      ["跑 mock test", "cd tests/mock_tests && ./tests --gtest_filter='X.*'"],
      ["跑 DVS test", "cd tests && sudo pytest -v test_x.py::TestX::test_y"],
      ["调日志级别", "swssloglevel -l DEBUG -c orchagent"],
      ["看所有组件级别", "swssloglevel -p"],
      ["看下发记录", "grep '|c|' /var/log/swss/sairedis.rec"],
    ], { x: 0.55, y: 1.45, w: 5.9, colW: [1.75, 4.15], rowH: 0.4, fontSize: 8, firstColAccent: true, monoCols: [1] });
    k.punch(s, { x: 6.65, y: 1.45, w: 2.8, h: 3.6, label: "LAB 声明", size: 9.5, italic: false, text: [br("spine1 唯一写操作："), br("orchagent 日志级别改为 INFO、DEBUG，04:58:29 改回 NOTICE"), br(" ", { fontSize: 5 }), br("复查：LOGGER|orchagent 为 NOTICE / SYSLOG；恢复后无 INFO、DEBUG 行；BGP 4 个邻居都是 Established。"), br(" ", { fontSize: 5 }), br("未运行："), br("编译、mock / DVS 测试"), t("sonic-mgmt、saiplayer 回放、gdb")] });
    s.addText("命令来自各仓库 README、Makefile 与 azure-pipelines.yml；表中 X、test_x 为占位符", { x: 0.55, y: 4.75, w: 5.9, h: 0.3, fontFace: B, fontSize: 8.5, italic: true, color: C.muted, margin: 0, valign: "top" });
  }

  // 29 TAKEAWAYS
  k.takeaways([
    ["仓库分工", "swss 依赖 swss-common 和 sairedis；buildimage 用 submodule commit 把它们组合成镜像。"],
    ["两种编法", "整机用 make target/debs/…；只改 swss 时在仓库里跑 build-env/build.sh，更快。"],
    ["先写 mock test", "配置进、SAI 属性出的改动用 gtest 加 libsaivs；DVS 留给内核和多进程场景。"],
    ["日志能热调", "swssloglevel 改 LOGGER 表即时生效，用完改回；读日志注意重复折叠。"],
    ["PR 有固定格式", "组件前缀、Signed-off-by、PR 模板、EasyCLA、CI 通过；大功能先过 HLD。"],
  ]);

  // 30 Q&A
  k.qa("cover_devtest.jpg", "下一讲", "11 Warm / Fast Reboot", "orchagent 如何在重启中保持转发：warm restart 状态机、对账，以及 fast reboot 的区别。");

  await k.save(OUT);
}

build().catch((e) => { console.error(e); process.exit(1); });
