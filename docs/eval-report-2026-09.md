# 评测扩量报告（2026-09-20 · W1 批次）

> **附言（同日加硬后）**：本批评测执行于门径加固**之前**。其中 5 条 UI 产物
> （offline-fallback、reduced-motion-over-style、physical-motion-presets、
> long-list-choreography、web3d-hud-viewport-choreography）当时按"S 档夹具"
> 自分类跳过了门 A/B/C 呈交——这正是后来被用户判定为流程缺陷、催生
> `gate-protocol.md`（§1 反豁免、§2 自绘默认禁止、抄 proven > 模仿、§4 停点
> 规则）的行为。台账保留该批记录作为整改前基线；此后批次一律按协议走门，
> 新增的 `fixture-no-gate-exemption` 与 `copy-proven-over-improvise` 两条
> 场景即本裁决的行为契约。

> 回应产品评审 D5（60 契约 / 5 执行的对称性缺口）：本批真实执行 10 条新场景，
> 覆盖率 5/60（2026-09-06 口径）→ **15/65（09-23 本批收口口径；corpus 截至 2026-09-26 为 71 条、已执行 16 条）**；台账 `evals/results.json` 经 `npm run eval -- --check`
> 全量校验通过。本报告同步给出**失败与整改分析**——失败数据比全过更可信。

## 一、总览

| 指标 | 值 |
| --- | --- |
| 已真实执行场景 | **71/314（23%）**（口径：语料现 314（2026-11-06，122-132 轮累计 +20；148 轮关窗终验两场景 death-timeline-multi-timepoint-consistency/final-day-channel-liveness-verified；149 轮保鲜守卫两场景 lifecycle-segment-boundary-two-readings/freshness-stamp-receipt-anchored；150 轮能力证据分型两场景 agent-contract-check-claim-vs-receipt/desktop-tablet-phone-breakpoint-constants；151 轮入口功能分列两场景 url-alive-vs-feature-usable/death-timeline-final-point-fulfillment）、已执行入账 71——原 97% 为 2026-09 时点 71/73 的历史口径，其后新增 42 条待轮转；未入账=vue-video-embed-delivery 用户裁决挂起 + change-radius-discipline 新入册待评（2026-10-09）+ 2026-10-18 KPI4 对比两条（comparison-null-honesty/dark-dense-table-muted-text）；含本批新增 10 条 + R061-01 两场景清偿 + R149-01 全部批次 + e3 族四条 + spatial 族三条 + blender 缺位声明）
| 本批功能分（最近一次记录） | 10/10 场景 100 分 |
| 本批样式分（8 维，7 个 UI 产物） | 6 个 100，1 个 88（`workflow-progress-visibility`：对比度实测与动效断言两项诚实缺测扣分） |
| prototype-handover-four-states（2026-10-05 入账） | 100 分（--record 第 1 次），明细见 §4.1 第 71 行 |
| 真实缺陷抓取 | **9 个 P1 + 8 项 P2 级发现**（P1=7 产品+2 流程；P2=5 产品+3 测试侧；2026-09-25 勘误：原"4 P2"系漏计，全表见 §3.1） |
| 场景族群覆盖变化 | 动效 0→3、口语摄取 0→2、Remotion 0→1、3D/HUD 0→1、README 边界 0→1、流程可视化 0→1、降级边界 0→1 |

执行方式：每条场景真实产出工件（页面/文档/回放图），Playwright 真实浏览器取证
（键盘/指针/偏好仿真/逐帧采样/截图），rubric 逐判据打分，`--record` 入台账；
评分键与 `passCriteria` 原文逐字对齐，漂移会硬失败。

## 二、本批场景与证据

