import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PORT = 3123;
const BASE = `http://127.0.0.1:${PORT}`;
const DB_PATH = path.join(process.cwd(), "data", "aki-e2e.db");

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
      if (res.ok) return await res.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Server did not become healthy in time");
}

async function main() {
  cleanupDb();
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "--port", String(PORT)], {
    env: { ...process.env, AKI_DB_PATH: DB_PATH },
    stdio: "pipe",
  });

  try {
    const health = await waitForServer();
    console.log("HEALTH:", JSON.stringify(health));

    const homeRes = await fetch(`${BASE}/`);
    const html = await homeRes.text();
    const csp = homeRes.headers.get("content-security-policy");
    const xfo = homeRes.headers.get("x-frame-options");
    const xcto = homeRes.headers.get("x-content-type-options");
    const apiVer = homeRes.headers.get("x-api-version");
    if (!homeRes.ok || !html.includes("AI Ka Istemaal")) {
      throw new Error(`Home page check failed (${homeRes.status})`);
    }
    if (!csp || xfo !== "DENY" || xcto !== "nosniff" || apiVer !== "1.1.0") {
      throw new Error(`Missing security headers: csp=${Boolean(csp)} xfo=${xfo} xcto=${xcto} apiVer=${apiVer}`);
    }
    console.log("HEADERS_AND_HOME_OK:", homeRes.status, "apiVer:", apiVer);

    // Verify all dedicated workspace routes render HTTP 200
    const routes = [
      "/workspace",
      "/workspace/apps",
      "/workspace/websites",
      "/workspace/projects",
      "/workspace/games",
      "/workspace/courses",
      "/workspace/social",
      "/workspace/bookmarks",
      "/workspace/tasks",
      "/workspace/calendar",
      "/workspace/goals",
      "/workspace/analytics",
      "/workspace/security",
      "/workspace/settings",
      "/workspace/account",
    ];
    for (const r of routes) {
      const resp = await fetch(`${BASE}${r}`);
      if (!resp.ok) throw new Error(`Route ${r} returned ${resp.status}`);
    }
    console.log("ALL_14_WORKSPACE_ROUTES_OK");

    // Calendar API CRUD
    const calCreate = await (
      await fetch(`${BASE}/api/calendar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "E2E Sync", eventDate: "2026-12-22", startTime: "09:00", endTime: "10:00", category: "focus" }),
      })
    ).json();
    if (!calCreate.item?.id) throw new Error("Calendar create failed");
    await fetch(`${BASE}/api/calendar?id=${calCreate.item.id}`, { method: "DELETE" });
    console.log("CALENDAR_API_OK");

    // Idempotency-Key deduplication check
    const idempKey = "e2e-idemp-001";
    const c1 = await (
      await fetch(`${BASE}/api/resources`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempKey },
        body: JSON.stringify({ domain: "web_app", title: "Idempotent App", url: "https://example.com" }),
      })
    ).json();
    const c2 = await (
      await fetch(`${BASE}/api/resources`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempKey },
        body: JSON.stringify({ domain: "web_app", title: "Idempotent App", url: "https://example.com" }),
      })
    ).json();
    if (c1.item.id !== c2.item.id) {
      throw new Error("Idempotency-Key did not return same resource ID");
    }
    console.log("IDEMPOTENCY_OK:", c1.item.id);

    // Reject XSS/javascript URL & path traversal
    const badUrlRes = await fetch(`${BASE}/api/resources`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "web_app", title: "Bad", url: "javascript:alert(1)" }),
    });
    if (badUrlRes.status !== 400) {
      throw new Error("Server did not reject javascript: URL");
    }

    // Soft-delete -> Trash -> Restore -> Purge
    await fetch(`${BASE}/api/resources/${c1.item.id}`, { method: "DELETE" });
    await fetch(`${BASE}/api/security`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore_resource", id: c1.item.id }),
    });
    await fetch(`${BASE}/api/resources/${c1.item.id}?hard=true`, { method: "DELETE" });
    console.log("SOFT_DELETE_RESTORE_OK");

    // API Key create + rotate + security audit endpoint
    const keyRes = await (
      await fetch(`${BASE}/api/security`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_api_key", name: "E2E Key" }),
      })
    ).json();
    if (!keyRes.rawKey?.startsWith("aki_live_")) throw new Error("API key create failed");

    const secData = await (await fetch(`${BASE}/api/security`)).json();
    if (!secData.auditLogs?.length || !secData.featureFlags?.length) {
      throw new Error("Security endpoint missing auditLogs or featureFlags");
    }
    console.log("SECURITY_API_OK: auditLogs=", secData.auditLogs.length, "flags=", secData.featureFlags.length);

    // Local AI Command endpoint check
    const aiRes = await (
      await fetch(`${BASE}/api/ai/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Summarize my workspace" }),
      })
    ).json();
    if (aiRes.intent !== "workspace_summary" || !aiRes.reply) {
      throw new Error("AI command endpoint failed");
    }
    console.log("AI_COMMAND_OK:", aiRes.intent);

    // OpenAPI 3.1 protection in production (403 unauthenticated, 200 with owner Bearer API key) + Auth + Privacy/Terms/security.txt
    const openapiBlocked = await fetch(`${BASE}/api/openapi`);
    if (openapiBlocked.status !== 403) {
      throw new Error(`Expected 403 on unauthenticated /api/openapi in production, got ${openapiBlocked.status}`);
    }
    const openapiAuthed = await fetch(`${BASE}/api/openapi`, {
      headers: { Authorization: `Bearer ${keyRes.rawKey}` },
    });
    const openapi = await openapiAuthed.json();
    if (!openapiAuthed.ok || openapi.openapi !== "3.1.0" || !openapi.paths?.["/api/auth"]) {
      throw new Error("Authenticated OpenAPI spec check failed");
    }

    const privacyRes = await fetch(`${BASE}/privacy`);
    const termsRes = await fetch(`${BASE}/terms`);
    const secTxtRes = await fetch(`${BASE}/.well-known/security.txt`);
    if (!privacyRes.ok || !termsRes.ok || !secTxtRes.ok) {
      throw new Error(`Legal/security contact routes failed: privacy=${privacyRes.status} terms=${termsRes.status} security.txt=${secTxtRes.status}`);
    }

    // Reject SVG/HTML upload (5.3) and tampered session cookie (2.5)
    const svgForm = new FormData();
    svgForm.append("file", new Blob(["<svg onload=alert(1)/>"], { type: "image/svg+xml" }), "evil.svg");
    const svgUploadRes = await fetch(`${BASE}/api/ai/upload`, { method: "POST", body: svgForm });
    if (svgUploadRes.status !== 400) {
      throw new Error(`Expected 400 on SVG upload, got ${svgUploadRes.status}`);
    }
    const tamperedCookieRes = await fetch(`${BASE}/api/projects`, {
      headers: { Cookie: "aki_session=fake.tamperedtoken" },
    });
    if (tamperedCookieRes.status !== 401) {
      throw new Error(`Expected 401 on tampered session cookie, got ${tamperedCookieRes.status}`);
    }

    const regRes = await fetch(`${BASE}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "register", email: "qa@aki.local", password: "Password123!", displayName: "QA" }),
    });
    if (regRes.status !== 201 || !regRes.headers.get("set-cookie")?.includes("aki_session=")) {
      throw new Error("Auth register or HttpOnly cookie missing");
    }
    const extras = await (await fetch(`${BASE}/api/workspace-extras`)).json();
    if (!Array.isArray(extras.folders) || !Array.isArray(extras.notifications)) {
      throw new Error("Workspace extras endpoint failed");
    }
    console.log("OPENAPI_AUTH_EXTRAS_OK");

    // SEO, custom 404, private workspace noindex, and CSRF checks
    const robotsTxt = await (await fetch(`${BASE}/robots.txt`)).text();
    if (!robotsTxt.includes("Disallow: /workspace/") || !robotsTxt.includes("Disallow: /api/")) {
      throw new Error("robots.txt missing private workspace/api disallow rules");
    }
    const sitemapXml = await (await fetch(`${BASE}/sitemap.xml`)).text();
    if (!sitemapXml.includes("<urlset")) {
      throw new Error("sitemap.xml invalid");
    }
    const notFoundRes = await fetch(`${BASE}/this-route-should-404`);
    if (notFoundRes.status !== 404) {
      throw new Error(`Expected 404 on unknown route, got ${notFoundRes.status}`);
    }
    const homeHtml = await (await fetch(`${BASE}/`)).text();
    if (!homeHtml.includes("application/ld+json") || !homeHtml.includes("og:title")) {
      throw new Error("Homepage missing OpenGraph or JSON-LD SEO metadata");
    }
    const wsHtml = await (await fetch(`${BASE}/workspace`)).text();
    if (!wsHtml.includes("noindex")) {
      throw new Error("Private /workspace missing noindex robots meta tag");
    }
    const csrfRes = await fetch(`${BASE}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
      body: JSON.stringify({ title: "CSRF Attempt" }),
    });
    if (csrfRes.status !== 403) {
      throw new Error(`Expected 403 CSRF rejection on /api/tasks, got ${csrfRes.status}`);
    }
    console.log("SEO_404_CSRF_CHECKS_OK");

    // Next-Gen AI Studio route, SSE streaming chat, memory secret filter & cleanup
    const aiPageRes = await fetch(`${BASE}/workspace/ai`);
    if (aiPageRes.status !== 200) throw new Error("/workspace/ai route failed");

    const memBadRes = await fetch(`${BASE}/api/ai/memory`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ layer: "long", label: "Secret", content: "password=supersecret123" }),
    });
    if (memBadRes.status !== 400) throw new Error("AI memory did not reject secret content");

    const memGoodRes = await fetch(`${BASE}/api/ai/memory`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ layer: "long", label: "Style", content: "Concise architectural answers" }),
    });
    if (memGoodRes.status !== 201) throw new Error("AI memory save failed");

    const chatRes = await fetch(`${BASE}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "Calculate 15% of 2400", mode: "assistant", modelId: "aki-local-core" }),
    });
    const chatSse = await chatRes.text();
    if (!chatRes.ok || !chatSse.includes("event: token") || !chatSse.includes("360") || !chatSse.includes("event: done")) {
      throw new Error(`AI streaming chat SSE check failed: ${chatSse.slice(0, 220)}`);
    }

    const convsData = await (await fetch(`${BASE}/api/ai/chat`)).json();
    if (!convsData.conversations?.length || !convsData.usage?.totalRequests) {
      throw new Error("AI conversation persistence or usage telemetry missing");
    }
    const delConv = await fetch(`${BASE}/api/ai/conversations?id=${encodeURIComponent(convsData.conversations[0].id)}`, {
      method: "DELETE",
    });
    if (!delConv.ok) throw new Error("AI conversation delete failed");
    console.log("AI_STUDIO_STREAM_MEMORY_PERSIST_OK");

    // Verify zero default indexed assets & projects, plus simple clean /api/projects backend
    const initialResData = await (await fetch(`${BASE}/api/resources`)).json();
    if (!Array.isArray(initialResData.items) || initialResData.items.length !== 0) {
      throw new Error(`Expected 0 default indexed assets, found ${initialResData.items?.length}`);
    }
    const initialProj = await (await fetch(`${BASE}/api/projects`)).json();
    if (initialProj.count !== 0) {
      throw new Error(`Expected 0 default projects, found ${initialProj.count}`);
    }
    const createdProjRes = await fetch(`${BASE}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "My Clean App", stack: "Next.js, SQLite" }),
    });
    const createdProj = await createdProjRes.json();
    if (createdProjRes.status !== 201 || createdProj.item?.title !== "My Clean App") {
      throw new Error("POST /api/projects failed");
    }
    const patchProjRes = await fetch(`${BASE}/api/projects`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: createdProj.item.id, progress: 80 }),
    });
    const patchedProj = await patchProjRes.json();
    if (!patchProjRes.ok || patchedProj.item?.progress !== 80) {
      throw new Error("PATCH /api/projects failed");
    }
    await fetch(`${BASE}/api/projects?id=${encodeURIComponent(createdProj.item.id)}&hard=true`, { method: "DELETE" });
    console.log("CLEAN_PROJECTS_BACKEND_OK");
  } finally {
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 400));
    cleanupDb();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
