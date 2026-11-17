import test from "node:test";
import assert from "node:assert/strict";

import { entryFeatureRows } from "../canvas/render-index.mjs";

const art = { id: "x", title: "t" };

test("entryFeatureRows shows both dimensions separately when both are confirmed", () => {
  const html = entryFeatureRows(art, [
    { id: "x", dim: "entry-alive", status: "confirmed", detail: "入口存活（page.html 已在实测回执中）" },
    { id: "x", dim: "feature-usable", status: "confirmed", detail: "功能可用（page.html 实测零控制台错误）" },
  ]);
  assert.match(html, /入口存活/);
  assert.match(html, /功能可用/);
  assert.equal((html.match(/✓ 已确认/g) ?? []).length, 2, "both dimensions confirmed");
});

test("entryFeatureRows never lets a live entry imply a usable feature", () => {
  // 妙多终局形态：入口存活（仍 302 登录页），功能已死（无回执/有错误）。
  const html = entryFeatureRows(art, [
    { id: "x", dim: "entry-alive", status: "confirmed", detail: "入口存活" },
    { id: "x", dim: "feature-usable", status: "needs_validation", detail: "功能不可用或未测" },
  ]);
  assert.match(html, /入口存活/);
  assert.match(html, /功能不可用或未测/);
  assert.match(html, /\? 待验证/, "feature dimension must show as unverified");
  assert.equal((html.match(/✓ 已确认/g) ?? []).length, 1, "only the entry dimension may be confirmed");
  assert.ok(!/功能可用（.*零控制台错误/.test(html), "must not claim feature usability from entry liveness");
});

test("entryFeatureRows renders an explicit 'not reconciled' state instead of implying success", () => {
  const html = entryFeatureRows(art, []);
  assert.equal((html.match(/未对账/g) ?? []).length, 4, "both dimensions show 未对账 (aria-label + text each)");
  assert.ok(!html.includes("✓ 已确认"), "absence of findings must not read as success");
  assert.match(html, /入口可达≠功能可用/);
});

test("entryFeatureRows ignores findings belonging to other artifacts", () => {
  const html = entryFeatureRows(art, [
    { id: "other", dim: "entry-alive", status: "confirmed", detail: "别人的回执" },
    { id: "other", dim: "feature-usable", status: "confirmed", detail: "别人的回执" },
  ]);
  assert.equal((html.match(/未对账/g) ?? []).length, 4, "other ids must not be adopted (aria-label + text each)");
  assert.ok(!html.includes("别人的回执"));
});