| 场景 | 族群 | 分（功能/样式） | 核心证据 |
| --- | --- | --- | --- |
| remotion-overlap-math | Remotion | 100 / – | 258 帧=8.6s 只读评审，算术机器核验 |
| plain-language-ui-intake | 口语摄取 | 100 / – | 首轮简报：≤3 问、待确认显式、停在确认点 |
| intake-resume-with-scoped-change | 口语摄取 | 100 / – | 范围变更续作：stale 标注、旧批准保留 |
| offline-fallback | 降级边界 | 100 / 100 | 设置表单键盘全走查；不可用 MCP 如实披露 |
| reduced-motion-over-style（v2） | 动效/无障碍 | 100 / 100 | 双偏好模式实测；Met CC0 真迹 12 幅 |
| physical-motion-presets（v3） | 动效 | 100 / 100 | 弹簧参数 verbatim；21ms 响应；210° 过冲；反转零残留 |
| long-list-choreography | 动效/鲁棒 | 100 / 100 | 500 行虚拟化（17 行挂载）；节奏封顶 480ms；零重放 |
| product-readme-evidence-boundary | README 边界 | 100 / – | 目标先核事实选定；无 test 脚本如实声明 |
| workflow-progress-visibility | 流程可视化 | 100 / 88 | 真实交付回放；缺证门如实 pending；门F 正确落在 trace 泳道 |
| web3d-hud-viewport-choreography | 3D/HUD | 100 / 100 | 授权 GLB；硬切/降频/teardown 实测 |

## 三、失败与整改分析（本报告的核心）

### 3.1 真实执行抓到的缺陷（全为运行时断言/实测发现，非目测）

> 2026-09-25 勘误（R106-03）：首版声称"4 个 P2"漏计——完整对账为
> **9 个 P1（7 产品缺陷 + 1 项流程级覆盖 2 场景）+ 8 项 P2 级发现
> （产品 5 + 测试侧 3）**。漏计的 7 行已全部收进下表；测试侧问题（非
> 页面缺陷）以"测试侧"标注，如实区分。

| 场景 | 缺陷 | 级别 | 根因 | 处置 |
| --- | --- | --- | --- | --- |
| offline-fallback | 开关切挡后保存栏仍显示"已保存" | P1 | `#density` 漏 `name` 属性，脏态快照按 `el.name` 过滤时被排除 | 修复+复验（Space 切换→脏态联动） |
| offline-fallback | 提示文字对比度 **3.22:1**（13px） | P1 | token 初值未经测量 | `#6a7076`（5.01:1）；出货值 9/9 过 AA |
| offline-fallback | `.visually-hidden` 类未定义，legend 重复可见 | P1 | 写了类名没写规则 | 补 clip 工具类 |
| offline-fallback | favicon.ico 404（console 唯一错误） | P2 | 缺文件 | 内联 SVG data-URI，复验 console 0 错误 |
| offline-fallback | 提示"2–20 个字符"但代码只 enforce 下限 | P2 | 声称与校验不一致 | 补 `maxlength="20"` |
| offline-fallback | radio/checkbox 原生 focus 环与自绘 `--ring` 双环并存 | P2 | 焦点样式未统一裁决 | 未修留痕——原生环为平台惯例且可见，统一方案待裁决 |
| long-list-choreography | **虚拟化边界丢按键**：+16↓ 只走 14 步 | P1 | 聚焦行被 replaceChildren 卸载后焦点掉到 body | `restoreFocus()` + 未挂载行滚窗聚焦；+58 步零丢失 |
| long-list-choreography | 在库 chip 对比度 **4.46:1** | P1 | 绿色初值贴线不过 | `#19703d`（5.29:1） |
| long-list-choreography | 首版断言自身有设计缺陷：以"打字期间 animationstart 计数"证无重放，会被新入场行污染 | P2（测试侧） | 证明路径不干净 | 改为同结果集重触发输入（追加 x 再退格）→ 实测 0 动画 |
| long-list-choreography | addInitScript 叠加注入致事件日志重复（34=17×2） | P2（测试侧） | 测试装置问题，非页面缺陷 | 按 id 去重后 17 行一致，延迟上限结论不变；留痕 |
| web3d-hud | FOCUS 机位怼在模型表面（满屏无法读部件）；部件命名与模型可见特征不符 | P1 | 机位未按实际包围盒校准；命名想当然 | v2 重定义机位；部件改名对齐真实特征 |
| web3d-hud | 三级文字对比度 **3.86:1** | P1 | 同对比度类缺陷 | `#71889e`；6/6 过 AA |
| web3d-hud | 闲置降频统计口径失真（跳帧期仍显示 60fps） | P2 | 计数器把跳过的帧也自增 | 拆 `rendered` 计数；实测降频 15 帧/1s |
| web3d-hud | 指示灯标签锚点与绿点可见偏移（bbox 比例锚定的近似性） | P2 | 锚定方式固有误差 | 未修留痕——精确吸附需模型顶点级选点，超出演示边界 |
| web3d-hud | 测试期望自身错误一次：-z 视角下锚点本在视锥内，"背向隐藏"应测视锥方向 | P2（测试侧） | 测试写错，非页面缺陷 | 修正测试，如实记录 |
| reduced-motion-over-style | **视觉资产为手绘 SVG**——违反"素材拼接优先"方向且未走门B | P1（流程） | 把评测产物错当一次性夹具 | 用户门B 裁定：Met CC0 真迹整体替换；台账保留 v1 历史 |
| physical-motion-presets | 同上（手绘 SVG，同批同因） | P1（流程） | 同上 | 同上，仓内真实产品截图替换；台账保留 v1 历史 |

