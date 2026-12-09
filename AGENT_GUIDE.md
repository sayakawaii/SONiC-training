# SONiC training deck series — guide for deck-building agents

Working dir: `C:\Users\mingheh\Downloads\orchagent-training\` (bash: `/c/Users/mingheh/Downloads/orchagent-training`).
Audience: engineers new to switching / SONiC who already finished the main series. Body text in Chinese, technical terms / code / identifiers kept in English.

## Series order (used for every deck's last slide "下一讲")

| No. | File | Footer (`foot`) | Next deck (Q&A slide) |
|---|---|---|---|
| 00 | `00-SONiC-Overview-Training.pptx` | `SONiC 总览  —  Training` | 01 交换机转发基础 |
| 01–04 + orchagent | existing, do not touch | | |
| 05 | `05-PortsOrch-Training.pptx` | `PortsOrch  —  Training` | 06 cfgmgr |
| 06 | `06-Cfgmgr-Training.pptx` | `cfgmgr  —  Training` | 07 路由下发路径 |
| 07 | `07-Route-Path-Training.pptx` | `路由下发路径  —  Training` | 08 syncd / sairedis 深入 |
| 08 | `08-Syncd-Deep-Dive-Training.pptx` | `syncd / sairedis 深入  —  Training` | 09 计数器与监控 |
| 09 | `09-Counters-Monitoring-Training.pptx` | `计数器与监控  —  Training` | 10 开发与测试 |
| 10 | `10-Dev-Test-Training.pptx` | `开发与测试  —  Training` | 11 Warm / fast reboot |
| 11 | `11-Warm-Reboot-Training.pptx` | `Warm / Fast Reboot  —  Training` | 12 ACL |
| 12 | `12-ACL-Training.pptx` | `ACL  —  Training` | 13 Buffer / QoS / PFC |
| 13 | `13-QoS-Buffer-Training.pptx` | `Buffer / QoS / PFC  —  Training` | 14 VXLAN / EVPN |
| 14 | `14-VXLAN-EVPN-Training.pptx` | `VXLAN / EVPN  —  Training` | 15 Dual-ToR / MUX |
| 15 | `15-DualToR-MUX-Training.pptx` | `Dual-ToR / MUX  —  Training` | 16 SRv6 / DASH |
| 16 | `16-SRv6-DASH-Training.pptx` | `SRv6 / DASH  —  Training` | 系列完结：recap of the whole series (label "系列回顾") |

Full reading order: 00 → 01 → 02 → orchagent 培训 → 03 → 04 → 05 → … → 16.
Size: 00 and 05–11 = 25–30 slides. 12–16 = 15–20 slides.

## Tooling

- Build script: `build-NN-<name>.js`, run `node build-NN-<name>.js`. Copy the structure of `build-04-debug.js` (read it fully first; it is the best template) and `build-03-l3.js`.
- Kit: `lib.js` → `createKit({ title, foot })`. Read `lib.js` fully. Helpers: `cover`, `agenda` (5 parts `[L, title, desc, pages, icon]`), `divider(img, label, title, sub)`, `content(eyebrow, title)`, `card` (async), `iconPanel` (async), `punch`, `strip`, `code` (`[[x]]` highlight, `//` or leading `#` comment), `table` (`colW`, `rowH`, `fontSize`, `monoCols`, `firstColAccent`, cell objects), `rows`, `box`, `rect`, `arrow`, `line`, `num`, `label`, `takeaways`, `qa(img, "下一讲", nextTitle, nextDesc)`, `save`.
- Icons: names from `react-icons/lu` (e.g. `LuCable`, `LuRoute`). A wrong name throws "missing icon" — check with `node -e "console.log(!!require('react-icons/lu').LuXxx)"`.
- **Do NOT edit** `lib.js`, `render.ps1`, `render-lock.sh`, or any other deck's build file. Put any extra helper inside your own build file.
- Images in `img/`: covers `cover_overview, cover_ports, cover_cfgmgr, cover_route, cover_syncd, cover_counters, cover_devtest, cover_warm, cover_acl, cover_qos, cover_vxlan, cover_mux, cover_srv6` (.jpg); dividers `div_arch, div_core, div_loop, div_adv, div_hands, div_l2, div_l3, div_pipe` (.jpg). Use your deck's cover on slide 1 and the Q&A slide (or `cover.jpg` if text overlaps artwork).
- Render (MUST use the lock wrapper, PowerPoint is shared by several agents): `bash render-lock.sh NN-Xxx-Training.pptx pngNN`. Output `pngNN/Slide1.PNG …`.
- Use `py` not `python` on this machine.

