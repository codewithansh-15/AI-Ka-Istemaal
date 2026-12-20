import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Terms of Service",
  description: "Terms of use for AI Ka Istemaal (AKI) Personal Digital Command Center.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-[var(--text-primary)]">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
      </Link>

      <div className="mt-6 flex items-center gap-2.5">
        <FileText className="h-6 w-6 text-[var(--accent-primary)]" />
        <h1 className="type-page">Terms of Service</h1>
      </div>
      <p className="mt-2 text-xs font-mono-tech text-[var(--text-muted)]">
        Last Updated: December 2026 • AI Ka Istemaal (AKI)
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">1. Personal Command Center Usage</h2>
          <p>
            AI Ka Istemaal (AKI) is provided to organize your personal links, projects, study tracks, tasks, and encrypted
            credentials. Only store resources and local paths you own or are authorized to manage.
          </p>
        </section>

        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">2. User Responsibility &amp; Vault Passphrase</h2>
          <p>
            Master Vault secrets are encrypted with your master passphrase and cannot be recovered if lost. Back up your
            workspace regularly and rotate secrets if you ever suspect exposure.
          </p>
        </section>

        <section className="aki-surface p-6 space-y-2">
          <h2 className="type-card">3. Contact &amp; Vulnerability Reporting</h2>
          <p>
            Security findings can be reported via{" "}
            <a href="/.well-known/security.txt" className="text-[var(--accent-primary)] hover:underline">
              /.well-known/security.txt
            </a>{" "}
            (or <code className="font-mono-tech text-xs">security@aikaistemaal.local</code>).
          </p>
        </section>
      </div>
    </main>
  );
}
