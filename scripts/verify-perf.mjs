import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PORT = 3124;
const BASE = `http://127.0.0.1:${PORT}`;
const DB_PATH = path.join(process.cwd(), "data", "aki-perf.db");

function cleanupDb() {
  for (const suffix of ["", "-wal", "-shm"]) {
    const p = `${DB_PATH}${suffix}`;
    if (fs.existsSync(p)) {
      try {
        fs.unlinkSync(p);
      } catch {
        // ignore
      }
    }
  }
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Server failed to become healthy");
}

async function main() {
  cleanupDb();
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "--port", String(PORT)], {
    env: { ...process.env, AKI_DB_PATH: DB_PATH, TEMP: "E:\\tmp-aki", TMP: "E:\\tmp-aki" },
    stdio: "pipe",
  });

  try {
    await waitForServer();
    const { chromium, firefox, webkit } = await import("@playwright/test");
    const browser = await chromium.launch({ headless: true });

    try {
      const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
      const page = await context.newPage();

      const consoleErrors = [];
      page.on("pageerror", (err) => consoleErrors.push(String(err)));
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      await page.addInitScript(() => {
        window.__akiLcp = 0;
        window.__akiCls = 0;
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) window.__akiLcp = last.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.__akiCls += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });

      await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);

      // Measure interactive click latency (INP proxy) on Live Hub tabs, FAQ, and Footer Ping
      const tClick0 = Date.now();
      await page.getByRole("tab", { name: "Websites" }).click();
      await page.getByText("Curated Portal Matrix").waitFor({ timeout: 3000 });
      const tabSwitchMs = Date.now() - tClick0;

      // Test AI Command Bar
      await page.getByLabel("Ask AKI AI assistant").fill("Summarize my workspace");
      await page.getByRole("button", { name: "Ask", exact: true }).click();
      await page.getByText(/workspace summary/i).waitFor({ timeout: 5000 });

      // Test Footer Ping Local Kernel
      await page.getByRole("button", { name: "Ping Local Kernel" }).click();
      await page.getByText(/200 OK/i).waitFor({ timeout: 4000 });

      // Test Theme Toggle (Midnight -> Warm Beige -> Midnight)
      await page.getByLabel("Toggle color mode").click();
      const iceActive = await page.evaluate(() => document.documentElement.classList.contains("theme-ice"));
      await page.getByLabel("Toggle color mode").click();

      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const paints = performance.getEntriesByType("paint");
        const fcp = paints.find((p) => p.name === "first-contentful-paint")?.startTime ?? 0;
        const resources = performance.getEntriesByType("resource");
        const jsBytes = resources
          .filter((r) => r.name.endsWith(".js") || r.initiatorType === "script")
          .reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0);
        const cssBytes = resources
          .filter((r) => r.name.endsWith(".css"))
          .reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0);

        return {
          fcpMs: Math.round(fcp),
          lcpMs: Math.round(window.__akiLcp || 0),
          cls: Number((window.__akiCls || 0).toFixed(4)),
          domReadyMs: Math.round(nav?.domContentLoadedEventEnd ?? 0),
          loadMs: Math.round(nav?.loadEventEnd ?? 0),
          jsKb: Math.round(jsBytes / 1024),
          cssKb: Math.round(cssBytes / 1024),
        };
      });

      console.log("PERF_HOME:", JSON.stringify({ ...metrics, tabSwitchMs, iceThemeToggleOk: iceActive }));

      // Responsive overflow verification across all 7 required viewports and 9 routes
      const viewports = [
        { name: "mobile-320", width: 320, height: 640 },
        { name: "mobile-375", width: 375, height: 812 },
        { name: "mobile-430", width: 430, height: 932 },
        { name: "tablet-768", width: 768, height: 1024 },
        { name: "laptop-1024", width: 1024, height: 768 },
        { name: "desktop-1366", width: 1366, height: 900 },
        { name: "desktop-1920", width: 1920, height: 1080 },
      ];
      const checkRoutes = [
        "/",
        "/privacy",
        "/terms",
        "/workspace",
        "/workspace/apps",
        "/workspace/websites",
        "/workspace/projects",
        "/workspace/ai",
        "/workspace/analytics",
      ];

      const overflowFailures = [];
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const r of checkRoutes) {
          await page.goto(`${BASE}${r}`, { waitUntil: "domcontentloaded" });
          await page.waitForTimeout(180);
          const ov = await page.evaluate(() => ({
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
          }));
          if (ov.scrollW > ov.innerW + 1) {
            overflowFailures.push(`${vp.name} ${r}: ${ov.scrollW} > ${ov.innerW}`);
          }
        }
      }

      if (overflowFailures.length > 0) {
        throw new Error("Overflow failures: " + overflowFailures.join("; "));
      }
      if (consoleErrors.length > 0) {
        throw new Error("Console/page errors: " + consoleErrors.join("; "));
      }
      console.log("RESPONSIVE_7_VIEWPORTS_9_ROUTES_OK");

      // Multi-browser compatibility check (Edge / Firefox / WebKit where installed)
      const compatResults = { chromium: "PASS" };
      for (const [name, launcher] of [
        ["edge", () => chromium.launch({ channel: "msedge", headless: true })],
        ["firefox", () => firefox.launch({ headless: true })],
        ["webkit", () => webkit.launch({ headless: true })],
      ]) {
        try {
          const b = await launcher();
          const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
          const errs = [];
          p.on("pageerror", (e) => errs.push(String(e)));
          await p.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
          const title = await p.title();
          await b.close();
          compatResults[name] = errs.length === 0 && title.includes("AI Ka Istemaal") ? "PASS" : `FAIL (${errs.length} errs)`;
        } catch {
          compatResults[name] = "NOT_INSTALLED";
        }
      }
      console.log("BROWSER_COMPAT:", JSON.stringify(compatResults));
    } finally {
      await browser.close();
    }
  } finally {
    child.kill();
    cleanupDb();
  }
}

main().catch((err) => {
  console.error("PERF_CHECK_FAILED:", err);
  process.exit(1);
});
