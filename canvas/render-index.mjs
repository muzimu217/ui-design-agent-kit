#!/usr/bin/env node
// render-index — build the canvas workbench entry page: one dark self-contained
// HTML linking the live gate canvas, the requirement chain page, and a summary
// of the artifact wall (canvas/artifacts.json). Offline contract identical to
// the other canvas renderers.
//
// Usage: node canvas/render-index.mjs [output.html]

import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// 产物墙时效戳（增量 148）：妙多定格营销教训——无日期的"已验证"观感本身就是失真。
// verifiedAt 只允许由对账回执背书（wall-reconcile 全过当日）；缺失时显式占位，
// 未实测不虚标也不静默（五级证据口径：未测不计入分母）。
// 能力行证据徽章（增量 150）：Orkas UIDesigner 式的"可见检查"是**自述**，
// kit 的回执是**可复核**——两者在墙面上必须分开列示，否则自家工作台会退化为
// 同款自述。判据=证据字段是否指向仓内可复核产物（路径/回执文件）或外部实拍目录。
export function evidenceBadge(evidence) {
  const text = String(evidence ?? "").trim();
  if (!text) {
    return `<span class="cap-badge cap-claim" aria-label="证据类型：未提供证据字段">未提供证据</span>`;
  }
  // 仓内可复核：仓内路径（./ 开头或含 / 且带扩展名/目录）
  const inRepo = /(?:^|\s)(?:\.?\.?\/)?[\w.][\w\-./]*\.(?:md|json|mjs|png|txt|html)/i.test(text)
    || /(?:^|\s)(?:docs|canvas|evals|scripts|output|tooling|\.agents)\//i.test(text);
  if (inRepo) {
    return `<span class="cap-badge cap-receipt" aria-label="证据类型：仓内可复核回执">回执型</span><span class="cap-evi-txt">${esc(text)}</span>`;
  }
  return `<span class="cap-badge cap-claim" aria-label="证据类型：自述或外部描述，不可第三方复核">声明型</span><span class="cap-evi-txt">${esc(text)}</span>`;
}

export function verificationRow(a) {
  if (a?.verifiedAt) {
    return `<div class="row"><span class="k">验证时效</span><span class="v"><span class="badge" aria-label="最近全量对账回执日期 ${esc(a.verifiedAt)}">${esc(a.verifiedAt)}</span> wall-reconcile 回执全过（output/wall-reconcile.json，可复现）；构建≠验证</span></div>`;
  }
  return `<div class="row"><span class="k">验证时效</span><span class="v">—（未标注验证日期：五级证据纪律，未实测不虚标、不静默缺失）</span></div>`;
}

// 入口存活 vs 功能可用分列（增量 151）：妙多终局教训——/export-files 截止日后
// 仍 302 登录页（入口存活），但数据已删（功能已死）。故两个问题必须分列断言，
// 严禁由"链接可达"推导"功能可用"（同 URL 语义可反转）。
export function entryFeatureRows(a, findings = []) {
  const get = (dim) => findings.find((f) => f.id === a?.id && f.dim === dim);
  const alive = get("entry-alive");
  const usable = get("feature-usable");
  const cell = (label, f, hint) => {
    if (!f) {
      return `<span class="cap-badge cap-claim" aria-label="${label}：未对账">未对账</span><span class="cap-evi-txt">${hint}</span>`;
    }
    const ok = f.status === "confirmed";
    return `<span class="cap-badge ${ok ? "cap-receipt" : "cap-claim"}" aria-label="${label}：${ok ? "已确认" : "待验证"}">${ok ? "✓ 已确认" : "? 待验证"}</span><span class="cap-evi-txt">${esc(String(f.detail ?? ""))}</span>`;
  };
  return `<div class="row"><span class="k">入口 / 功能</span><span class="v"><span class="ef-pair">
    <span class="ef-item">${cell("入口存活", alive, "入口可达≠功能可用")}</span>
    <span class="ef-item">${cell("功能可用", usable, "须回执确认零控制台错误")}</span>
  </span></span></div>`;
}

