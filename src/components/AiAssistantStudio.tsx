"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Bot,
  BrainCircuit,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  Menu,
  Mic,
  MicOff,
  Paperclip,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { AkiLogo } from "./AkiLogo";
import { AiMarkdownMessage } from "./AiMarkdownMessage";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button } from "./ui/primitives";
import type {
  AiAssistantMode,
  AiAttachmentMeta,
  AiConversationRecord,
  AiMemoryRecord,
  AiMessageRecord,
  AiPreferencesRecord,
  AiUsageSummary,
} from "@/lib/ai-store";
import type { ModelCatalogEntry, ProviderId } from "@/lib/ai-providers";
import type { StagedActionProposal } from "@/lib/ai-tools";
import { MOTION_EASE } from "@/lib/motion";

interface ProviderSummaryItem {
  provider: ProviderId;
  label: string;
  configured: boolean;
  envVarHint: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MODE_OPTIONS: Array<{ id: AiAssistantMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "assistant", label: "Assistant", icon: Bot },
  { id: "coding", label: "Coding", icon: Code2 },
  { id: "research", label: "Research", icon: BookOpen },
  { id: "files", label: "Files & Data", icon: FileText },
];

const STARTER_PROMPTS = [
  {
    title: "Workspace Intelligence",
    prompt: "Summarize my active projects, open priority tasks, and upcoming calendar schedule.",
  },
  {
    title: "Bilingual Hinglish Help",
    prompt: "Mere active tasks aur courses ka status batao, aur focus timer suggestion do.",
  },
  {
    title: "Safe Math & Budgeting",
    prompt: "Calculate 18% of (24500 + 8900) and explain the breakdown.",
  },
  {
    title: "Confirmation-Gated Agent",
    prompt: "Create task: Audit Next.js production bundle & API rate limits",
  },
];