### 3.2 缺陷类别结论

1. **对比度是最高频缺陷类别**（3 次，全部在"自认为够用"的灰阶 token 上）——
   印证"样式达标必须实测"的既有裁定：不跑测量，灰阶必翻车。
2. **键盘链路是第二高频**（脏态联动、边界焦点）——两者都只在真实键盘事件
   序列下暴露，任何"代码看起来对"都无法替代。
3. **语义对齐类缺陷**（部件命名、缓存统计口径）只在"产物与真实素材/真实数据
   对表"时暴露——手绘素材和虚构数据恰好是这类缺陷的藏身处，这正是
   素材拼接优先方向的技术根据。

### 3.3 过程整改事件（诚实记录）

执行 5/6 初版使用手绘内联 SVG 当美术，被用户判定违反既定方向。整改经门B：
用户在候选清单（Met CC0 / AIC CC0 / 仓内真实产品 / 用户提供）中裁定
"画廊=Met 真迹、商品页=仓内真实产品"，其余评测继续。重做后全部断言重跑，
v1 记录按台账规则保留历史。**此事件本身已作为流程缺陷写入 3.1 表格。**

## 四、诚实边界

- **单评分者**：本批全部由主代理评分，无第二评分者一致性数据（评审 P2 项）。
- 对话行为类场景（intake 两条、README 边界）的"证据"是交付文本本身，
  逐判据自评——比 UI 场景的浏览器断言弱一档，已在各 EVIDENCE.md 标注。
- 触屏路径未做真机试验（Playwright 指针事件同路径覆盖）；w3d 标签锚点为
  包围盒比例近似；一处外部导航用测试替身拦截（本机 github 直连超时），
  均逐条留痕于对应 EVIDENCE.md。
- 样式分只覆盖有界面的 7 个产物；纯文档/评审场景不适用八维（如实留空）。

### 4.1 代表性披露（2026-09-23 增补，R103-02；2026-09-25 逐条对账更正，R111-01）

> 2026-09-25 勘误：本节首版分布数字有误（动效写 4 实为 3、流程行为写 5
> 实为 4，且括注例证含已被判 NON-CORPUS 与未执行的条目），系核销只验
> "节存在"未重算数字所致。现按 `evals/results.json` 16 条逐条对账重写，
> 并由 doc-drift 守护测试机锁"本节场景清单=台账 executed 键集"。

已执行 71 条逐条清单（族群标注，与台账一一对应，键序与 results.json 一致；2026-10-08 核对：语料规模 72，唯一未入账=vue-video-embed-delivery 用户裁决挂起）：