## Content rules

- Facts must be real. Code snippets must be copied (trimmed with `...` allowed) from actual source; put file + function in the code block `file:` label. Lab outputs must be real outputs you captured. If something is not verified in source or lab, either drop it or label it clearly on the slide (e.g. "未在 lab 复现，取自源码").
- Source code:
  - sonic-swss (orchagent, cfgmgr, fpmsyncd, portsyncd, neighsyncd, …): `C:\Users\mingheh\.copilot\copilot-worktrees\sonic-swss\sayakawaii-effective-giggle\`
  - sonic-sairedis (syncd, lib, meta, vslib): `C:\Users\mingheh\src\sonic-sairedis\`
  - sonic-utilities (CLI, scripts/fast-reboot, warm-reboot, show/config): `C:\Users\mingheh\src\sonic-utilities\`
  - Other repos (sonic-buildimage, sonic-swss-common, SONiC wiki/HLDs, sonic-mgmt): shallow-clone into `C:\Users\mingheh\src\` if needed, or WebFetch raw GitHub files.
- Each deck structure: cover → agenda → 4–5 parts each starting with a divider → hands-on / cheat sheet → takeaways (5 items) → Q&A with "下一讲" (see table). Section page ranges in the agenda must match the actual slide numbers.
- Visual style is fixed (navy + teal, Georgia titles, Calibri body, Consolas code). Prefer diagrams, tables, timelines and real code/lab output over bullet walls.
- Layout limits (slide is 10 × 5.625 in; content area x 0.55–9.45, y 1.45–5.05):
  - Content title (`k.content`) must fit on ONE line: roughly ≤ 24 CJK chars (Latin chars count ~0.55). Divider title ≤ ~14 CJK chars.
  - Agenda card descriptions: ≤ ~2 short lines; use `\n` to control breaks.
  - Code blocks: at size 7.5 a w=8.9 block fits ~105 monospace chars per line, w=5.4 ~62, w=4.1 ~46, w=3.1 ~33. Count lines vs height (~0.16 in per line at 7.5).
  - Never let a line start with CJK punctuation (，。、；：）」). Avoid a single character left alone on the last line. Fix by rewording or explicit `\n`.
- Write in complete, plain sentences; no arrow-chain shorthand inside prose (arrows fine in diagrams/tables).

## Lab (SONiC fabric, docker-sonic-vs 202511)

- Run a script on a node:
  `ssh -o ConnectTimeout=8 mingheh@10.182.99.19 'cd /home/mingheh/sonic-fabric-lab && vm/vmctl ssh docker exec -i clab-fabric-<node> bash -s' < script.sh 2>&1 | grep -v -i "post-quantum\|vulnerable\|upgrade\|openssh.com"`
- Nodes: leaf1–leaf4, spine1–spine4 (docker-sonic-vs), host1–host8. Topology files: `/home/mingheh/sonic-fabric-lab/topology/fabric/` on the VM.
- Inside the container you are root: `config …`, `redis-cli`, `vtysh`, `swssloglevel` work; some `show` commands that call sudo may fail — fall back to redis-cli / the underlying script.
- Logs: `/var/log/syslog`, `/var/log/swss/swss.rec`, `/var/log/swss/sairedis.rec`. orchagent log level is NOTICE by default.
- **Read-only commands are allowed on any node.**
- **Write operations ONLY on the node(s) assigned to you in your task prompt.** Before a write, record the original state; after the case, restore it and verify the restore (e.g. BGP neighbors all Established again, config key back to original / deleted, port up). Never reboot or restart services unless your prompt explicitly allows it.
- Save raw captured outputs to `lab/NN-<case>.txt` so facts are traceable.

## Finish checklist

1. `node build-NN-*.js` succeeds; slide count in range.
2. Render via `render-lock.sh`, then view EVERY slide PNG with the Read tool. Fix overflow, overlap, clipped code, orphaned CJK punctuation, titles wrapping to 2 lines, single-char last lines, arrows not landing on targets. Re-render and re-check fixed slides.
3. Final report: file name, slide count, one-line list of slides, lab write operations performed and how each was restored (with verification), anything shown that was not verified.
