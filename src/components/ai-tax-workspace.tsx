"use client";

import { useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";

export function AiTaxWorkspace({
  title,
  subtitle,
  creditHint,
  contextHint,
  toolHint,
  promptTitle = "Try asking",
  promptNote = "Ask directly. The agent detects the tax area and asks follow-up questions only when details are missing.",
  contextPanelTitle = "Tax Context",
  contextPanelNote = "Add optional details to your draft. Leave out identifying information.",
  contextApplyLabel = "Apply context",
  contextFields = [
    ["Taxpayer type", "Sdn Bhd / Individual"],
    ["Year of assessment", "YA 2026"],
    ["Income / revenue", "RM 0.00"],
    ["Reliefs or deductions", "Add item"],
  ],
  prompts,
  children,
}: {
  title: string;
  subtitle: string;
  creditHint: string;
  contextHint: string;
  toolHint: string;
  promptTitle?: string;
  promptNote?: string;
  contextPanelTitle?: string;
  contextPanelNote?: string;
  contextApplyLabel?: string;
  contextFields?: [string, string][];
  prompts: string[];
  children: ReactNode;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const context = contextFields
    .filter(([key]) => values[key]?.trim())
    .map(([key]) => key + " — " + values[key].trim())
    .join("\n");
  function prepare(text: string) {
    const event = new CustomEvent("mytax:ai-prompt", {
      detail: text,
      cancelable: true,
    });
    setDraft(window.dispatchEvent(event) ? text : "");
  }
  return (
    <div className="space-y-6">
      <section className="inner-banner">
        <strong>MYTax / AI</strong>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <small>{creditHint}</small>
      </section>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 space-y-4">
          <div className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Sparkles size={18} className="text-primary" />
              {promptTitle}
            </h2>
            <div className="flex flex-wrap gap-2">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() =>
                    prepare([context, prompt].filter(Boolean).join("\n"))
                  }
                  className="rounded-lg bg-accent p-3 text-left text-sm text-accent-foreground hover:underline"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">{promptNote}</p>
            {draft && (
              <textarea
                aria-label={promptTitle}
                className="w-full rounded-lg border p-3"
                rows={4}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            )}
          </div>
          {children}
        </section>
        <aside
          aria-labelledby="tax-context-heading"
          className="h-fit space-y-4 rounded-xl border bg-card p-5"
        >
          <h2 id="tax-context-heading" className="text-xl font-bold">
            {contextPanelTitle}
          </h2>
          <p className="text-sm text-muted-foreground">{contextPanelNote}</p>
          {contextFields.map(([key, example]) => (
            <label key={key} className="block text-sm font-medium">
              {key}
              <input
                className="mt-2 block w-full rounded-lg border p-3"
                placeholder={example}
                value={values[key] ?? ""}
                onChange={(e) =>
                  setValues({ ...values, [key]: e.target.value })
                }
              />
            </label>
          ))}
          <button
            type="button"
            disabled={!context}
            onClick={() =>
              prepare(
                draft.startsWith(context)
                  ? draft
                  : [context, draft].filter(Boolean).join("\n"),
              )
            }
            className="rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
          >
            {contextApplyLabel}
          </button>
          <p className="text-xs text-muted-foreground">
            {contextHint} · {toolHint}
          </p>
        </aside>
      </div>
    </div>
  );
}