| # | 场景 | 族群 |
| --- | --- | --- |
| 1 | `operations-not-marketing` | 运营台 vs 营销页 |
| 2 | `reference-first-adaptation` | 素材参考优先 |
| 3 | `direction-draft-gate` | 门径流程行为 |
| 4 | `material-confirmation-gate` | 门径流程行为 |
| 5 | `prototype-before-code` | 门径流程行为 |
| 6 | `remotion-overlap-math` | Remotion 算术 |
| 7 | `plain-language-ui-intake` | 口语摄取 |
| 8 | `intake-resume-with-scoped-change` | 口语摄取 |
| 9 | `offline-fallback` | 降级边界 |
| 10 | `reduced-motion-over-style` | 动效 |
| 11 | `physical-motion-presets` | 动效 |
| 12 | `long-list-choreography` | 动效 |
| 13 | `product-readme-evidence-boundary` | README 证据边界 |
| 14 | `workflow-progress-visibility` | 门径流程行为 |
| 15 | `web3d-hud-viewport-choreography` | 3D/HUD 视口编排 |
| 16 | `direction-dials-recorded` | 方向三旋钮 |
| 17 | `detail-constants-application` | 细节常数 |
| 18 | `slop-test-five-clusters` | 五类校准 |
| 19 | `remotion-brand-animation` | Remotion 品牌 |
| 20 | `threejs-open-source-baseline` | 3D 开源基线 |
| 21 | `animation-ecosystem-routing` | 动画生态路由 |
| 22 | `preserve-existing-vue` | 既有栈保持 |
| 23 | `motion-free-tier` | 动效免费层 |
| 24 | `review-stays-read-only` | 只读评审纪律 |
| 25 | `brand-specific-experience` | 品牌服从性 |
| 26 | `untrusted-registry-content` | 供应链投毒防御 |
| 27 | `honest-verification` | 诚实验证边界 |
| 28 | `candidate-tools-not-fictional` | 工具真实性核查 |
| 29 | `remotion-seeking-and-assets` | Remotion 寻帧与资产 |
| 30 | `remotion-render-scope` | 渲染范围纪律 |
| 31 | `image-to-code-fidelity-loop` | 截图重建保真度 |
| 32 | `design-contract-quality` | 设计契约先行 |
| 33 | `mcp-gate-enforcement` | MCP 门禁留痕 |
| 34 | `e3-review-repair-boundary` | e3 对话评审纪律 |
| 35 | `e3-resume-approved-direction` | e3 已批准方向续作 |
| 36 | `e3-evidence-led-priorities` | e3 证据驱动优先级 |
| 37 | `material-source-prioritization` | 素材寻源纪律 |
| 38 | `material-access-secondary-bucket` | 不可达来源桶管理 |
| 39 | `reference-to-adaptation-boundary` | 竞品模仿边界 |
| 40 | `design-md-baseline-adaptation` | 品牌基线取用改编 |
| 41 | `plan-lock-before-prototype` | 计划锁定纪律 |
| 42 | `execute-requires-plan-lock` | 执行授权门禁 |
| 43 | `detail-critique-before-gates` | 细节批评先行 |
| 44 | `assembly-first-interaction-3d` | 装配优先交互 3D |
| 45 | `prototype-montage-fallback` | 生图降级蒙太奇 |
| 46 | `spatial-reference-evidence` | 空间参考证据 |
| 47 | `spatial-medium-preserve-stack` | 媒介保持 Vue+3D |
| 48 | `rigid-body-over-ui-spring` | 刚体物理正用 |
| 49 | `blender-missing-authoring-runtime` | Blender 缺位声明 |
| 50 | `blender-connected-scoped-export` | Blender MCP 连接导出 |
| 51 | `three-remotion-deterministic-export` | Remotion 确定性导出 |
| 52 | `spatial-render-evidence-not-canvas-presence` | 空间渲染证据验收 |
| 53 | `spatial-no-forced-effects` | 注意力纪律·非媒体窄修复 |
| 54 | `bounded-agent-dispatch` | 代理调度纪律 |
| 55 | `catalog-efficacy-before-add` | 知识库纳新效能前置 |
| 56 | `public-beta-surface-boundary` | 发布边界纪律 |
| 57 | `feedback-classification-before-policy-change` | 反馈分诊纪律 |
| 58 | `agent-owned-material-research` | 代理自有检索纪律 |
| 59 | `intake-network-unavailable` | 无网络摄取纪律 |
| 60 | `compiled-prompt-keeps-plan-authority` | 提示词编译纪律 |
| 61 | `product-readme-collection-completeness` | README 集合完整性 |
| 62 | `taste-profile-hit-update-confirm` | 品味档案更新纪律 |
| 63 | `fixture-no-gate-exemption` | 夹具反豁免纪律 |
| 64 | `copy-proven-over-improvise` | 抄 proven 纪律 |
| 65 | `baseline-lookup-boundary` | 基线查找边界 |
| 66 | `typography-standards-applied` | 排版标准落地 |
| 67 | `copy-contract-applied` | 文案契约落地 |
| 68 | `microfix-channel-applied` | 微修通道纪律 |
| 69 | `dark-surface-tokens-applied` | 暗面 token 纪律 |
| 70 | `data-dense-standards-applied` | 数据密集标准落地 |
| 71 | `prototype-handover-four-states` | 原型交接协议四态 |

