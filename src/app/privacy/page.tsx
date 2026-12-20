import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy",
  description: "How AI Ka Istemaal (AKI) stores, encrypts, processes, and deletes personal workspace data.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-[var(--text-primary)]">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
      </Link>

      <div className="mt-6 flex items-center gap-2.5">
        <ShieldCheck className="h-6 w-6 text-[var(--accent-primary)]" />
        <h1 className="type-page">Privacy Policy</h1>
      </div>
      <p className="mt-2 text-xs font-mono-tech text-[var(--text-muted)]">
        Effective Date: December 2026 • AI Ka Istemaal (AKI)
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">1. Data We Store Locally</h2>
          <p>
            AKI stores only the resources, software projects, tasks, goals, calendar events, notes, chat conversations,
            and account credentials you explicitly enter into the workspace. All records are stored in your local SQLite
            database (<code className="font-mono-tech text-xs">data/aki.db</code>).
          </p>
        </section>

        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">2. Encryption &amp; Security</h2>
          <p>
            Master Vault entries are encrypted at rest with <strong className="text-[var(--text-primary)]">AES-256-GCM</strong>{" "}
            and <strong className="text-[var(--text-primary)]">scrypt</strong> key derivation. Account passwords are hashed
            with salted scrypt, sessions use signed <code className="font-mono-tech text-xs">HttpOnly</code> cookies, and
            API keys are salted SHA-256 hashes.
          </p>
        </section>

        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">3. AI Processing &amp; Zero External Telemetry</h2>
          <p>
            AKI&apos;s built-in AI Engine runs locally without sending your workspace data or uploaded files to third-party
            advertising pixels or analytics brokers. You can inspect, disable, or wipe AI memory anytime in{" "}
            <Link href="/workspace/ai" className="text-[var(--accent-primary)] hover:underline">AI Studio</Link>.
          </p>
        </section>

        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">4. Retention &amp; Account Deletion</h2>
          <p>
            Data remains only until you delete it. Signed-in users can permanently delete their account and associated
            personal AI records directly from{" "}
            <Link href="/workspace/account" className="text-[var(--accent-primary)] hover:underline">
              Account &amp; Sessions
            </Link>
            . For security disclosures or privacy inquiries, see{" "}
            <a href="/.well-known/security.txt" className="text-[var(--accent-primary)] hover:underline">
              security.txt
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
