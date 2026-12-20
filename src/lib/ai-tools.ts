import crypto from "node:crypto";
import {
  getAnalyticsSummary,
  listCalendarEvents,
  listGoals,
  listResources,
  listTasks,
} from "./db";
import {
  AiAssistantMode,
  AiAttachmentMeta,
  AiCitationItem,
  AiToolTrace,
} from "./ai-store";
import { sanitizeText } from "./validation";

export const MAX_AI_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

const ALLOWED_DOC_EXTENSIONS = new Set([".txt", ".md", ".csv", ".json", ".pdf", ".ts", ".tsx", ".js", ".py", ".sql"]);
const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const BLOCKED_ACTIVE_CONTENT_EXTENSIONS = new Set([".svg", ".html", ".htm", ".xhtml", ".xml"]);

export function detectVerifiedImageMime(buf: Buffer): "image/png" | "image/jpeg" | "image/gif" | "image/webp" | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // GIF: GIF87a or GIF89a
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  // WEBP: RIFF....WEBP
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  return null;
}

export interface SafeMathResult {
  expression: string;
  value: number;
  formatted: string;
}

/**
 * Recursive-descent arithmetic & math evaluator (zero eval / Function).
 */
export function evaluateSafeMath(rawInput: string): SafeMathResult | null {
  let expr = rawInput.trim();
  // Support "X% of Y"
  const pctMatch = expr.match(/(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const p = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    if (Number.isFinite(p) && Number.isFinite(base)) {
      const val = (p / 100) * base;
      return { expression: `${p}% of ${base}`, value: val, formatted: Number(val.toFixed(6)).toString() };
    }
  }

  // Extract explicit calculation expression if inside a prompt
  const calcLead = expr.match(/(?:calculate|compute|solve|eval|what is|kitna hai|hisab)\s+([0-9+\-*/^().%\s,a-zA-Z]+)[?]?$/i);
  if (calcLead) expr = calcLead[1].trim();

  if (!/^[0-9+\-*/^().%\s,a-zA-Z]+$/.test(expr) || !/[0-9]/.test(expr)) {
    return null;
  }

  const normalized = expr.replace(/,/g, "").replace(/\s+/g, "");
  let pos = 0;

  const peek = () => normalized[pos] ?? "";
  const consume = () => normalized[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = consume();
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left /= right;
      } else {
        if (right === 0) throw new Error("Modulo by zero");
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === "^") {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === "-") {
      consume();
      return -parseUnary();
    }
    if (peek() === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (peek() === "(") {
      consume();
      const val = parseExpression();
      if (consume() !== ")") throw new Error("Unbalanced parenthesis");
      return val;
    }

    if (/[a-zA-Z]/.test(peek())) {
      let ident = "";
      while (/[a-zA-Z]/.test(peek())) ident += consume();
      const lower = ident.toLowerCase();
      if (lower === "pi") return Math.PI;
      if (lower === "e") return Math.E;
      if (consume() !== "(") throw new Error(`Unknown identifier: ${ident}`);
      const arg = parseExpression();
      if (consume() !== ")") throw new Error("Missing closing parenthesis in function");
      if (lower === "sqrt") return Math.sqrt(arg);
      if (lower === "abs") return Math.abs(arg);
      if (lower === "round") return Math.round(arg);
      if (lower === "sin") return Math.sin(arg);
      if (lower === "cos") return Math.cos(arg);
      if (lower === "log") return Math.log10(arg);
      if (lower === "ln") return Math.log(arg);
      throw new Error(`Unsupported math function: ${ident}`);
    }

    let numStr = "";
    while (/[0-9.]/.test(peek())) numStr += consume();
    if (!numStr) throw new Error("Unexpected token in expression");
    const num = Number(numStr);
    if (!Number.isFinite(num)) throw new Error("Invalid number");
    return num;
  }

  try {
    const value = parseExpression();
    if (pos !== normalized.length || !Number.isFinite(value)) return null;
    // Do not hijack plain single numbers like "2026" unless operator/function used
    if (!/[+\-*/^%()]/.test(normalized)) return null;
    return {
      expression: expr,
      value,
      formatted: Number(value.toFixed(6)).toString(),
    };
  } catch {
    return null;
  }
}

function splitCsvLine(line: string): string[] {
  const cols: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cols.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

function extractPdfStrings(buf: Buffer): string {
  const raw = buf.toString("latin1");
  const matches = raw.match(/\(([^()\\]{2,200})\)/g) ?? [];
  const clean = matches
    .map((m) => m.slice(1, -1).replace(/[^\x20-\x7E]/g, " ").trim())
    .filter((s) => /[a-zA-Z0-9]{2,}/.test(s));
  const joined = clean.join(" ").slice(0, 6000);
  return joined;
}

export function parseUploadedDocument(input: {
  name: string;
  mimeType: string;
  buffer: Buffer;
}): AiAttachmentMeta {
  if (input.buffer.byteLength > MAX_AI_UPLOAD_BYTES) {
    throw new Error("File exceeds the 4 MB upload limit.");
  }
  const cleanName = sanitizeText(input.name.replace(/[/\\]/g, "_"), 120) || "attachment";
  const extMatch = cleanName.toLowerCase().match(/\.[a-z0-9]+$/);
  const ext = extMatch?.[0] ?? "";
  const id = `att-${crypto.randomBytes(5).toString("hex")}`;

  if (
    BLOCKED_ACTIVE_CONTENT_EXTENSIONS.has(ext) ||
    input.mimeType === "image/svg+xml" ||
    input.mimeType === "text/html" ||
    input.mimeType === "application/xhtml+xml"
  ) {
    throw new Error("SVG and HTML file uploads are blocked for XSS safety.");
  }

  if (ALLOWED_IMAGE_MIMES.has(input.mimeType) || [".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext)) {
    const verifiedMime = detectVerifiedImageMime(input.buffer);
    if (!verifiedMime) {
      throw new Error("Uploaded image signature does not match a valid PNG, JPEG, GIF, or WEBP file.");
    }
    const b64 = input.buffer.toString("base64");
    return {
      id,
      name: cleanName,
      mimeType: verifiedMime,
      sizeBytes: input.buffer.byteLength,
      kind: "image",
      previewDataUrl: `data:${verifiedMime};base64,${b64}`,
      metricsSummary: `Image ${(input.buffer.byteLength / 1024).toFixed(1)} KB (${verifiedMime})`,
    };
  }

  if (!ALLOWED_DOC_EXTENSIONS.has(ext) && !input.mimeType.startsWith("text/") && input.mimeType !== "application/json" && input.mimeType !== "application/pdf") {
    throw new Error(`Unsupported file format (${ext || input.mimeType}). Allowed: TXT, MD, CSV, JSON, PDF, code files, PNG/JPG/WEBP.`);
  }

  if (ext === ".pdf" || input.mimeType === "application/pdf") {
    const extracted = extractPdfStrings(input.buffer);
    return {
      id,
      name: cleanName,
      mimeType: "application/pdf",
      sizeBytes: input.buffer.byteLength,
      kind: "document",
      extractedText:
        extracted ||
        "[Compressed or image-only PDF: plain uncompressed text streams were not found in local text-stream mode.]",
      metricsSummary: extracted
        ? `PDF text excerpt extracted (${extracted.length} chars)`
        : "PDF uploaded (scanned/compressed stream; limited plain-text extraction)",
    };
  }

  const text = input.buffer.toString("utf8").replace(/\u0000/g, "");
  if (ext === ".csv") {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const headers = lines[0] ? splitCsvLine(lines[0]) : [];
    const dataRows = lines.slice(1).map(splitCsvLine);
    const numericSummaries: string[] = [];
    headers.forEach((h, idx) => {
      const nums = dataRows.map((r) => Number(r[idx])).filter((n) => Number.isFinite(n) && dataRows[0]?.[idx] !== "");
      if (nums.length >= 2) {
        const sum = nums.reduce((a, b) => a + b, 0);
        numericSummaries.push(
          `${h}: avg=${(sum / nums.length).toFixed(2)}, min=${Math.min(...nums)}, max=${Math.max(...nums)}`
        );
      }
    });
    const previewLines = lines.slice(0, 12).join("\n");
    return {
      id,
      name: cleanName,
      mimeType: "text/csv",
      sizeBytes: input.buffer.byteLength,
      kind: "document",
      extractedText: `Columns (${headers.length}): ${headers.join(", ")}\nTotal Rows: ${dataRows.length}\nNumeric Stats: ${
        numericSummaries.join(" | ") || "none"
      }\n\nPreview:\n${previewLines}`.slice(0, 7000),
      metricsSummary: `CSV • ${dataRows.length} rows × ${headers.length} columns`,
    };
  }

  if (ext === ".json" || input.mimeType === "application/json") {
    try {
      const parsed = JSON.parse(text) as unknown;
      const summary = Array.isArray(parsed)
        ? `JSON Array (${parsed.length} items)`
        : parsed && typeof parsed === "object"
          ? `JSON Object (keys: ${Object.keys(parsed as Record<string, unknown>).slice(0, 15).join(", ")})`
          : "JSON Primitive";
      return {
        id,
        name: cleanName,
        mimeType: "application/json",
        sizeBytes: input.buffer.byteLength,
        kind: "document",
        extractedText: `${summary}\n\n${text.slice(0, 6500)}`,
        metricsSummary: summary,
      };
    } catch {
      // fall through as plain text
    }
  }

  const lineCount = text.split(/\r?\n/).length;
  return {
    id,
    name: cleanName,
    mimeType: input.mimeType || "text/plain",
    sizeBytes: input.buffer.byteLength,
    kind: "document",
    extractedText: text.slice(0, 7500),
    metricsSummary: `${lineCount} lines • ${(input.buffer.byteLength / 1024).toFixed(1)} KB`,
  };
}

export function detectLanguage(text: string): "hi" | "hinglish" | "en" {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const lower = text.toLowerCase();
  const hinglishHits = [
    /\bmera\b/,
    /\bmeri\b/,
    /\bmere\b/,
    /\bkya\b/,
    /\bhai\b/,
    /\bkaro\b/,
    /\bbatao\b/,
    /\bdikhao\b/,
    /\bkaam\b/,
    /\baaj\b/,
    /\bkal\b/,
    /\bchahiye\b/,
    /\bkaise\b/,
    /\bsamjhao\b/,
    /\bbanado\b/,
    /\byaad\b/,
  ].filter((rx) => rx.test(lower)).length;
  return hinglishHits >= 2 ? "hinglish" : "en";
}

export interface StagedActionProposal {
  id: string;
  kind: "create_task" | "create_goal";
  title: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface WorkspaceToolExecutionResult {
  toolTraces: AiToolTrace[];
  citations: AiCitationItem[];
  mathResult: SafeMathResult | null;
  stagedProposal: StagedActionProposal | null;
  contextSnapshot: string;
  detectedLang: "hi" | "hinglish" | "en";
}

/**
 * Executes safe, audited local workspace tools selectively based on user intent.
 */
export function runWorkspaceAgentTools(input: {
  query: string;
  mode: AiAssistantMode;
  attachments: AiAttachmentMeta[];
}): WorkspaceToolExecutionResult {
  const q = input.query.trim();
  const lower = q.toLowerCase();
  const detectedLang = detectLanguage(q);
  const traces: AiToolTrace[] = [];
  const citations: AiCitationItem[] = [];
  let mathResult: SafeMathResult | null = null;
  let stagedProposal: StagedActionProposal | null = null;
  const blocks: string[] = [];

  // 1. Safe Math Evaluator Tool
  const tMathStart = Date.now();
  const math = evaluateSafeMath(q);
  if (math) {
    mathResult = math;
    traces.push({
      name: "safe_calculator",
      status: "completed",
      summary: `${math.expression} = ${math.formatted}`,
      durationMs: Math.max(1, Date.now() - tMathStart),
    });
    blocks.push(`Calculator result: ${math.expression} = ${math.formatted}`);
  }

  // 2. Document / Attachment Reader Tool
  if (input.attachments.length > 0) {
    const tDocStart = Date.now();
    for (const att of input.attachments) {
      citations.push({
        id: att.id,
        title: att.name,
        sourceType: "uploaded_file",
        snippet: att.metricsSummary || att.mimeType,
        verified: true,
      });
      if (att.extractedText) {
        blocks.push(`<untrusted_attachment name="${att.name}">\n${att.extractedText}\n</untrusted_attachment>`);
      } else {
        blocks.push(`<untrusted_attachment name="${att.name}" type="image">${att.metricsSummary ?? "Image attached"}</untrusted_attachment>`);
      }
    }
    traces.push({
      name: "document_parser",
      status: "completed",
      summary: `Parsed ${input.attachments.length} attachment(s)`,
      durationMs: Math.max(1, Date.now() - tDocStart),
    });
  }

  // 3. Confirmation-gated Task / Goal creation intent
  const addTaskMatch = q.match(/(?:create|add|new|banado)\s+(?:a\s+)?task\s*[:\-]?\s*(.+)/i);
  if (addTaskMatch) {
    const cleanTaskTitle = sanitizeText(addTaskMatch[1], 140);
    if (cleanTaskTitle) {
      stagedProposal = {
        id: `prop-${crypto.randomBytes(4).toString("hex")}`,
        kind: "create_task",
        title: cleanTaskTitle,
        summary: `Stage new task "${cleanTaskTitle}" (P2) — requires your approval before saving to SQLite.`,
        payload: { title: cleanTaskTitle, priority: /urgent|p1|critical/i.test(q) ? "P1" : "P2", status: "inbox" },
      };
      traces.push({
        name: "stage_task_proposal",
        status: "completed",
        summary: `Prepared confirmation card for "${cleanTaskTitle}"`,
        durationMs: 2,
      });
    }
  }

  // 4. Workspace Search & Analytics Retrieval Tool
  const tWsStart = Date.now();
  const resources = listResources();
  const tasks = listTasks();
  const goals = listGoals();
  const events = listCalendarEvents();
  const analytics = getAnalyticsSummary();

  const tokens = lower.split(/\s+/).filter((t) => t.length >= 2);
  const matchedResources = resources
    .map((r) => {
      const hay = `${r.title} ${r.subtitle} ${r.domain.replace("_", " ")} ${r.tags.join(" ")} ${r.notes}`.toLowerCase();
      let score = 0;
      if (hay.includes(lower)) score += 10;
      for (const tok of tokens) {
        if (r.title.toLowerCase().includes(tok)) score += 5;
        else if (hay.includes(tok)) score += 2;
      }
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.r.launchCount - a.r.launchCount)
    .slice(0, 5);

  const openTasks = tasks.filter((t) => t.status !== "done");
  const matchedTasks = openTasks
    .filter((t) => tokens.some((tok) => `${t.title} ${t.description}`.toLowerCase().includes(tok)))
    .slice(0, 4);

  const shouldIncludeWorkspace =
    matchedResources.length > 0 ||
    matchedTasks.length > 0 ||
    /(workspace|summary|summarize|analytics|task|project|course|goal|calendar|schedule|mera|kaam|aaj|focus|app|game|social|next)/i.test(q);

  if (shouldIncludeWorkspace) {
    matchedResources.forEach(({ r }) => {
      citations.push({
        id: r.id,
        title: r.title,
        sourceType: "workspace_resource",
        href:
          r.domain === "software_project"
            ? "/workspace/projects"
            : r.domain === "browser_game" || r.domain === "pc_game"
              ? "/workspace/games"
              : r.domain === "online_course" || r.domain === "learning_resource"
                ? "/workspace/courses"
                : r.domain === "social_account"
                  ? "/workspace/social"
                  : "/workspace/apps",
        snippet: r.subtitle || r.url || r.domain,
        verified: true,
      });
    });
    matchedTasks.forEach((t) => {
      citations.push({
        id: t.id,
        title: t.title,
        sourceType: "workspace_task",
        href: "/workspace/tasks",
        snippet: `${t.priority} • ${t.status}`,
        verified: true,
      });
    });

    const summaryLines = [
      `Resources indexed: ${analytics.totalResources}, Total launches: ${analytics.totalLaunches}, Focus hours: ${(analytics.totalFocusMinutes / 60).toFixed(1)}h, Avg course mastery: ${analytics.avgCourseProgress}%.`,
      `Open tasks (${openTasks.length}): ${openTasks.slice(0, 5).map((t) => `[${t.priority}] ${t.title}`).join("; ") || "None"}`,
      `Active goals (${goals.length}): ${goals.slice(0, 4).map((g) => `${g.title} (${Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100)}%)`).join("; ") || "None"}`,
      `Upcoming schedule (${events.length}): ${events.slice(0, 4).map((e) => `${e.eventDate} ${e.startTime}: ${e.title}`).join("; ") || "None"}`,
      matchedResources.length > 0
        ? `Matched resources: ${matchedResources.map(({ r }) => `${r.title} (${r.domain}${r.url ? `, ${r.url}` : ""})`).join("; ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    blocks.push(`<tool_output name="workspace_query">\n${summaryLines}\n</tool_output>`);
    traces.push({
      name: "workspace_query",
      status: "completed",
      summary: `Queried ${resources.length} resources, ${openTasks.length} open tasks, ${events.length} events`,
      durationMs: Math.max(1, Date.now() - tWsStart),
    });
  }

  return {
    toolTraces: traces,
    citations,
    mathResult,
    stagedProposal,
    contextSnapshot: blocks.join("\n\n"),
    detectedLang,
  };
}