export function AiAssistantStudio() {
  const { notify, refreshAll } = useWorkspace();

  const [loadingInit, setLoadingInit] = useState(true);
  const [models, setModels] = useState<ModelCatalogEntry[]>([]);
  const [providers, setProviders] = useState<ProviderSummaryItem[]>([]);
  const [preferences, setPreferences] = useState<AiPreferencesRecord | null>(null);
  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [conversations, setConversations] = useState<AiConversationRecord[]>([]);
  const [activeConv, setActiveConv] = useState<AiConversationRecord | null>(null);
  const [messages, setMessages] = useState<AiMessageRecord[]>([]);
  const [memories, setMemories] = useState<AiMemoryRecord[]>([]);

  const [mode, setMode] = useState<AiAssistantMode>("assistant");
  const [selectedModel, setSelectedModel] = useState("aki-local-core");
  const [convSearch, setConvSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, []);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  // Composer & attachments
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<AiAttachmentMeta[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [streamTools, setStreamTools] = useState<AiMessageRecord["toolCalls"]>([]);
  const [streamProposal, setStreamProposal] = useState<StagedActionProposal | null>(null);
  const [approvedProposals, setApprovedProposals] = useState<Record<string, boolean>>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  // Voice Input & Output
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Memory add form
  const [newMemLabel, setNewMemLabel] = useState("");
  const [newMemContent, setNewMemContent] = useState("");
  const [newMemLayer, setNewMemLayer] = useState<"long" | "contextual" | "short">("long");

  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadStudioState = useCallback(async (convId?: string, queryStr?: string, archived?: boolean) => {
    try {
      const params = new URLSearchParams();
      if (convId) params.set("conversationId", convId);
      if (queryStr) params.set("q", queryStr);
      if (archived) params.set("archived", "true");

      const [chatRes, memRes] = await Promise.all([
        fetch(`/api/ai/chat?${params.toString()}`),
        fetch("/api/ai/memory"),
      ]);
      if (chatRes.ok) {
        const data = (await chatRes.json()) as {
          models: ModelCatalogEntry[];
          providers: ProviderSummaryItem[];
          preferences: AiPreferencesRecord;
          usage: AiUsageSummary;
          conversations: AiConversationRecord[];
          activeConversation: AiConversationRecord | null;
          messages: AiMessageRecord[];
        };
        setModels(data.models);
        setProviders(data.providers);
        setPreferences(data.preferences);
        setUsage(data.usage);
        setConversations(data.conversations);
        setActiveConv(data.activeConversation);
        setMessages(data.messages);
        if (data.activeConversation) {
          setMode(data.activeConversation.mode);
          setSelectedModel(data.activeConversation.modelId || data.preferences.defaultModel || "aki-local-core");
        } else if (data.preferences?.defaultModel) {
          setSelectedModel(data.preferences.defaultModel);
        }
      }
      if (memRes.ok) {
        const mData = (await memRes.json()) as { memories: AiMemoryRecord[] };
        setMemories(mData.memories);
      }
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    void loadStudioState();
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [loadStudioState]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, streamText]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(180, Math.max(44, el.scrollHeight))}px`;
  }, [input]);

  const activeModelMeta = useMemo(
    () => models.find((m) => m.id === selectedModel) ?? models[0],
    [models, selectedModel]
  );

  const handleNewChat = async () => {
    const res = await fetch("/api/ai/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New Conversation", mode, modelId: selectedModel }),
    });
    if (res.ok) {
      const { conversation } = (await res.json()) as { conversation: AiConversationRecord };
      setStreamProposal(null);
      await loadStudioState(conversation.id, convSearch, showArchived);
    }
  };

  const handleSelectConversation = async (id: string) => {
    setStreamProposal(null);
    setErrorBanner(null);
    await loadStudioState(id, convSearch, showArchived);
  };

  const handleRenameConversation = async (id: string) => {
    if (!renameText.trim()) {
      setRenamingId(null);
      return;
    }
    await fetch("/api/ai/conversations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, title: renameText.trim() }),
    });
    setRenamingId(null);
    await loadStudioState(activeConv?.id, convSearch, showArchived);
  };

  const handleTogglePinConv = async (conv: AiConversationRecord) => {
    await fetch("/api/ai/conversations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: conv.id, pinned: !conv.pinned }),
    });
    await loadStudioState(activeConv?.id, convSearch, showArchived);
  };

  const handleToggleArchiveConv = async (conv: AiConversationRecord) => {
    await fetch("/api/ai/conversations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: conv.id, archived: !conv.archived }),
    });
    await loadStudioState(undefined, convSearch, showArchived);
  };

  const handleDeleteConv = async (id: string) => {
    await fetch(`/api/ai/conversations?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadStudioState(activeConv?.id === id ? undefined : activeConv?.id, convSearch, showArchived);
    notify("Conversation deleted");
  };

  const speakText = (msgId: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceError("Speech output (Web SpeechSynthesis) is unavailable in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    if (speakingMsgId === msgId) {
      setSpeakingMsgId(null);
      return;
    }
    const clean = text.replace(/```[\s\S]*?```/g, "Code block omitted.").replace(/[#*`_>|]/g, " ").trim();
    const utter = new SpeechSynthesisUtterance(clean.slice(0, 1200));
    utter.lang = preferences?.voiceLang ?? "en-IN";
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    setVoiceError(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError("Voice input requires Chromium/Edge Web SpeechRecognition support.");
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = preferences?.voiceLang ?? "en-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const transcript = Array.from(ev.results)
          .map((r) => r[0]?.transcript ?? "")
          .join(" ");
        setInput(transcript);
      };
      rec.onerror = (ev) => {
        setListening(false);
        setVoiceError(
          ev.error === "not-allowed"
            ? "Microphone permission was denied. Allow mic access in browser settings."
            : `Speech recognition error: ${ev.error ?? "unknown"}`
        );
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setVoiceError("Unable to initialize microphone recognition.");
      setListening(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setErrorBanner(null);
    try {
      const nextAtts: AiAttachmentMeta[] = [];
      for (const file of Array.from(fileList).slice(0, 4)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/ai/upload", { method: "POST", body: fd });
        const payload = (await res.json()) as { attachment?: AiAttachmentMeta; error?: string };
        if (!res.ok || !payload.attachment) {
          throw new Error(payload.error || `Failed to upload ${file.name}`);
        }
        nextAtts.push(payload.attachment);
      }
      setAttachments((prev) => [...prev, ...nextAtts].slice(0, 4));
      notify(`Attached ${nextAtts.length} file(s)`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const sendPrompt = async (promptText: string, opts?: { regenerate?: boolean }) => {
    const trimmed = promptText.trim();
    if (!trimmed && attachments.length === 0) return;
    if (streaming) return;

    setErrorBanner(null);
    setStreaming(true);
    setStreamText("");
    setStreamTools([]);
    setStreamProposal(null);

    const pendingAttachments = [...attachments];
    if (!opts?.regenerate) {
      setInput("");
      setAttachments([]);
      const optimisticUser: AiMessageRecord = {
        id: `temp-u-${Date.now()}`,
        conversationId: activeConv?.id ?? "pending",
        ownerKey: "local-owner",
        role: "user",
        content: trimmed || `[Uploaded ${pendingAttachments.length} attachment(s)]`,
        modelId: selectedModel,
        provider: "",
        toolCalls: [],
        attachments: pendingAttachments,
        citations: [],
        feedback: null,
        tokensIn: 0,
        tokensOut: 0,
        costUsd: 0,
        latencyMs: 0,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUser]);
    }

    const controller = new AbortController();
    abortRef.current = controller;
    let resolvedConvId = activeConv?.id;

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: activeConv?.id,
          query: trimmed,
          mode,
          modelId: selectedModel,
          attachments: pendingAttachments,
          regenerate: Boolean(opts?.regenerate),
        }),
      });

      if (!res.ok || !res.body) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || `AI request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const eventMatch = frame.match(/^event:\s*(.+)$/m);
          const dataMatch = frame.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;
          const evName = eventMatch[1].trim();
          const data = JSON.parse(dataMatch[1]) as Record<string, unknown>;

          if (evName === "meta") {
            resolvedConvId = String(data.conversationId ?? resolvedConvId ?? "");
            setStreamTools((data.tools as AiMessageRecord["toolCalls"]) ?? []);
            if (data.proposal) setStreamProposal(data.proposal as StagedActionProposal);
          } else if (evName === "token") {
            const delta = String(data.delta ?? "");
            accumulatedText += delta;
            setStreamText(accumulatedText);
          } else if (evName === "done") {
            const savedMsg = data.message as AiMessageRecord | undefined;
            if (data.usage) setUsage(data.usage as AiUsageSummary);
            if (savedMsg && preferences?.voiceEnabled && listening) {
              speakText(savedMsg.id, savedMsg.content);
            }
          } else if (evName === "error") {
            throw new Error(String(data.error ?? "Streaming error"));
          }
        }
      }

      await loadStudioState(resolvedConvId, convSearch, showArchived);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        notify("Generation stopped");
        await loadStudioState(resolvedConvId, convSearch, showArchived);
      } else {
        setErrorBanner(err instanceof Error ? err.message : "Failed to generate AI response.");
      }
    } finally {
      setStreaming(false);
      setStreamText("");
      abortRef.current = null;
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleRegenerateLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    void sendPrompt(lastUser.content, { regenerate: true });
  };

  const handleApproveProposal = async (prop: StagedActionProposal) => {
    const res = await fetch("/api/ai/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "approve_proposal",
        title: prop.payload.title,
        priority: prop.payload.priority,
      }),
    });
    if (res.ok) {
      setApprovedProposals((prev) => ({ ...prev, [prop.id]: true }));
      await refreshAll();
      notify(`Created task "${prop.title}"`);
    }
  };

  const handleFeedback = async (msgId: string, fb: "up" | "down") => {
    await fetch("/api/ai/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "feedback", messageId: msgId, feedback: fb }),
    });
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: fb } : m)));
  };

  const handleUpdatePrefs = async (patch: Partial<AiPreferencesRecord>) => {
    const res = await fetch("/api/ai/memory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "preferences", ...patch }),
    });
    if (res.ok) {
      const data = (await res.json()) as { preferences: AiPreferencesRecord };
      setPreferences(data.preferences);
      notify("AI preferences updated");
    } else {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      setErrorBanner(err.error ?? "Failed to update preferences");
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemContent.trim()) return;
    const res = await fetch("/api/ai/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        layer: newMemLayer,
        label: newMemLabel.trim() || "Saved Preference",
        content: newMemContent.trim(),
      }),
    });
    const data = (await res.json()) as { memory?: AiMemoryRecord; error?: string };
    if (!res.ok) {
      setErrorBanner(data.error ?? "Could not save memory");
      return;
    }
    setNewMemLabel("");
    setNewMemContent("");
    if (data.memory) setMemories((prev) => [data.memory!, ...prev.filter((m) => m.id !== data.memory!.id)]);
    notify("Memory saved securely");
  };

  const handleToggleMemoryItem = async (mem: AiMemoryRecord) => {
    const res = await fetch("/api/ai/memory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: mem.id, enabled: !mem.enabled }),
    });
    if (res.ok) {
      const { memory } = (await res.json()) as { memory: AiMemoryRecord };
      setMemories((prev) => prev.map((m) => (m.id === mem.id ? memory : m)));
    }
  };

  const handleDeleteMemoryItem = async (id: string) => {
    await fetch(`/api/ai/memory?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Subtle Ambient Top Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-45"
        style={{
          background:
            "radial-gradient(ellipse 65% 75% at 50% -20%, rgba(168,85,247,0.28), rgba(230,211,184,0.08) 55%, transparent 80%)",
        }}
      />

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Collapsible Conversations Sidebar (Full Height, Single-Window Agent Layout) */}
      {sidebarOpen && (
        <aside className="fixed inset-y-0 left-0 z-40 flex h-full w-[268px] shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 p-3 backdrop-blur-xl lg:static lg:z-10">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <Link href="/" className="focus:outline-none">
              <AkiLogo variant="primary" size={28} showTagline={false} />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close conversations sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Button
            size="sm"
            className="aki-liquid-btn w-full rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] font-semibold"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => void handleNewChat()}
          >
            New Chat
          </Button>

          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              value={convSearch}
              onChange={(e) => {
                const val = e.target.value;
                setConvSearch(val);
                void loadStudioState(activeConv?.id, val, showArchived);
              }}
              placeholder="Search chats..."
              aria-label="Search conversations"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-[var(--text-muted)]">
            <span>{conversations.length} chats</span>
            <button
              type="button"
              onClick={() => {
                const next = !showArchived;
                setShowArchived(next);
                void loadStudioState(activeConv?.id, convSearch, next);
              }}
              className="hover:text-[var(--accent-primary)] cursor-pointer"
            >
              {showArchived ? "Hide Archived" : "Show Archived"}
            </button>
          </div>

          <div className="mt-2 flex-1 space-y-1 overflow-y-auto pr-0.5">
            {conversations.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No conversations yet. Start typing below!
              </p>
            ) : (
              conversations.map((conv) => {
                const active = activeConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={`group rounded-xl border px-2.5 py-2 transition-colors ${
                      active
                        ? "border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/14"
                        : "border-transparent hover:bg-white/[0.04]"
                    }`}
                  >
                    {renamingId === conv.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleRenameConversation(conv.id);
                        }}
                        className="flex gap-1"
                      >
                        <input
                          autoFocus
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="w-full rounded bg-[var(--bg-primary)] px-2 py-0.5 text-xs text-[var(--text-primary)] outline-none"
                        />
                        <button type="submit" className="text-[var(--accent-cyan)] cursor-pointer">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void handleSelectConversation(conv.id);
                            if (window.innerWidth < 1024) setSidebarOpen(false);
                          }}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 truncate text-xs font-medium text-[var(--text-primary)]">
                            {conv.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-[var(--accent-primary)]" />}
                            <span className="truncate">{conv.title}</span>
                          </div>
                          <div className="mt-0.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                            {conv.mode} • {new Date(conv.updatedAt).toLocaleDateString()}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5 opacity-70 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(conv.id);
                              setRenameText(conv.title);
                            }}
                            title="Rename"
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePinConv(conv)}
                            title="Pin"
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                          >
                            <Pin className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleArchiveConv(conv)}
                            title={conv.archived ? "Unarchive" : "Archive"}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Archive className="h-3 w-3" />
                          </button>
                          <a
                            href={`/api/ai/conversations?exportId=${encodeURIComponent(conv.id)}`}
                            title="Export JSON"
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-cyan)]"
                          >
                            <Download className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleDeleteConv(conv.id)}
                            title="Delete"
                            className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-2 space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
            {usage && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                <div className="flex justify-between">
                  <span>Daily Quota</span>
                  <span className="text-[var(--accent-cyan)]">
                    {usage.dailyRequests}/{usage.dailyLimit}
                  </span>
                </div>
                <div className="mt-0.5 flex justify-between">
                  <span>Tokens Logged</span>
                  <span>{(usage.totalTokensIn + usage.totalTokensOut).toLocaleString()}</span>
                </div>
              </div>
            )}
            <Link
              href="/workspace"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/45 hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Workspace
            </Link>
          </div>
        </aside>
      )}

      {/* Main Single-Window Center Agent Stage */}
      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact 52px Agent Header Bar */}
        <header className="flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/65 px-3 backdrop-blur-xl sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open conversations sidebar"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}

            {/* Model Selector Dropdown */}
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5">
              <BrainCircuit className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
              <select
                aria-label="Select AI model"
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  void handleUpdatePrefs({ defaultModel: e.target.value });
                }}
                className="max-w-[140px] bg-transparent text-xs font-semibold text-[var(--text-primary)] outline-none cursor-pointer sm:max-w-none"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[var(--bg-primary)] text-[var(--text-primary)]">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Compact Mode Tabs */}
            <div className="hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-0.5 md:flex" role="tablist" aria-label="AI Studio Modes">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(opt.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 font-mono-tech text-[10px] text-emerald-400 xl:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {activeModelMeta?.providerLabel ?? "AKI Native Engine"} • Zero-Key
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen((d) => !d)}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]/45 cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
              <span className="hidden sm:inline">Memory ({memories.filter((m) => m.enabled).length})</span>
            </button>
            <Link
              href="/workspace"
              className="hidden h-8 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              Hub
            </Link>
          </div>
        </header>

        {/* Scrollable Centered Conversation Stream */}
        <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center">
            {loadingInit ? (
              <div className="py-12 text-center text-xs text-[var(--text-secondary)]">Loading AI Studio context...</div>
            ) : messages.length === 0 && !streamText ? (
              <div className="my-auto py-4 text-center">
                <div className="mb-3 flex justify-center">
                  <AkiLogo variant="compact" size={44} />
                </div>
                <h1 className="font-heading text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-3xl">
                  What can I help you with?
                </h1>
                <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)]">
                  Chat in English, Hindi, or Hinglish. Attach files or images, use Voice input, run safe calculations, or
                  orchestrate your workspace with zero external API keys.
                </p>

                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {providers.map((p) => (
                    <span
                      key={p.provider}
                      className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-tech text-[10px] text-emerald-400"
                    >
                      {p.label}: <strong>Ready</strong>
                    </span>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2 text-left sm:grid-cols-2">
                  {STARTER_PROMPTS.map((sp) => (
                    <button
                      key={sp.title}
                      type="button"
                      onClick={() => void sendPrompt(sp.prompt)}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3 transition-all hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/50 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[var(--accent-primary)]">{sp.title}</div>
                      <div className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-secondary)]">{sp.prompt}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mb-auto space-y-4 py-2">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div key={msg.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                      <div
                        className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[84%] ${
                          isUser
                            ? "bg-gradient-to-br from-[#7C3AED]/28 to-[#A855F7]/20 border border-[var(--accent-primary)]/35 text-[var(--text-primary)]"
                            : "border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--text-primary)]"
                        }`}
                      >
                        {msg.attachments.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-1.5">
                            {msg.attachments.map((att) => (
                              <span
                                key={att.id}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--accent-cyan)]"
                              >
                                {att.kind === "image" ? <ImageIcon className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                                {att.name}
                              </span>
                            ))}
                          </div>
                        )}

                        {!isUser && msg.toolCalls.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-1.5">
                            {msg.toolCalls.map((t, idx) => (
                              <span
                                key={`${t.name}-${idx}`}
                                title={t.summary}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--accent-lavender)]"
                              >
                                <Wrench className="h-2.5 w-2.5" />
                                {t.name} ({t.durationMs}ms)
                              </span>
                            ))}
                          </div>
                        )}

                        {isUser ? (
                          <div className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</div>
                        ) : (
                          <AiMarkdownMessage content={msg.content} />
                        )}

                        {!isUser && msg.citations.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                            {msg.citations.slice(0, 6).map((c) =>
                              c.href ? (
                                <Link
                                  key={`${c.id}-${c.title}`}
                                  href={c.href}
                                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--accent-cyan)] hover:border-[var(--accent-primary)]/45"
                                >
                                  {c.title} →
                                </Link>
                              ) : (
                                <span
                                  key={`${c.id}-${c.title}`}
                                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]"
                                >
                                  {c.title}
                                </span>
                              )
                            )}
                          </div>
                        )}
                      </div>

                      {!isUser && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 px-1 text-[11px] text-[var(--text-muted)]">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(msg.content);
                              setCopiedMsgId(msg.id);
                              window.setTimeout(() => setCopiedMsgId(null), 1500);
                            }}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            {copiedMsgId === msg.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                            {copiedMsgId === msg.id ? "Copied" : "Copy"}
                          </button>
                          <button
                            type="button"
                            onClick={() => speakText(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 hover:text-[var(--accent-cyan)] cursor-pointer"
                          >
                            {speakingMsgId === msg.id ? <VolumeX className="h-3 w-3 text-rose-400" /> : <Volume2 className="h-3 w-3" />}
                            {speakingMsgId === msg.id ? "Stop" : "Listen"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleFeedback(msg.id, "up")}
                            aria-label="Helpful response"
                            className={`p-0.5 cursor-pointer ${msg.feedback === "up" ? "text-emerald-400" : "hover:text-[var(--text-primary)]"}`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleFeedback(msg.id, "down")}
                            aria-label="Unhelpful response"
                            className={`p-0.5 cursor-pointer ${msg.feedback === "down" ? "text-rose-400" : "hover:text-[var(--text-primary)]"}`}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </button>
                          <span className="font-mono-tech text-[10px]">
                            {msg.modelId || "aki-local-core"} • {msg.tokensIn + msg.tokensOut} tok • {msg.latencyMs}ms
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}

                {streaming && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[92%] rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] px-4 py-3 sm:max-w-[84%]">
                      {streamTools.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {streamTools.map((t, idx) => (
                            <span
                              key={`${t.name}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--accent-primary)]"
                            >
                              <Wrench className="h-2.5 w-2.5 animate-spin" />
                              {t.name}
                            </span>
                          ))}
                        </div>
                      )}
                      <AiMarkdownMessage content={streamText || "Thinking and grounding workspace context..."} />
                    </div>
                  </div>
                )}

                {streamProposal && (
                  <div className="rounded-xl border border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/10 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent-cyan)]">
                          Confirmation Gate Required
                        </div>
                        <div className="text-sm font-semibold text-[var(--text-primary)]">{streamProposal.title}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{streamProposal.summary}</div>
                      </div>
                      {approvedProposals[streamProposal.id] ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Created
                        </span>
                      ) : (
                        <Button size="sm" onClick={() => void handleApproveProposal(streamProposal)}>
                          Approve &amp; Create Task
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {errorBanner && (
              <div role="alert" className="mt-2 rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2 text-xs text-rose-300">
                {errorBanner}
              </div>
            )}
            {voiceError && (
              <div role="alert" className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-4 py-2 text-xs text-amber-300">
                {voiceError}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        </div>

        {/* Always-Visible Docked Floating Agent Prompt Box (ChatGPT / Claude / Gemini Style) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleUploadFiles(e.dataTransfer.files);
          }}
          className="shrink-0 px-3 pb-3 pt-1 sm:px-6 sm:pb-4"
        >
          <div
            className={`aki-glass-panel mx-auto max-w-3xl rounded-[24px] p-2.5 transition-all ${
              dragOver ? "ring-2 ring-[var(--accent-primary)]" : ""
            }`}
          >
            {attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5 px-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs"
                  >
                    {att.kind === "image" && att.previewDataUrl ? (
                      <img src={att.previewDataUrl} alt={att.name} className="h-5 w-5 rounded object-cover" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    )}
                    <span className="max-w-[140px] truncate text-[var(--text-primary)]">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                      aria-label={`Remove ${att.name}`}
                      className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendPrompt(input);
                }
              }}
              rows={1}
              placeholder="Message AKI AI in English, Hindi, or Hinglish..."
              aria-label="AI Studio prompt composer"
              className="max-h-40 min-h-[42px] w-full resize-none bg-transparent px-3 pt-1.5 pb-1 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
            />

            <div className="mt-1 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".txt,.md,.csv,.json,.pdf,.ts,.tsx,.js,.py,.sql,image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUploadFiles(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  title="Attach file or image (max 4 MB)"
                  aria-label="Attach file or image"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/45 hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  title={listening ? "Stop voice input" : `Voice input (${preferences?.voiceLang ?? "en-IN"})`}
                  aria-label="Toggle voice input"
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer ${
                    listening
                      ? "border-rose-500/50 bg-rose-500/18 text-rose-400 animate-pulse"
                      : "border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/45 hover:text-[var(--text-primary)]"
                  }`}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>

                <span className="hidden pl-1 font-mono-tech text-[10px] text-[var(--text-muted)] sm:inline">
                  ~{Math.ceil(input.length / 4)} tok • Drop files here
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.some((m) => m.role === "user") && !streaming && (
                  <button
                    type="button"
                    onClick={handleRegenerateLast}
                    title="Regenerate last response"
                    aria-label="Regenerate last response"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}

                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStopStream}
                    aria-label="Stop generation"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-rose-500 px-3.5 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
                  >
                    <Square className="h-3 w-3" /> Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void sendPrompt(input)}
                    disabled={!input.trim() && attachments.length === 0}
                    aria-label="Send prompt"
                    className="aki-liquid-btn inline-flex h-8 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-3.5 text-xs font-semibold text-[#FAF5EE] shadow-md shadow-[#7C3AED]/30 transition-opacity disabled:opacity-40 cursor-pointer"
                  >
                    Send <Send className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Slide-Over Memory, Personalization & Usage Inspector */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="fixed inset-y-0 right-0 z-40 flex h-full w-[300px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 p-4 backdrop-blur-xl xl:static xl:z-10"
          >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-[var(--accent-primary)]" />
                  <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">Memory &amp; Preferences</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close inspector"
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {preferences && (
                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 cursor-pointer">
                    <span className="font-medium text-[var(--text-primary)]">Persistent AI Memory</span>
                    <input
                      type="checkbox"
                      checked={preferences.enabledMemory}
                      onChange={(e) => void handleUpdatePrefs({ enabledMemory: e.target.checked })}
                      className="h-4 w-4 accent-[#A855F7]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="mb-1 font-mono-tech text-[10px] text-[var(--text-muted)]">Language</div>
                      <select
                        value={preferences.preferredLanguage}
                        onChange={(e) =>
                          void handleUpdatePrefs({
                            preferredLanguage: e.target.value as AiPreferencesRecord["preferredLanguage"],
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                      >
                        <option value="auto">Auto (EN/HI/Hinglish)</option>
                        <option value="en">English</option>
                        <option value="hinglish">Hinglish</option>
                        <option value="hi">Hindi</option>
                      </select>
                    </div>
                    <div>
                      <div className="mb-1 font-mono-tech text-[10px] text-[var(--text-muted)]">Voice Locale</div>
                      <select
                        value={preferences.voiceLang}
                        onChange={(e) =>
                          void handleUpdatePrefs({
                            voiceLang: e.target.value as AiPreferencesRecord["voiceLang"],
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                      >
                        <option value="en-IN">English (India)</option>
                        <option value="en-US">English (US)</option>
                        <option value="hi-IN">Hindi (hi-IN)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="mb-1 font-mono-tech text-[10px] text-[var(--text-muted)]">Style</div>
                      <select
                        value={preferences.responseStyle}
                        onChange={(e) =>
                          void handleUpdatePrefs({
                            responseStyle: e.target.value as AiPreferencesRecord["responseStyle"],
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                      >
                        <option value="concise">Concise</option>
                        <option value="balanced">Balanced</option>
                        <option value="detailed">Detailed</option>
                        <option value="technical">Technical</option>
                      </select>
                    </div>
                    <div>
                      <div className="mb-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
                        Temp: {preferences.temperature.toFixed(1)}
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1.2}
                        step={0.1}
                        value={preferences.temperature}
                        onChange={(e) => void handleUpdatePrefs({ temperature: Number(e.target.value) })}
                        className="mt-1.5 w-full accent-[#A855F7]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Add Explicit Memory Form */}
              <form onSubmit={handleAddMemory} className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-[var(--accent-primary)]">Store Memory</span>
                  <select
                    value={newMemLayer}
                    onChange={(e) => setNewMemLayer(e.target.value as "long" | "contextual" | "short")}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]"
                  >
                    <option value="long">Long-Term</option>
                    <option value="contextual">Contextual</option>
                    <option value="short">Short-Term</option>
                  </select>
                </div>
                <input
                  value={newMemLabel}
                  onChange={(e) => setNewMemLabel(e.target.value)}
                  placeholder="Label (e.g. Coding Stack)"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
                <textarea
                  rows={2}
                  value={newMemContent}
                  onChange={(e) => setNewMemContent(e.target.value)}
                  placeholder="Remember preference or project fact (no secrets)..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
                <Button type="submit" size="sm" className="w-full">
                  Save Memory
                </Button>
              </form>

              {/* Saved Memories List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                    Stored Memories ({memories.length})
                  </span>
                  {memories.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/ai/memory?all=true", { method: "DELETE" });
                        setMemories([]);
                        notify("All AI memories cleared");
                      }}
                      className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {memories.map((mem) => (
                  <div
                    key={mem.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                        <Layers className="h-3 w-3 text-[var(--accent-cyan)]" />
                        {mem.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={mem.enabled}
                          onChange={() => void handleToggleMemoryItem(mem)}
                          title="Enable or disable this memory"
                          className="h-3.5 w-3.5 accent-[#A855F7]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleDeleteMemoryItem(mem.id)}
                          aria-label={`Delete ${mem.label}`}
                          className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">{mem.content}</p>
                    <span className="mt-1 inline-block font-mono-tech text-[9px] uppercase text-[var(--text-muted)]">
                      {mem.layer}
                    </span>
                  </div>
                ))}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
    </div>
  );
}
