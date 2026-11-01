#!/usr/bin/env node
// competitive-shot — capture a competitor page for the learn-loop evidence set.
//
// 学习循环取证器（增量 150）：Playwright MCP 通道下线期间，仓内自建取证路径
// ——与 capture-thumbs 同族（真实 Chromium 访问真实站点，本地留存不入库）。
//
// Usage: node scripts/competitive-shot.mjs <url> <outfile.png> [--wait ms] [--full]
// Exit 0 captured; 1 navigation failed; 2 playwright unavailable.

import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const url = args[0];
const out = args[1];
if (!url || !out) {
  console.error("usage: node scripts/competitive-shot.mjs <url> <outfile.png> [--wait ms] [--full]");
  process.exit(1);
}
const waitIdx = args.indexOf("--wait");
const wait = waitIdx > -1 ? Number(args[waitIdx + 1]) : 1200;
const fullPage = args.includes("--full");

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("playwright not installed; run npm ci --ignore-scripts first");
  process.exit(2);
}

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  // 取证截图同样要确定性：冻结动画与时钟，避免"今日"类文案漂移（reg-006 同源）。
  reducedMotion: "reduce",
  colorScheme: "dark",
  timezoneId: "UTC",
});
const p = await ctx.newPage();
await p.addInitScript(() => {
  const FIXED = new Date("2026-01-01T00:00:00Z").valueOf();
  const RealDate = Date;
  // @ts-ignore
  globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [FIXED])); }
    static now() { return FIXED; }
  };
  const css = document.createElement("style");
  css.textContent = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}";
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(css));
});

try {
  const response = await p.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await p.waitForTimeout(wait);
  const file = path.resolve(ROOT, out);
  await mkdir(path.dirname(file), { recursive: true });
  await p.screenshot({ path: file, fullPage });
  const title = await p.title();
  const body = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 1200);
  console.log(`captured: ${out}`);
  console.log(`status: ${response?.status() ?? "?"}  title: ${title}`);
  console.log(`url: ${p.url()}`);
  console.log(`body: ${body}`);
} catch (e) {
  console.error(`capture failed: ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