async function main() {
  const artifacts = JSON.parse(await readFile(path.join(ROOT, "canvas", "artifacts.json"), "utf8"));
  const state = JSON.parse(await readFile(path.join(ROOT, "canvas", "canvas-workbench.state.json"), "utf8"));

  // 墙条目缩略图（增量 60）：构建时 capture-thumbs 截图进 output/thumbs/，
  // 渲染时按存在性注入——缺图不破版式（墙回退为纯文字，非错误）。
  let thumbs = new Set();
  try {
    thumbs = new Set((await readdir(path.join(ROOT, "output", "thumbs"))).filter((f) => f.endsWith(".png")));
  } catch { /* 缩略目录不存在时不注入 */ }

  // 审计报告区（增量 62）：聚合器 output/audit-report.json 上界面——
  // "持久化要使用"：机验回执不只落盘，还要可见。缺文件不渲染区块（回退非错误）。
  let audit = null;
  try {
    audit = JSON.parse(await readFile(path.join(ROOT, "output", "audit-report.json"), "utf8"));
  } catch { /* 未生成时不渲染 */ }
  // 审计区按域过滤（增量 71）：findings 达 8 项后检索成本出现——域 tab 复用
  // stageFilter 模式；对抗行不带 data-domain 不入过滤范围。
  const auditDomains = [...new Set((audit?.findings ?? []).map((f) => f.domain))].sort();
  const auditFilterBar = auditDomains.length > 1
    ? `<div class="wall-filter" role="group" aria-label="审计发现按域过滤">
        <button type="button" class="wf-btn is-on" data-audit-mode="all" aria-pressed="true" aria-label="过滤审计域：全部" onclick="auditFilter('all')">全部</button>
        ${auditDomains.map((d) => `<button type="button" class="wf-btn" data-audit-mode="${esc(d)}" aria-pressed="false" aria-label="过滤审计域：${esc(d)}" onclick="auditFilter('${esc(d)}')">${esc(d)}</button>`).join("")}
        <span class="snote" id="audit-mode">全部</span>
      </div>
      <p class="snote" id="audit-empty" hidden>该域无发现（过滤结果为空）</p>`
    : "";
  const auditSection = audit
    ? `<h2 class="sec">审计报告（聚合机验 · <span class="badge" aria-label="聚合审计终态 ${esc(audit.run_status === "complete" ? "完整" : "未完整 + 确切原因已披露")}">${esc(audit.run_status)}</span> · ${audit.counts?.confirmed ?? 0}/${audit.counts?.total ?? 0} confirmed）</h2>
       <p class="cap-intro">聚合多项机验为一份机器可读发现报告（计数以 findings 行为准，output/audit-report.json）；终态只有 complete 与 incomplete+确切原因 两种——adopted 自 cloudflare/security-audit-skill（学循环 89）。复核命令 <code>npm run audit:report</code>。</p>
       ${auditFilterBar}
       <div class="audit-rows">${(audit.findings ?? []).map((f) => `<div class="audit-row" data-domain="${esc(f.domain ?? "")}"><span class="badge" aria-label="发现 ${esc(f.id)} 判定 ${f.status === "confirmed" ? "已确认" : "待验证"}">${f.status === "confirmed" ? "✓" : "?"} ${esc(f.status)}</span><span class="audit-id">${esc(f.id)}</span><span class="audit-ev" title="${esc(String(f.evidence))}">${esc(String(f.evidence)).slice(0, 200)}</span></div>`).join("")}</div>
       <p class="wall-legend">报告头：${esc(audit.head ?? "?")}${audit.workingTreeDirty ? " · 工作区有未提交改动（如实记录）" : " · 工作区干净"} · 生成于 ${esc(String(audit.generatedAt ?? "").slice(0, 19))}${audit.run_status === "incomplete" ? ` · 原因：${esc(audit.incomplete_reason ?? "")}` : ""}</p>`
    : "";

  // 对抗验证回执区（增量 69）：contrast/a11y 两台独立引擎仪器的回执上界面
  // ——审计区机验回执之后，对抗家族的证据也要可见。本地仪器（不入 CI 路线，
  // 3ced712 教训）：缺回执渲染"未运行"而非隐藏——未运行也是状态，藏起来
  // 才是假话。纯静态文本不加焦点元素，键盘可达回执数字保持稳定。
  const adversarialInstruments = [
    { id: "adversarial-contrast", npm: "adversarial:contrast" },
    { id: "adversarial-a11y", npm: "adversarial:a11y" },
  ];
  const adversarialRows = [];
  for (const inst of adversarialInstruments) {
    try {
      const r = JSON.parse(await readFile(path.join(ROOT, "output", `${inst.id}.json`), "utf8"));
      const detail = r.verdict ?? r.incomplete_reason ?? JSON.stringify(r.totals ?? {});
      const st = r.run_status === "complete" ? "complete ✓" : `? ${r.run_status ?? "unknown"}`;
      adversarialRows.push(`<div class="audit-row"><span class="badge" aria-label="对抗回执 ${esc(inst.id)} 终态 ${r.run_status === "complete" ? "完整" : "未完整+原因已披露"}">${esc(st)}</span><span class="audit-id">${esc(inst.id)}</span><span class="audit-ev" title="${esc(String(detail))}">${esc(String(detail)).slice(0, 200)}</span></div>`);
    } catch {
      adversarialRows.push(`<div class="audit-row"><span class="badge" aria-label="对抗回执 ${esc(inst.id)} 未运行">? 未运行</span><span class="audit-id">${esc(inst.id)}</span><span class="audit-ev">回执缺失——本地仪器未在本机执行（npm run ${esc(inst.npm)} 后重建画布）</span></div>`);
    }
  }
  const adversarialSection = `<h2 class="sec">对抗验证回执（独立引擎证伪 · <span class="badge" aria-label="对抗仪器两台，本地运行">axe-core ×2</span>）</h2>
     <p class="cap-intro">axe-core 独立引擎试图证伪自有断言（color-contrast 单规则 / WCAG A/AA 全规则，serious+critical 门）；负自测先于真实扫描（引擎静默即测试无效）。回执落 output/adversarial-*.json；本地仪器不入 CI 路线。</p>
     <div class="audit-rows">${adversarialRows.join("")}</div>`;

  // 断言对账回执区（增量 78）：wall-reconcile（增量 66）的 claims vs receipts
  // 对账结果上界面——66 轮曾宣称"接入 audit-report"但从未落地（105 轮 CI
  // 修正时如实更正），本轮补上真实的接线：读 output/wall-reconcile.json 渲染，
  // 缺回执渲染"未运行"而非隐藏。本地仪器不入 CI 路线，与对抗回执同款语义。
  let reconcile = null;
  try {
    reconcile = JSON.parse(await readFile(path.join(ROOT, "output", "wall-reconcile.json"), "utf8"));
  } catch { /* 未运行时不渲染明细 */ }
  const reconcileRows = reconcile
    ? (reconcile.findings ?? []).map((c) => `<div class="audit-row"><span class="badge" aria-label="对账 ${esc(c.id)}.${esc(c.dim ?? "")} 判定 ${c.status === "confirmed" ? "已确认" : "待验证"}">${c.status === "confirmed" ? "✓" : "?"} ${esc(c.status)}</span><span class="audit-id">${esc(c.id)}.${esc(c.dim ?? "")}</span><span class="audit-ev" title="${esc(String(c.detail ?? ""))}">${esc(String(c.detail ?? "")).slice(0, 200)}</span></div>`).join("")
    : `<div class="audit-row"><span class="badge" aria-label="断言对账未运行">? 未运行</span><span class="audit-id">wall-reconcile</span><span class="audit-ev">回执缺失——本地仪器未在本机执行（node scripts/wall-reconcile.mjs 后重建画布）</span></div>`;
  const reconcileSection = `<h2 class="sec">断言对账回执（claims vs receipts · <span class="badge" aria-label="对账终态 ${reconcile ? esc(reconcile.run_status === "complete" ? "完整" : "未完整") : "未运行"}">${reconcile ? esc(reconcile.run_status ?? "?") : "未运行"}${reconcile?.counts ? ` · ${reconcile.counts?.confirmed ?? 0}/${reconcile.counts?.total ?? 0} confirmed` : ""}</span>）</h2>
     <p class="cap-intro">产物墙六维散文断言逐条对账真实检查器回执（node scripts/wall-reconcile.mjs）：断言数字不在回执中→needs_validation+确切差异——修正=重测+如实枚举，不是改回执。回执落 output/wall-reconcile.json；本地仪器不入 CI 路线。</p>
     <div class="audit-rows">${reconcileRows}</div>`;

  // 能力接入登记表：外部生成能力按契约登记（谁产出/边界/验收/证据），
  // adopted 才可用于交付；空缺（evaluating）如实展示为"未接入"而非隐藏。
  let capabilities = { capabilities: [] };
  try {
    capabilities = JSON.parse(await readFile(path.join(ROOT, "canvas", "capabilities.json"), "utf8"));
  } catch { /* 缺文件时区块不渲染 */ }
  const capStatus = {
    adopted: { label: "已接入", color: "#34d399" },
    evaluating: { label: "待接入", color: "#fbbf24" },
    rejected: { label: "不接入", color: "#f87171" },
  };
  const capRows = (capabilities.capabilities ?? [])
    .map((c) => {
      const st = capStatus[c.status] ?? capStatus.evaluating;
      return `<div class="cap-row">
        <span class="cap-st" style="color:${st.color};border-color:${st.color}" aria-label="接入状态：${st.label}">${st.label}</span>
        <span class="cap-name">${esc(c.name)}<span class="cap-kind">${esc(c.kind ?? "")}</span></span>
        <span class="cap-prov">${esc(c.provider)}${c.pinned && c.pinned !== "—" ? ` · ${esc(c.pinned)}` : ""}</span>
        <span class="cap-acc">${esc(c.acceptance)}</span>
        <span class="cap-evi">${evidenceBadge(c.evidence)}</span>
      </div>`;
    })
    .join("\n");
  const capSection = capRows
    ? `<h2 class="sec">能力接入（工作流监管层 · ${(capabilities.capabilities ?? []).filter((c) => c.status === "adopted").length} 已接入 / ${(capabilities.capabilities ?? []).length} 登记）</h2>
       <p class="cap-intro">本仓不做生成引擎：外部能力按契约接入，工作流负责门径、验收与证据（<code>docs/capability-adapters.md</code>）。待接入项为空缺状态，不得用于交付。</p>
       <div class="cap-table">${capRows}</div>`
    : "";

  // 知识库区块：读 docs/knowledge-base/index.json（自学机制 L2/L3 的产物）。
  // 展示 schema 版本（兼容基线）、卡片数、域分布、最近学习与待转化项。
  let kb = { schemaVersion: 0, cards: [] };
  try {
    kb = JSON.parse(await readFile(path.join(ROOT, "docs", "knowledge-base", "index.json"), "utf8"));
  } catch { /* 缺文件时不渲染区块 */ }
  const kbCards = kb.cards ?? [];
  const kbDomains = [...new Set(kbCards.map((c) => c.domain))];
  const kbLayers = (kb.layers ?? {});
  const kbByLayer = Object.keys(kbLayers).map((k) => [k, kbCards.filter((c) => c.layer === k).length]).filter(([, n]) => n > 0);
  const kbRecent = [...kbCards].sort((a, b) => (a.learnedAt < b.learnedAt ? 1 : -1)).slice(0, 3);
  const kbRows = kbRecent
    .map(
      (c) => `<div class="kb-row">
        <span class="kb-dom">${esc(c.layer ?? c.domain)}</span>
        <span class="kb-title">${esc(c.title)}${c.alias ? `<span class="kb-alias" aria-label="场景化别名 ${esc(c.alias)}">${esc(c.alias)}</span>` : ""}${c.measurable ? '<span class="kb-m" aria-label="可被脚本启发式检测">可测</span>' : ""}${c.safetyNote ? '<span class="kb-risk" aria-label="含安全风险，仅研究">风险</span>' : ""}</span>
        <span class="kb-meta">${esc(c.source?.author ?? "")} · ${c.source?.heat ? `${(c.source.heat / 10000).toFixed(1)} 万播放` : ""} · 参数 ${esc(c.codableParams ?? 0)} 条</span>
      </div>`
    )
    .join("\n");

  // 自学执行记录（L1-L4）：learning-log.json 的当日/累计状态。
  let learningLog = { entries: [], dailyTotals: {} };
  try {
    learningLog = JSON.parse(await readFile(path.join(ROOT, "docs", "knowledge-base", "learning-log.json"), "utf8"));
  } catch { /* 缺文件时不显示学习状态 */ }
  const todayKey = new Date().toISOString().slice(0, 10);
  const today = learningLog.dailyTotals?.[todayKey];
  const est = today?.estimated ? "（部分 estimated）" : "";
  const learningStatus = today
    ? `<div class="kb-learn" aria-label="今日自学状态：视频 ${today.videos} 条、学习 ${today.minutes} 分钟、入库 ${today.cards} 卡、转化 ${today.conversions} 项">今日自学：视频 <b>${today.videos}</b> 条 · <b>${today.minutes}</b> 分钟 · 入库 <b>${today.cards}</b> 卡 · 转化 <b>${today.conversions}</b> 项${est} —— KPI ${today.kpiMet ? "✓ 达标" : "✗ 未达标"}</div>`
    : "";
  const kbSection = kbCards.length
    ? `<h2 class="sec">知识库（自学机制 · schema v${esc(kb.schemaVersion)}${kb.schemaMinor ? `.${esc(kb.schemaMinor)}` : ""} · ${kbCards.length} 卡 / ${kbDomains.length} 域 · ${kbByLayer.map(([k, n]) => `${esc(kbLayers[k])} ${n}`).join(" · ")}）</h2>
       <p class="cap-intro">每日视频学习 → 机制卡片（可编码参数+适用边界）→ 兼容性声明（extends/supersedes/conflicts）→ 转化。规范 <code>docs/self-learning-loop.md</code> · <code>docs/knowledge-base/schema.md</code>。</p>
       ${learningStatus}
       <div class="kb-table">${kbRows}</div>`
    : "";

  // 品味档案（用户级，与项目级知识库分离）：展示被采用/仅展示的特质及其信号来源。
  // 采用门槛由 canvas/derive-taste.mjs 计算，页面只读不改。
  let taste = { signals: [], traits: [], summary: null };
  try {
    taste = JSON.parse(await readFile(path.join(ROOT, "canvas", "taste-profile.json"), "utf8"));
  } catch { /* 缺文件时不渲染 */ }
  const tasteTraits = (taste.traits ?? []).filter((t) => t.status === "adopted" || t.status === "shown" || t.status === "contested");
  const tasteRows = tasteTraits
    .map((t) => {
      const badge = t.status === "adopted" ? { label: "已采用", color: "#34d399" } : t.status === "contested" ? { label: "有争议", color: "#f87171" } : { label: "仅展示", color: "#fbbf24" };
      return `<div class="taste-row">
        <span class="taste-st" style="color:${badge.color};border-color:${badge.color}" aria-label="品味特质状态：${badge.label}">${badge.label}</span>
        <span class="taste-label">${esc(t.label)}</span>
        <span class="taste-conf" aria-label="置信度 ${Math.round((t.confidence ?? 0) * 100)}%">${Math.round((t.confidence ?? 0) * 100)}%</span>
        <span class="taste-ev">${esc((t.evidence ?? []).join(" · "))}</span>
      </div>`;
    })
    .join("\n");
  const tasteSection = tasteTraits.length
    ? `<h2 class="sec">方向与品味（越用越懂你 · ${taste.summary?.adopted ?? 0} 已采用 / ${tasteTraits.length} 条特质 · ${taste.summary?.signals ?? 0} 条信号）</h2>
       <p class="cap-intro">特质只从可复核信号推导（你的原话、明确选择、被接受/被拒的方案），每条都能回溯到具体信号；置信度不足只展示不采用。规则见 <code>canvas/derive-taste.mjs</code>（证据上限钳制 + 采用需 ≥2 条独立信号）。</p>
       <div class="taste-table">${tasteRows}</div>`
    : "";

  // 反例卡：本仓产物的真实缺陷记录，只增不删（resolved 也保留）。
  let regressions = { regressions: [] };
  try {
    regressions = JSON.parse(await readFile(path.join(ROOT, "canvas", "regressions.json"), "utf8"));
  } catch { /* 缺文件时不渲染 */ }
  const regRows = (regressions.regressions ?? [])
    .map((r) => {
      const resolved = r.status === "resolved";
      const badge = resolved ? { label: "已修复", color: "#34d399" } : { label: "未修复", color: "#f87171" };
      return `<div class="reg-row">
        <span class="reg-st" style="color:${badge.color};border-color:${badge.color}" aria-label="反例状态：${badge.label}">${badge.label}</span>
        <span class="reg-body"><strong>${esc(r.title)}</strong><span class="reg-what">${esc(r.what)}</span><span class="reg-lesson">教训：${esc(r.lesson)}</span></span>
        <span class="reg-meta">${esc(r.date)} · ${esc(r.fixCommit ?? "")}</span>
      </div>`;
    })
    .join("\n");
  const regSection = regRows
    ? `<h2 class="sec">反例记录（只增不删 · ${(regressions.regressions ?? []).length} 条 · ${(regressions.regressions ?? []).filter((r) => r.status === "resolved").length} 已修复）</h2>
       <p class="cap-intro">本仓产物的真实缺陷与漏计：失败记录的传播力不低于成功案例（59 轮判读）。修复后标 resolved 并写明提交，<strong>绝不删除</strong>——反例是证据的一部分。</p>
       <div class="reg-table">${regRows}</div>`
    : "";
  // references 索引区（增量 79，学循环 107 claude-mem 立卡兑现·索引层）：
  // 61 个知识文件按技能分包的静态目录（零焦点件——检索靠页面内查找，详情
  // 走仓库）；JSON 层供脚本消费（output/references-index.json，构建期生成
  // 且自证计数无漏）。缺索引渲染"未生成"而非隐藏。
  let refIndex = null;
  try {
    refIndex = JSON.parse(await readFile(path.join(ROOT, "output", "references-index.json"), "utf8"));
  } catch { /* 未生成时不渲染明细 */ }
  let refSection = "";
  if (refIndex) {
    const bySkill = {};
    for (const e of refIndex.entries ?? []) {
      (bySkill[e.skill] = bySkill[e.skill] ?? []).push(e);
    }
    const skillLines = Object.entries(bySkill)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([skill, list]) => `<div class="ref-line"><span class="ref-skill">${esc(skill)}（${list.length}）</span><span class="ref-files">${list.map((e) => esc(e.file.replace(".agents/skills/", "").replace(/^[^/]+\/references\//, ""))).join(" · ")}</span></div>`)
      .join("");
    refSection = `<h2 class="sec">references 索引（知识检索第一层 · ${refIndex.count} 文件）</h2>
       <p class="cap-intro">先索引后详情（claude-mem 三层模式第一层，增量 79 立卡兑现）：全部技能 references 文件的构建期索引，页内查找（Ctrl/Cmd+F）定位、仓库打开详情；机读层 output/references-index.json 供脚本消费，构建期自证计数与枚举一致。</p>
       <div class="ref-list">${skillLines}</div>`;
  } else {
    refSection = `<h2 class="sec">references 索引（知识检索第一层）</h2>
       <p class="cap-intro">索引未生成——node scripts/gen-references-index.mjs 后重建画布（缺索引渲染提示而非隐藏）。</p>`;
  }

  const stageEntries = Object.entries(state.stages ?? {});
  const gates = state.gates ?? {};
  const gateColor = { passed: "#34d399", gated: "#f472b6", active: "#22d3ee", blocked: "#f87171", pending: "#9ca3af" };

  const gatePills = Object.entries(gates)
    .map(([id, st]) => `<span class="pill" style="border-color:${gateColor[st] ?? gateColor.pending}">${esc(id)} · ${esc(st)}</span>`)
    .join("");

  // 多链路注册表：扫 canvas/chain-*.json（除 schema 文档），每条链一行（标题/轮次/步数/确认态/页链接）。
  // 渲染页文件名约定 = <chain 文件名去掉 .json>.html。
  const chainFiles = (await readdir(path.join(ROOT, "canvas")))
    .filter((f) => /^chain-.+\.json$/.test(f))
    .sort((a, b) => (a < b ? 1 : -1));
  const chains = [];
  for (const f of chainFiles) {
    try {
      const c = JSON.parse(await readFile(path.join(ROOT, "canvas", f), "utf8"));
      const page = f.replace(/\.json$/, ".html");
      chains.push({
        title: c.title ?? c.chainId ?? f,
        round: c.round ?? "—",
        steps: Array.isArray(c.steps) ? c.steps.length : 0,
        confirmed: c.verifyUnderstanding?.confirmedBy === "user",
        page,
      });
    } catch {
      chains.push({ title: `${f}（解析失败）`, round: "—", steps: 0, confirmed: false, page: f.replace(/\.json$/, ".html") });
    }
  }
  const chainRows = chains
    .map(
      (c) => `<a class="chain-row" href="${esc(c.page)}">
        <span class="badge" aria-label="解析链路确认状态：${c.confirmed ? "用户已比对确认" : "待比对确认"}">${c.confirmed ? "✓ 已确认" : "… 待确认"}</span>
        <span class="t">${esc(c.title)}</span>
        <span class="round">${esc(c.round)} · ${c.steps} 步</span>
        <span class="open">打开 ↗</span>
      </a>`
    )
    .join("\n");
  const chainSection = chains.length
    ? `<h2 class="sec">解析链路（${chains.length} 条）</h2>${chainRows}`
    : "";

  // 多任务注册表：扫 canvas/*.state.json（每个任务一份状态），每任务一行两态摘要。
  // 与单任务 mission control 同构：执行态列（阶段进度/待裁决）与证据态列（完成阶段数）分离。
  const stateFiles = (await readdir(path.join(ROOT, "canvas"))).filter((f) => /\.state\.json$/.test(f));
  const tasks = [];
  for (const f of stateFiles) {
    try {
      const s = JSON.parse(await readFile(path.join(ROOT, "canvas", f), "utf8"));
      const stages = Object.entries(s.stages ?? {});
      const passed = stages.filter(([, v]) => v.status === "passed").length;
      const gated = stages.filter(([, v]) => v.status === "gated").map(([k]) => k);
      const active = stages.filter(([, v]) => v.status === "active").map(([k]) => k);
      tasks.push({
        task: s.task ?? f,
        revision: s.revision ?? "",
        total: stages.length,
        passed,
        gated,
        active,
        gatesGated: Object.entries(s.gates ?? {}).filter(([, v]) => v === "gated").map(([k]) => k),
        updatedOn: s.updatedOn ?? "",
      });
    } catch {
      tasks.push({ task: `${f}（解析失败）`, revision: "", total: 0, passed: 0, gated: [], active: [], gatesGated: [], updatedOn: "" });
    }
  }
  const taskRows = tasks
    .map(
      (t) => `<div class="task-row">
        <span class="t">${esc(t.task)}</span>
        <span class="round">${esc(t.revision)}${t.updatedOn ? ` · ${esc(t.updatedOn)}` : ""}</span>
        <span class="task-exec">执行：${t.active.length ? esc(t.active.join("/")) : "—"}${t.gated.length ? ` · 待裁决 ${esc(t.gated.join("/"))}` : ""}</span>
        <span class="task-ev">证据：${t.passed}/${t.total} 阶段通过${t.gatesGated.length ? ` · 门 ${esc(t.gatesGated.join("/"))} 待裁` : ""}</span>
      </div>`
    )
    .join("\n");
  const taskSection = tasks.length
    ? `<h2 class="sec">任务注册表（${tasks.length} 项 · 多任务 mission control）</h2>${taskRows}`
    : "";

  // 排序视图：round 降序（最新在前），并给每条算六维完成度徽章（已实测项数/6）。
  // 完成度判定按措辞（通过/实测/直拍/可达/全过）——六维条目是自然语言，无法硬编码枚举。
  const sixKeys = ["desktop", "mobile", "keyboard", "contrast", "reducedMotion", "console"];
  const measured = (a) => {
    const sd = a.sixDim ?? {};
    return sixKeys.filter((k) => /通过|实测|直拍|可达|全过/.test(String(sd[k] ?? ""))).length;
  };
  // KPI4 并排对比表：compare.score 结构化评分（us/them 六维，1=有实测或实看证据，0=实测缺失，
  // null=公开渠道不可观测不计分母），对标侧检视级别如实标注（unverified-partial 等），不虚记不可测维度。
  const sixLabels = { desktop: "桌面", mobile: "移动", keyboard: "键盘", contrast: "对比度", reducedMotion: "降动效", console: "控制台" };
  const mark = (v) => (v === 1 ? '<span class="mk mk-yes">✓</span>' : v === 0 ? '<span class="mk mk-no">✗</span>' : '<span class="mk mk-na">—</span>');
  const scoreSum = (m) => sixKeys.reduce((n, k) => n + (m?.[k] === 1 ? 1 : 0), 0);
  const scoreObs = (m) => sixKeys.filter((k) => m?.[k] === 0 || m?.[k] === 1).length;
  const compareBlock = (a) => {
    const c = a.compare;
    if (!c?.score?.us) return `<div class="row"><span class="k">对比</span><span class="v">${esc(c?.target ?? "—")} — ${esc(c?.verdict ?? "")}</span></div>`;
    const s = c.score;
    const body = sixKeys
      .map((k) => `<tr><td>${esc(sixLabels[k])}</td><td>${mark(s.us[k])}</td><td>${mark(s.them[k])}</td></tr>`)
      .join("");
    return `<div class="row"><span class="k">对比</span><span class="v">
      <div class="cmp">
        <div class="cmp-head"><span class="cmp-vs">vs ${esc(c.target ?? "—")}</span><span class="cmp-sum">本产物 ${scoreSum(s.us)}/6 · 对标 ${scoreSum(s.them)}/${scoreObs(s.them)} 可观测</span><span class="cmp-level" aria-label="检视级别 ${esc(s.level ?? "unverified-partial")}：仅公开页面检视，未实测维度记 null">检视级别 ${esc(s.level ?? "unverified-partial")}</span></div>
        <table class="cmp-table"><caption class="cmp-caption">六维并排评分：✓=有实测/实看证据，✗=实测缺失，—=不可观测不计分母</caption><thead><tr><th scope="col">维度</th><th scope="col">本产物</th><th scope="col">对标</th></tr></thead><tbody>${body}</tbody></table>
        ${s.themNote ? `<div class="cmp-note">${esc(s.themNote)}</div>` : ""}
        <div class="cmp-note">${esc(c.verdict ?? "")}</div>
        ${c.evidence ? `<div class="cmp-note">证据（仓内路径）：${esc(c.evidence)}</div>` : ""}
      </div>
    </span></div>`;
  };
  const sorted = [...artifacts.artifacts].sort((a, b) => (a.round < b.round ? 1 : a.round > b.round ? -1 : 0));
  const rows = sorted
    .map(
      (a) => `<details class="art"><summary><span class="badge" aria-label="六维完成度 ${measured(a)}/6（桌面/移动/键盘/对比度/降动效/控制台各 1 分）">${measured(a)}/6</span><span class="t">${esc(a.title)}</span><span class="src ${a.origin === "ai-only" ? "src-ai" : "src-mixed"}" aria-label="来源：${a.origin === "ai-only" ? "AI 直出，未经人工修订" : "AI 起草加人工修订"}">${a.origin === "ai-only" ? "AI 直出" : "AI+人工"}</span><span class="ver" aria-label="版本 v${esc(a.version ?? "?")}">v${esc(a.version ?? "?")}</span><span class="round">${esc(a.round)}</span>${thumbs.has(`${a.id}.png`) ? `<img class="art-thumb" src="thumbs/${esc(a.id)}.png" alt="产物缩略图：${esc(a.title)}（构建时快照，非验收依据）" loading="lazy" width="84" height="53">` : ""}</summary>
      <div class="body">
        <div class="row"><span class="k">产物</span><span class="v"><code>${esc(a.path)}</code>${a.viewUrl ? ` <a class="art-open" href="${esc(a.viewUrl)}">打开产物 ↗</a>` : ` <span class="art-self">— 本页自指，不设自链</span>`}</span></div>
        <div class="row"><span class="k">六维</span><span class="v">${esc(Object.entries(a.sixDim ?? {}).map(([k, v]) => `${k}: ${v}`).join("；")).slice(0, 500)}</span></div>
        ${verificationRow(a)}
        ${entryFeatureRows(a, reconcile?.findings ?? [])}
        ${compareBlock(a)}
        <div class="row"><span class="k">状态</span><span class="v">${esc(a.status ?? "")}</span></div><div class="row"><span class="k">来源</span><span class="v">${a.origin === "ai-only" ? "AI 直出（未经人工修订）" : "AI 起草 + 人工修订"}${a.originNote ? ` — ${esc(a.originNote)}` : ""}</span></div>${a.changeSummary ? `<div class="row"><span class="k">变更</span><span class="v">${esc(a.changeSummary)}</span></div>` : ""}
      </div>
    </details>`
    )
    .join("\n");

  // mission control 两态分离：执行态（阶段进度）与证据态（可复核产物）分列，禁止把执行状态当验收声明。
  const currentStageId = stageEntries.find(([, s]) => s.status === "active")?.[0] ?? stageEntries[0]?.[0] ?? "—";
  const currentStageStatus = stageEntries.find(([, s]) => s.status === "active")?.[1]?.status ?? "pending";
  const activeStages = stageEntries.filter(([, s]) => s.status === "active").map(([id]) => id);
  const gatedStages = stageEntries.filter(([, s]) => s.status === "gated").map(([id]) => id);
  const fullyVerified = artifacts.artifacts.filter((a) => sixKeys.filter((k) => /通过|实测|直拍|可达|全过/.test(String((a.sixDim ?? {})[k] ?? ""))).length === 6).length;
  // 证据路径链接化（增量 74）："证据面板"最后一米——.sev 里的仓库相对路径
  // 转可点链接（新窗口打开，不劫持工作台）。仅识别白名单前缀，其余文字保持
  // 原文；链接色 #8ab4ff 对面板 #141420 实测 8.7:1（68 轮 UA 默认蓝教训：
  // 未设色链接用 #0000EE 会真违例）。
  function linkifyEvidence(text) {
    const parts = String(text).split(/(docs\/[\w\-./]+|canvas\/[\w\-./]+|evals\/[\w\-./]+|scripts\/[\w\-./]+|output\/[\w\-./]+)/g);
    return parts.map((part) =>
      /^(docs|canvas|evals|scripts|output)\//.test(part)
        ? `<a href="/${esc(part)}" target="_blank" rel="noopener">${esc(part)}</a>`
        : esc(part)
    ).join("");
  }
  // 门径 tab 化（增量 70，阶段 4 首候选）：阶段卡带 data-stage 供过滤；
  // evidence 字段此前从未渲染（增量 52 死数据缺陷类）——本轮随 tab 化一并
  // 浮出：阶段卡补证据行，"该阶段的依据是什么"点开可见。
  const stageCards = stageEntries
    .map(([id, s]) => {
      const color = gateColor[s.status] ?? gateColor.pending;
      return `<details class="stage" style="--c:${color}" data-stage="${esc(id)}"${s.status === "active" ? " open" : ""}>
        <summary><span class="sid">${esc(id)}</span><span class="sst" style="color:${color}">${esc(s.status)}</span></summary>
        <div class="snote">${esc(s.note ?? "")}</div>
        ${(s.evidence ?? "").trim() ? `<div class="sev">${linkifyEvidence(s.evidence)}</div>` : ""}
      </details>`;
    })
    .join("\n");
  const stageTabs = ["all", ...stageEntries.map(([id]) => id)];
  const stageTabBar = `<div class="wall-filter" role="group" aria-label="阶段过滤">
    ${stageTabs.map((id) => `<button type="button" class="wf-btn${id === "all" ? " is-on" : ""}" data-stage-mode="${id}" aria-pressed="${id === "all" ? "true" : "false"}" aria-label="过滤阶段：${id === "all" ? "全部" : esc(id)}" onclick="stageFilter('${id}')">${id === "all" ? "全部" : esc(id)}</button>`).join("")}
    <span class="snote" id="stage-mode">全部</span>
  </div>
  <p class="snote" id="stage-empty" hidden>该阶段无卡片（过滤结果为空）</p>`;

  const html = `<!doctype html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>画布工作台 · 入口</title>
<style>
  :root { color-scheme: dark; --bg:#0a0a0f; --panel:#141420; --line:#26263a; --text:#e6e6f0; --dim:#9a9ab0; --accent:#7c3aed; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.65 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif; padding:32px 20px 64px; overflow-x:hidden; overflow-wrap:anywhere; }
  main { max-width:920px; margin:0 auto; }
  h1 { font-size:22px; margin:0 0 4px; }
  .meta { color:var(--dim); font-size:13px; margin-bottom:20px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:14px; margin-bottom:22px; }
  a.card { display:block; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:18px; text-decoration:none; color:var(--text); }
  a.card:hover { border-color:var(--accent); }
  a.card h2 { margin:0 0 6px; font-size:16px; color:#c4b5fd; }
  a.card p { margin:0; color:var(--dim); font-size:13px; }
  .pill { display:inline-block; border:1px solid var(--line); border-radius:99px; padding:2px 10px; font-size:12px; margin:2px 4px 2px 0; }
  .stages { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-bottom:22px; }
  .stage { background:var(--panel); border:1px solid var(--line); border-top:3px solid var(--c); border-radius:10px; padding:12px; }
  .stage summary { cursor:pointer; display:flex; justify-content:space-between; align-items:baseline; gap:8px; list-style:none; }
  .stage summary::-webkit-details-marker { display:none; }
  .stage summary::after { content:"▸"; color:var(--dim); font-size:11px; transition:transform .15s ease; }
  .stage[open] summary::after { transform:rotate(90deg); }
  .sid { font-weight:600; }
  .sst { font-size:12px; }
  .snote { color:var(--dim); font-size:12px; }
  .sev { color:var(--dim); font-size:11.5px; margin-top:6px; padding-top:6px; border-top:1px dashed var(--line); overflow-wrap:anywhere; }
  .sev a { color:#8ab4ff; text-decoration:none; } /* 对面板 8.7:1；UA 默认蓝在深底真违例（68 轮教训） */
  h2.sec { font-size:13px; text-transform:uppercase; letter-spacing:.08em; color:var(--dim); margin:22px 0 10px; }
  details.art { background:var(--panel); border:1px solid var(--line); border-radius:10px; margin-bottom:10px; }
  // 图标/条目微动效 0.5s 三段式（知识卡 icon-motion-500ms）：badge hover 时 0.5s 内完成抬起-高亮-回稳，降动效直接高亮无位移。
  details.art summary .badge { transition:transform .2s cubic-bezier(.2,0,0,1), box-shadow .2s cubic-bezier(.2,0,0,1), border-color .1s ease; }
  details.art:hover summary .badge, details.art[open] summary .badge { transform:translateY(-1px); box-shadow:0 1px 4px rgba(167,139,250,.35); border-color:var(--accent); }
  details.art summary { cursor:pointer; display:flex; gap:10px; align-items:baseline; padding:12px 16px; list-style:none; }
  /* 墙条目缩略图（增量 60）：构建时真实快照，圆角描边随主题；窄屏让位给文字。 */
  details.art summary .art-thumb { margin-left:auto; flex:none; width:84px; height:53px; object-fit:cover; object-position:top left; border:1px solid var(--line); border-radius:6px; opacity:.92; }
  @media (max-width:640px) { details.art summary .art-thumb { display:none; } }
  @media (prefers-reduced-motion: reduce) { details.art summary .badge { transform:none !important; box-shadow:none !important; transition:none !important; } }
  details.art summary::-webkit-details-marker { display:none; }
  .t { font-weight:600; flex:1; }
  .round { color:var(--dim); font-size:12px; }
  .chain-row { display:flex; align-items:baseline; gap:10px; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:12px 16px; margin-bottom:8px; text-decoration:none; color:var(--text); min-width:0; }
  .chain-row:hover { border-color:var(--accent); }
  .chain-row .t { font-weight:600; flex:1; min-width:0; overflow-wrap:anywhere; }
  .chain-row .round, .chain-row .open { color:var(--dim); font-size:12px; flex:none; }
  .wall-filter { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px; } /* wrap 为类级修复：此前靠 shrink 硬压按钮，320px 曾溢出 4px（增量 70） */
  .wf-sep { color:var(--dim); font-size:12px; margin:0 4px; }
  .wf-btn { background:#0d0d15; border:1px solid var(--line); border-radius:99px; padding:3px 12px; font:inherit; font-size:12px; color:var(--dim); cursor:pointer; }
  #stage-mode { flex-basis:100%; } /* 状态徽标独占一行：末行挤压曾在 320px 溢出 4px（增量 70 实测） */
  .sec-toc { position:sticky; top:0; z-index:6; display:flex; flex-wrap:wrap; gap:2px 12px; padding:8px 14px; margin:14px -14px 4px; background:rgba(10,10,15,.92); backdrop-filter:blur(8px); border-bottom:1px solid var(--line); }
  .sec-toc a { color:var(--dim); text-decoration:none; font-size:12px; white-space:nowrap; }
  .sec-toc a:hover { color:var(--text); }
  html { scroll-behavior:smooth; }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior:auto; } } /* 平滑滚动随系统降级 */
  .wf-btn.is-on { border-color:var(--accent); color:#c4b5fd; }
  .mc { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px; }
  .mc-col { background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:14px 16px; }
  .mc-col h3 { font-size:12px; text-transform:uppercase; letter-spacing:.06em; color:var(--dim); margin:0 0 10px; }
  .mc-row { display:flex; gap:10px; margin:6px 0; min-width:0; }
  /* 审计报告区（增量 62）：每行=判定徽章+发现 id+证据摘要；徽章沿用 .badge 以共享 aria 守卫。 */
  .audit-rows { display:grid; gap:6px; margin-bottom:10px; }
  .audit-row { display:flex; gap:10px; align-items:baseline; background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:8px 12px; min-width:0; }
  .ref-line { display:flex; gap:10px; align-items:baseline; background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:8px 12px; margin-bottom:6px; min-width:0; }
  .ref-skill { color:#a78bfa; font-size:12px; font-family:ui-monospace,monospace; flex:none; }
  .ref-files { color:var(--dim); font-size:11.5px; overflow-wrap:anywhere; min-width:0; }
  .audit-row .badge { flex:none; }
  .audit-id { font-family:ui-monospace,monospace; font-size:12px; color:#a78bfa; min-width:0; overflow-wrap:anywhere; } /* 增量 78 类修复：对账行 id 含"产物.维度"长串，flex:none 曾在 320px 溢出 28px */
  .audit-ev { color:var(--dim); font-size:12px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
  @media (max-width:640px) { .audit-ev { white-space:normal; } }
  .mc-k { color:var(--dim); min-width:76px; flex:none; font-size:12px; }
  .mc-v { flex:1; min-width:0; overflow-wrap:anywhere; font-size:13px; }
  @media (max-width: 640px) { .mc { grid-template-columns:1fr; } }
  .task-row { display:flex; flex-wrap:wrap; align-items:baseline; gap:10px; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:12px 16px; margin-bottom:8px; min-width:0; }
  .task-row .t { font-weight:600; flex:1 1 220px; min-width:0; overflow-wrap:anywhere; }
  .task-row .round { color:var(--dim); font-size:12px; flex:none; }
  .task-exec { color:#22d3ee; font-size:12px; flex:1 1 200px; min-width:0; }
  .task-ev { color:#34d399; font-size:12px; flex:1 1 200px; min-width:0; }
  .src { flex:none; border-radius:99px; padding:1px 8px; font-size:11px; border:1px solid var(--line); }
  .src-ai { color:#fbbf24; border-color:#4a3b12; }
  .src-mixed { color:#a7f3d0; border-color:#1f4d3a; }
  .ver { flex:none; color:#c4b5fd; font-size:11px; font-weight:600; }
  .badge { flex:none; background:#0d0d15; border:1px solid var(--line); border-radius:99px; padding:1px 8px; font-size:11px; color:#a7f3d0; }
  /* 产物墙时效戳（增量 148）：墙级"构建≠验证"声明与逐件验证时效行。 */
  .wall-stamp { color:#8b90a3; font-size:12px; margin:2px 0 10px; }
  .body { padding:0 16px 14px; font-size:13px; }
  .row { display:flex; gap:10px; margin:6px 0; min-width:0; }
  .k { color:var(--dim); min-width:48px; flex:none; }
  .v { flex:1; min-width:0; overflow-wrap:anywhere; }
  code { background:#0d0d15; border:1px solid var(--line); border-radius:6px; padding:1px 6px; font-size:12px; color:#8ab4ff; word-break:break-all; }
  .art-open { color:#c4b5fd; text-decoration:underline dotted; text-underline-offset:3px; white-space:nowrap; }
  .art-open:hover { color:#a78bfa; }
  .art-self { color:var(--dim); font-size:12px; white-space:nowrap; }
  .cmp { border:1px solid var(--line); border-radius:6px; padding:10px 12px; margin:4px 0; background:#0d0d15; }
  .cmp-head { display:flex; flex-wrap:wrap; gap:8px; align-items:baseline; margin-bottom:8px; }
  .cmp-vs { font-weight:600; color:#c4b5fd; }
  .cmp-sum { color:var(--dim); font-size:12px; }
  .cmp-level { margin-left:auto; border:1px solid #4a3b12; color:#fbbf24; border-radius:99px; padding:1px 8px; font-size:11px; }
  .cmp-table { width:100%; border-collapse:collapse; font-size:12px; }
  .cmp-table th { color:var(--dim); font-weight:500; text-align:left; padding:3px 8px; border-bottom:1px solid var(--line); }
  .cmp-table td { padding:3px 8px; border-bottom:1px solid var(--line); overflow-wrap:anywhere; }
  .cmp-table tr:last-child td { border-bottom:none; }
  .mk { font-weight:600; }
  .mk-yes { color:#34d399; }
  .mk-no { color:#f87171; }
  .mk-na { color:var(--dim); }
  .cmp-note { color:var(--dim); font-size:12px; margin-top:8px; }
  .wall-legend { color:var(--dim); font-size:12px; margin:0 0 10px; }
  .cap-intro { color:var(--dim); font-size:12px; margin:0 0 10px; }
  .cap-table { display:grid; gap:8px; }
  .cap-row { display:grid; grid-template-columns:64px minmax(140px,1.1fr) minmax(120px,1fr) minmax(180px,1.6fr) minmax(150px,1.1fr); gap:10px; align-items:baseline; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:10px 14px; font-size:12px; }
  .cap-st { border:1px solid; border-radius:99px; padding:1px 8px; font-size:11px; text-align:center; white-space:nowrap; }
  .cap-name { font-weight:600; }
  .cap-kind { color:var(--dim); font-weight:400; margin-left:6px; font-size:11px; }
  .cap-prov { color:var(--dim); overflow-wrap:anywhere; }
  .cap-acc { color:#a7f3d0; overflow-wrap:anywhere; }
  /* 能力行证据徽章（增量 150）：回执型=仓内可复核；声明型=自述/外部描述。 */
  .cap-evi { display:flex; flex-wrap:wrap; gap:6px; align-items:baseline; }
  .cap-evi-txt { color:var(--dim); overflow-wrap:anywhere; font-size:11px; }
  .cap-badge { flex:none; border:1px solid var(--line); border-radius:99px; padding:0 7px; font-size:11px; }
  .cap-badge.cap-receipt { color:#a7f3d0; border-color:#34d399; }
  .cap-badge.cap-claim { color:#fbbf24; border-color:#fbbf24; }
  /* 入口/功能分列（增量 151）：两个问题并排，禁止由入口可达推导功能可用。 */
  .ef-pair { display:inline-flex; flex-wrap:wrap; gap:12px; align-items:baseline; }
  .ef-item { display:inline-flex; flex-wrap:wrap; gap:6px; align-items:baseline; }
  @media (max-width: 640px) { .cap-row { grid-template-columns:64px 1fr; } .cap-prov, .cap-acc, .cap-evi { grid-column:2; } }
  .kb-table { display:grid; gap:8px; }
  .kb-row { display:grid; grid-template-columns:56px 1fr minmax(160px,auto); gap:10px; align-items:baseline; background:var(--panel); border:1px solid var(--line); border-left:3px solid #22d3ee; border-radius:10px; padding:10px 14px; font-size:12px; }
  .kb-dom { color:#22d3ee; font-size:11px; text-transform:uppercase; letter-spacing:.04em; }
  .kb-title { font-weight:600; overflow-wrap:anywhere; }
  .kb-alias { display:inline-block; margin-left:6px; font-size:10px; color:#c4b5fd; border:1px solid #3f3a5e; border-radius:99px; padding:0 6px; vertical-align:middle; font-weight:400; }
  .kb-m { display:inline-block; margin-left:6px; font-size:10px; border:1px solid #1f4d3a; color:#a7f3d0; border-radius:99px; padding:0 6px; vertical-align:middle; }
  .kb-risk { display:inline-block; margin-left:6px; font-size:10px; border:1px solid #4a1d1d; color:#fca5a5; border-radius:99px; padding:0 6px; vertical-align:middle; }
  .kb-learn { color:var(--dim); font-size:12px; margin:0 0 10px; }
  .kb-learn b { color:var(--accent2); font-variant-numeric:tabular-nums; }
  .kb-meta { color:var(--dim); text-align:right; }
  @media (max-width: 640px) { .kb-row { grid-template-columns:56px 1fr; } .kb-meta { grid-column:2; text-align:left; } }
  .taste-table { display:grid; gap:8px; }
  .taste-row { display:grid; grid-template-columns:64px 1fr 52px minmax(90px,auto); gap:10px; align-items:baseline; background:var(--panel); border:1px solid var(--line); border-left:3px solid #7c3aed; border-radius:10px; padding:10px 14px; font-size:12px; }
  .taste-st { border:1px solid; border-radius:99px; padding:1px 8px; font-size:11px; text-align:center; white-space:nowrap; }
  .taste-label { font-weight:600; overflow-wrap:anywhere; }
  .taste-conf { color:#c4b5fd; font-variant-numeric:tabular-nums; text-align:right; }
  .taste-ev { color:var(--dim); font-size:11px; }
  @media (max-width: 640px) { .taste-row { grid-template-columns:64px 1fr 52px; } .taste-ev { grid-column:2 / -1; } }
  .reg-table { display:grid; gap:8px; }
  .reg-row { display:grid; grid-template-columns:64px 1fr minmax(90px,auto); gap:12px; background:var(--panel); border:1px solid var(--line); border-left:3px solid #f87171; border-radius:10px; padding:10px 14px; font-size:12px; }
  .reg-st { border:1px solid; border-radius:99px; padding:1px 8px; font-size:11px; text-align:center; white-space:nowrap; }
  .reg-body { display:grid; gap:4px; min-width:0; }
  .reg-body strong { font-size:12.5px; }
  .reg-what { color:var(--dim); overflow-wrap:anywhere; }
  .reg-lesson { color:#a7f3d0; overflow-wrap:anywhere; }
  .reg-meta { color:var(--dim); font-size:11px; text-align:right; }
  @media (max-width: 640px) { .reg-row { grid-template-columns:64px 1fr; } .reg-meta { grid-column:2; text-align:left; } }
  .cmp-caption { caption-side:bottom; color:var(--dim); font-size:11px; text-align:left; padding-top:6px; }
  /* 生成式微艺术背景：装饰层（aria-hidden），降动效下完全静止且构图不变 */
  .ambient { position:fixed; inset:0; z-index:0; pointer-events:none; opacity:.55; }
  .ambient canvas { width:100%; height:100%; display:block; }
  main { position:relative; z-index:1; }
  .wall-empty { background:var(--panel); border:1px dashed var(--line); border-radius:10px; padding:22px 20px; margin:6px 0 10px; display:flex; gap:16px; align-items:center; }
  .wall-empty[hidden] { display:none; }
  .wall-empty-art { width:120px; height:80px; flex:none; }
  .wall-empty-copy { margin:0; color:var(--dim); font-size:13px; }
  .wall-empty-copy strong { color:var(--text); display:block; margin-bottom:2px; }
  footer { margin-top:24px; color:var(--dim); font-size:12px; text-align:center; }
</style>
</head>
<body>
<div class="ambient" aria-hidden="true"><canvas id="ambient-canvas" width="1600" height="1000"></canvas></div>
<main>
  <h1>画布工作台 · 入口</h1>
  <div class="meta">${esc(state.task)} · ${esc(state.revision ?? "")} · 更新 ${esc(state.updatedOn ?? "")} · 离线自包含</div>
  <nav id="sec-toc" class="sec-toc" aria-label="区块目录"></nav>
  <div class="grid">
    <a class="card" href="canvas-workbench.html"><h2>门径画布（实时门径）</h2><p>六阶段四泳道流水线：门状态/证据嵌入/搜索/缩放/回放——由 workflow-diagram 壳渲染</p></a>
    <a class="card" href="chain-canvas-workbench.html"><h2>需求解析链路</h2><p>原始口语 → 解析摘要 → 理解验证 → 六步决策抽屉——黑盒步骤自动标黄</p></a>
    <a class="card" href="https://github.com/muzimu217/ui-design-agent-kit/blob/dev/auto/docs/canvas-workbench-plan.md"><h2>规划（门 A 方向稿）</h2><p>三阶段路线+现状对账+扩量计划——docs/canvas-workbench-plan.md</p></a>
  </div>
  <h2 class="sec">任务管控（mission control · 执行态与证据态分离）</h2>
  <div class="mc">
    <div class="mc-col">
      <h3>执行态（工作在哪）</h3>
      <div class="mc-row"><span class="mc-k">当前阶段</span><span class="mc-v">${esc(currentStageId)} · ${esc(currentStageStatus)}</span></div>
      <div class="mc-row"><span class="mc-k">进行中</span><span class="mc-v">${esc(activeStages.join("、") || "—")}</span></div>
      <div class="mc-row"><span class="mc-k">待裁决</span><span class="mc-v">${esc(gatedStages.join("、") || "—")}</span></div>
    </div>
    <div class="mc-col">
      <h3>证据态（可复核什么）</h3>
      <div class="mc-row"><span class="mc-k">全实测产物</span><span class="mc-v">${fullyVerified}/${artifacts.artifacts.length}（6/6 六维）</span></div>
      <div class="mc-row"><span class="mc-k">解析链路</span><span class="mc-v">${chains.length} 条 · 已确认 ${chains.filter((c) => c.confirmed).length}</span></div>
      <div class="mc-row"><span class="mc-k">验收命令</span><span class="mc-v"><code>npm run canvas:check</code></span></div>
    </div>
  </div>
  ${taskSection}
  <h2 class="sec">门径状态（阶段→证据面板 · tab 过滤）</h2>
  <div>${gatePills}</div>
  ${stageTabBar}
  <div class="stages">${stageCards}</div>
  ${chainSection}
  ${tasteSection}
  ${capSection}
  ${kbSection}
  ${refSection}
  ${regSection}
  ${auditSection}
  ${adversarialSection}
  ${reconcileSection}
  <h2 class="sec">产物墙（KPI4 · ${artifacts.artifacts.length} 件 · <span id="wall-mode">全部</span>）</h2>
  <p class="wall-stamp" aria-label="本墙构建时间，构建不等于验证：构建成功不等于产物视觉验收">本墙构建于 ${new Date().toISOString().slice(0, 10)} · 构建≠验证（构建成功不等于产物视觉验收，五级证据口径不变；逐件验证时效见各条"验证时效"行）</p>
  <div class="wall-filter" role="group" aria-label="产物墙过滤与排序">
    <button type="button" class="wf-btn is-on" data-mode="all" onclick="wallFilter('all')">全部</button>
    <button type="button" class="wf-btn" data-mode="full" onclick="wallFilter('full')">仅全实测（6/6）</button>
    <span class="wf-sep" aria-hidden="true">|</span>
    <button type="button" class="wf-btn is-on" data-sort="round" onclick="wallSort('round')">按轮次</button>
    <button type="button" class="wf-btn" data-sort="verified" onclick="wallSort('verified')">按完成度</button>
  </div>
  <p class="wall-legend" id="wall-legend">徽章口径：n/6=六维实测数（桌面/移动/键盘/对比度/降动效/控制台各 1 分）；vN=版本序号；检视级别 unverified-partial=仅公开页面检视，未公开验证的维度记 — 不虚记。</p>
  ${rows}
  <div class="wall-empty" id="wall-empty" hidden>
    <svg class="wall-empty-art" viewBox="0 0 120 80" aria-hidden="true" focusable="false">
      <defs><linearGradient id="ge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
      <rect x="8" y="14" width="46" height="30" rx="4" fill="none" stroke="url(#ge)" stroke-width="2"/>
      <rect x="62" y="26" width="50" height="40" rx="4" fill="none" stroke="#34d399" stroke-width="2"/>
      <circle cx="31" cy="29" r="5" fill="#fbbf24"/>
      <path d="M18 38 L28 30 L38 38" fill="none" stroke="#c4b5fd" stroke-width="2" stroke-linecap="round"/>
      <path d="M70 56 L82 44 L94 56 L104 48" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linecap="round"/>
    </svg>
    <p class="wall-empty-copy"><strong>这一层还没有产物。</strong>不是坏了——是墙空了。切回「全部」或先跑 <code>npm run canvas:build</code> 收一轮增量。</p>
  </div>
<script>
// 六维过滤：measured 徽章 < 6 的条目在 full 模式下隐藏（纯展示切换，无网络无构建逻辑）。
// 状态持久化（增量 72，学循环 100 Onlook local-first 定位词的界面对应物）：
// 用户的选择存 localStorage（留在用户机器上）；读写全部 try/catch 降级——
// file:// 或隐私模式下存储不可用是环境事实，降级为会话内状态，不假装成功。
const WS_KEY = 'uak-workbench-state';
function wsSave(patch) {
  try {
    const cur = JSON.parse(localStorage.getItem(WS_KEY) ?? '{}');
    localStorage.setItem(WS_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch { /* 存储不可用：降级 */ }
}
function wsRestore() {
  try {
    const st = JSON.parse(localStorage.getItem(WS_KEY) ?? '{}');
    if (st.stage) stageFilter(st.stage);
    if (st.audit) auditFilter(st.audit);
    if (st.wall) wallFilter(st.wall);
    if (st.sort) wallSort(st.sort);
  } catch { /* 无存量或损坏：默认视图 */ }
}

// 门径 tab 过滤（增量 70）：点阶段只看该阶段卡；空态必须接显隐（reg-003 类）。
function stageFilter(stage) {
  let visible = 0;
  document.querySelectorAll('.stage[data-stage]').forEach((el) => {
    const hide = stage !== 'all' && el.dataset.stage !== stage;
    el.style.display = hide ? 'none' : '';
    if (!hide) visible += 1;
  });
  document.querySelectorAll('.wf-btn[data-stage-mode]').forEach((b) => {
    const on = b.dataset.stageMode === stage;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.getElementById('stage-mode').textContent = stage === 'all' ? '全部' : stage;
  wsSave({ stage });
  const empty = document.getElementById('stage-empty');
  if (empty) empty.hidden = visible > 0;
}

// 审计域过滤（增量 71）：点域只看该域 findings；空态显隐接线（reg-003 类）。
function auditFilter(domain) {
  let visible = 0;
  document.querySelectorAll('.audit-row[data-domain]').forEach((el) => {
    const hide = domain !== 'all' && el.dataset.domain !== domain;
    el.style.display = hide ? 'none' : '';
    if (!hide) visible += 1;
  });
  document.querySelectorAll('.wf-btn[data-audit-mode]').forEach((b) => {
    const on = b.dataset.auditMode === domain;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const mode = document.getElementById('audit-mode');
  if (mode) mode.textContent = domain === 'all' ? '全部' : domain;
  wsSave({ audit: domain });
  const empty = document.getElementById('audit-empty');
  if (empty) empty.hidden = visible > 0;
}

function wallFilter(mode) {
  const full = mode === 'full';
  let visible = 0;
  document.querySelectorAll('details.art').forEach((d) => {
    const badge = d.querySelector('.badge');
    const n = badge ? parseInt((badge.textContent || '').split('/')[0], 10) : 6;
    const hide = full && n < 6;
    d.style.display = hide ? 'none' : '';
    if (!hide) visible += 1;
  });
  document.querySelectorAll('.wf-btn[data-mode]').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === mode));
  document.getElementById('wall-mode').textContent = full ? '仅全实测（6/6）' : '全部';
  wsSave({ wall: mode });
  const empty = document.getElementById('wall-empty');
  if (empty) empty.hidden = visible > 0;
}
// 排序视图：按轮次（新在前）或按完成度（徽章数降序）重排 details 条目——借鉴排行内容的排序呈现，判据=六维实测数。
function wallSort(by) {
  const wall = document.querySelector('.canvas-wall');
  if (!wall) return;
  const entries = [...wall.querySelectorAll('details.art')];
  const key = (d) => {
    const badge = d.querySelector('.badge');
    const n = badge ? parseInt((badge.textContent || '').split('/')[0], 10) : 0;
    const round = d.querySelector('.round');
    return by === 'verified' ? n : (round ? round.textContent.trim() : '');
  };
  entries.sort((a, b) => by === 'verified' ? key(b) - key(a) : (key(a) < key(b) ? 1 : -1));
  entries.forEach((d) => wall.appendChild(d));
  document.querySelectorAll('.wf-btn[data-sort]').forEach((b) => b.classList.toggle('is-on', b.dataset.sort === by));
  wsSave({ sort: by });
}

wsRestore();

// 区块锚点目录（增量 75，学循环 103 翻车词系轮）：长证据页的导航——运行时
// 从 h2.sec 生成锚点（区块增减自动跟随，无第二份清单可漂移）；sticky 吸顶
// 栏 + reduced-motion 下平滑滚动自动降级（CSS media 接管）。
const SEC_NAMES = { "审计报告": "sec-audit", "对抗验证回执": "sec-adversarial", "门径状态": "sec-gates", "任务管控": "sec-mission", "产物墙": "sec-wall", "反例记录": "sec-regressions", "能力接入登记": "sec-capabilities", "知识库": "sec-kb", "链路注册表": "sec-chains", "品味特质": "sec-taste" };
(function buildToc() {
  const nav = document.getElementById('sec-toc');
  if (!nav) return;
  document.querySelectorAll('h2.sec').forEach((h) => {
    const name = (h.textContent || '').trim().split('（')[0].trim();
    if (!name) return;
    const id = SEC_NAMES[name] ?? ('sec-' + encodeURIComponent(name));
    if (!h.id) h.id = id;
    const a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = name;
    nav.appendChild(a);
  });
})();
// 生成式微艺术：极低密度漂移粒子（纯装饰，aria-hidden）。降动效时画一帧静态构图后停止，
// 构图与文字对比度不随动画变化（粒子仅落在画布层，文字有自己的面板底色）。
(function ambientArt() {
  const cv = document.getElementById('ambient-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DOTS = 26;
  const dots = Array.from({ length: DOTS }, (_, i) => ({
    x: ((i * 137.5) % 1) * cv.width || ((i * 7919) % cv.width),
    y: ((i * 2459) % cv.height),
    r: 1 + (i % 3),
    dx: (i % 2 ? 1 : -1) * (0.06 + (i % 5) * 0.02),
    dy: (i % 3 ? 1 : -1) * (0.04 + (i % 4) * 0.02),
    hue: i % 3,
  }));
  const palette = ['rgba(124,58,237,0.30)', 'rgba(34,211,238,0.22)', 'rgba(52,211,153,0.18)'];
  function frame() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = palette[d.hue];
      ctx.fill();
      d.x += d.dx; d.y += d.dy;
      if (d.x < -10) d.x = cv.width + 10; if (d.x > cv.width + 10) d.x = -10;
      if (d.y < -10) d.y = cv.height + 10; if (d.y > cv.height + 10) d.y = -10;
    }
  }
  if (reduce.matches) { frame(); return; }
  let raf = 0;
  (function loop() { frame(); raf = requestAnimationFrame(loop); })();
  reduce.addEventListener('change', (e) => { if (e.matches && raf) { cancelAnimationFrame(raf); raf = 0; frame(); } });
})();
</script>
  <footer>canvas workbench · 由 canvas/render-index.mjs 生成 · npm run canvas:build 重建全部</footer>
</main>
</body>
</html>`;

  const output = process.argv[2] ?? path.join(ROOT, "output", "canvas-index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
  console.log(`canvas index rendered: ${output} (${artifacts.artifacts.length} artifacts)`);
}

// 直调守卫（增量 148）：verificationRow 导出供测试导入；仅命令行直跑本文件时执行渲染。
const invoked = process.argv[1] ? path.resolve(process.argv[1]) : null;
if (invoked && invoked === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