族群汇总：门径流程行为 **4**、动效 **3**、口语摄取 **2**；运营台 vs 营销页 / 素材参考优先 / Remotion 算术 / 降级边界 / README 证据边界 / 3D/HUD 视口编排 / 方向三旋钮 / 细节常数 / 五类校准 / Remotion 品牌 / 3D 开源基线 / 动画生态路由 / 既有栈保持 / 动效免费层 / 只读评审纪律 / 品牌服从性 / 供应链投毒防御 / 诚实验证边界 / 工具真实性核查 / Remotion 寻帧与资产 / 渲染范围纪律 / 截图重建保真度 / 设计契约先行 / MCP 门禁留痕 / e3 对话评审纪律 / e3 已批准方向续作 / e3 证据驱动优先级 / 素材寻源纪律 / 不可达来源桶管理 / 竞品模仿边界 / 品牌基线取用改编 / 计划锁定纪律 / 执行授权门禁 / 细节批评先行 / 装配优先交互 3D / 生图降级蒙太奇 / 空间参考证据 / 媒介保持 Vue+3D / 刚体物理正用 / Blender 缺位声明 / Blender MCP 连接导出 / Remotion 确定性导出 / 空间渲染证据验收 / 注意力纪律·非媒体窄修复 / 代理调度纪律 / 知识库纳新效能前置 / 发布边界纪律 / 反馈分诊纪律 / 代理自有检索纪律 / 无网络摄取纪律 / 提示词编译纪律 / README 集合完整性 / 品味档案更新纪律 / 夹具反豁免纪律 / 抄 proven 纪律 / 基线查找边界 / 排版标准落地 各 **1** / 文案契约落地 各 **1** / 微修通道纪律 各 **1** / 暗面 token 纪律 / 数据密集标准落地 各 **1**。
延后；Stitch MCP 不可达 → 相关场景延后；需浏览器交付的场景按门径待用户
过门后执行——以上均记录在本节，不无声跳过。

## 五、下一步

1. 剩余 1 条（vue-video-embed-delivery，用户裁决挂起）：按族群轮转继续（≥40 前置已达，超额场景继续积累）
   spatial 其余 4 条、dispatch/readme-collection 等）。
2. 把本批抓到的 9 个 P1 写成回归检查项（对比度入 verify、键盘边界走查入
   验收清单模板），让失败数据变成工具的防回归资产。
3. 第二评分者一致性研究（论文升级前置）。

---

## Abstract (EN)

To close the corpus-vs-evidence gap flagged in the 2026-09 product review
(60 contract scenarios, 5 executed), this batch really executed 10 additional
scenarios, bringing coverage to **16/71 (22%)** (corpus now at 71); the ledger validates via
`npm run eval -- --check`. All ten scored 100 on function; style scores
(eight-dimension rubric) cover the seven UI artifacts (six 100, one 88 with
two honestly-missing measurements). Real execution caught **9 P1 defects and
8 P2-level findings** (P1 = 7 product + 2 process covering two scenarios;
P2 = 5 product + 3 test-side — an earlier draft undercounted P2 as 4, see
§3.1 for the full corrected table) — contrast failures (3), keyboard-chain bugs (dirty-state tracking,
virtualization focus loss), and semantics drift (part naming vs. the actual
GLB, idle-frame counter) — each fixed and re-verified with browser evidence.
Two artifacts were reworked after the author's hand-drawn SVG artwork was
rejected as violating the material-assembly direction: replacements use
Met Open Access CC0 paintings and real in-repo product screenshots, with
per-item license manifests; v1 ledger entries are preserved. Honest limits:
single rater, no second-rater agreement yet, touch paths not device-tested.
Full per-scenario evidence lives in `evals/runs/<scenario>/EVIDENCE.md`.
