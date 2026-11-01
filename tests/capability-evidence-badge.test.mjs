import test from "node:test";
import assert from "node:assert/strict";

import { evidenceBadge } from "../canvas/render-index.mjs";

test("evidenceBadge marks in-repo paths as receipt-type (third-party checkable)", () => {
  for (const e of [
    "docs/competitive-insights/2026-10-19-video-production-study/insight.md",
    ".agents/skills/remotion-*/",
    "output/wall-reconcile.json",
    "canvas/artifacts.json",
  ]) {
    const html = evidenceBadge(e);
    assert.match(html, /cap-receipt/, `in-repo evidence must be receipt-type: ${e}`);
    assert.match(html, /回执型/);
  }
});

test("evidenceBadge marks self-descriptions without checkable artifacts as claim-type — never receipt-type", () => {
  // Orkas UIDesigner 式"可见检查"是自述：没有仓内路径就不得被标为可复核回执。
  for (const e of ["官方支持 Agent Skills，可见检查", "企业墙信任锚", "声明型即可"]) {
    const html = evidenceBadge(e);
    assert.match(html, /cap-claim/, `self-description must be claim-type: ${e}`);
    assert.ok(!html.includes("cap-receipt"), `must not be receipt-type: ${e}`);
    assert.match(html, /不可第三方复核/);
  }
});

test("evidenceBadge handles missing evidence explicitly instead of silently implying a receipt", () => {
  for (const e of [undefined, null, "", "   "]) {
    const html = evidenceBadge(e);
    assert.match(html, /未提供证据/);
    assert.ok(!html.includes("cap-receipt"));
    assert.ok(!html.includes("undefined") && !html.includes("null"));
  }
});

test("evidenceBadge escapes html-significant evidence text", () => {
  const html = evidenceBadge("<script>alert(1)</script>");
  assert.ok(!html.includes("<script>"), "evidence text must be escaped");
  assert.match(html, /&lt;script&gt;/);
});
