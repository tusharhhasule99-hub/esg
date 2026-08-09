"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AnalyzeResponse,
  MethodologyDetail,
  MethodologyListItem,
  TaskBlockDto,
} from "@/lib/types";

type EditableTb = TaskBlockDto;

export default function AnalyzeForm() {
  const [methodologies, setMethodologies] = useState<MethodologyListItem[]>([]);
  const [methodologyId, setMethodologyId] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingPrompts, setSavingPrompts] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [promptMessage, setPromptMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPrompts, setShowPrompts] = useState(false);
  const [taskBlocks, setTaskBlocks] = useState<EditableTb[]>([]);
  const [expandedTb, setExpandedTb] = useState<string | null>(null);
  const [promptsDirty, setPromptsDirty] = useState(false);

  useEffect(() => {
    fetch("/api/methodologies")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load methodologies");
        }
        return data as MethodologyListItem[];
      })
      .then((data) => {
        setMethodologies(data);
        if (data.length > 0) {
          setMethodologyId(data[0].id);
        }
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load methodologies")
      );
  }, []);

  useEffect(() => {
    if (!methodologyId) {
      setTaskBlocks([]);
      return;
    }

    setPromptsDirty(false);
    setPromptMessage(null);
    fetch(`/api/methodologies/${methodologyId}`)
      .then((res) => res.json())
      .then((data: MethodologyDetail) => {
        setTaskBlocks(data.taskBlocks || []);
        setExpandedTb(data.taskBlocks?.[0]?.id ?? null);
      })
      .catch(() => setError("Failed to load methodology prompts"));
  }, [methodologyId]);

  const onFile = useCallback((next: File | null) => {
    if (!next) return;
    if (next.type !== "application/pdf" && !next.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a PDF file.");
      return;
    }
    setError(null);
    setFile(next);
  }, []);

  function updateTb(id: string, patch: Partial<EditableTb>) {
    setTaskBlocks((prev) => prev.map((tb) => (tb.id === id ? { ...tb, ...patch } : tb)));
    setPromptsDirty(true);
    setPromptMessage(null);
  }

  async function savePrompts() {
    if (!methodologyId || taskBlocks.length === 0) return;

    setSavingPrompts(true);
    setError(null);
    setPromptMessage(null);

    try {
      const res = await fetch(`/api/methodologies/${methodologyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskBlocks: taskBlocks.map((tb) => ({
            id: tb.id,
            title: tb.title,
            objective: tb.objective,
            methodologyRef: tb.methodologyRef,
            keywords: tb.keywords,
            instructions: tb.instructions,
            outputFormat: tb.outputFormat,
            indicatorLabel: tb.indicatorLabel,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save prompts");
      }

      setTaskBlocks(data.taskBlocks || []);
      setPromptsDirty(false);
      setPromptMessage("Prompts saved to database.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save prompts");
    } finally {
      setSavingPrompts(false);
    }
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!methodologyId || !file) {
      setError("Select a methodology and upload a PDF.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("methodologyId", methodologyId);
      formData.append("companyName", companyName);
      formData.append("pdf", file);
      formData.append(
        "promptOverrides",
        JSON.stringify(
          taskBlocks.map((tb) => ({
            id: tb.id,
            title: tb.title,
            objective: tb.objective,
            methodologyRef: tb.methodologyRef,
            keywords: tb.keywords,
            instructions: tb.instructions,
            outputFormat: tb.outputFormat,
            indicatorLabel: tb.indicatorLabel,
          }))
        )
      );

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed");
      }

      setResult(data as AnalyzeResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  async function copyText(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  return (
    <>
      <section className="panel">
        <h1>Extract citations</h1>
        <p className="lede">
          Choose a methodology from the database, upload the company PDF, and get
          verbatim TB citations ready to paste into your research notes.
        </p>

        <form className="form-grid" onSubmit={handleAnalyze}>
          <div className="field">
            <label htmlFor="methodology">Methodology</label>
            <select
              id="methodology"
              value={methodologyId}
              onChange={(e) => setMethodologyId(e.target.value)}
              required
            >
              {methodologies.length === 0 && <option value="">No methodologies yet</option>}
              {methodologies.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.title} ({m.taskBlockCount} TBs)
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="company">Company name (optional)</label>
            <input
              id="company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Cloetta"
            />
          </div>

          <div className="prompt-editor">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowPrompts((v) => !v)}
              >
                {showPrompts ? "Hide prompts" : "Edit prompts"}
                {promptsDirty ? " · unsaved" : ""}
              </button>
              {showPrompts && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={savePrompts}
                  disabled={savingPrompts || !promptsDirty}
                >
                  {savingPrompts ? "Saving…" : "Save to DB"}
                </button>
              )}
            </div>

            {showPrompts && (
              <div className="prompt-panels">
                <p className="hint">
                  Edits apply to this run automatically. Click Save to DB to update the
                  methodology for next time.
                </p>
                {taskBlocks.map((tb) => {
                  const open = expandedTb === tb.id;
                  return (
                    <div key={tb.id} className="tb-card">
                      <button
                        type="button"
                        className="prompt-toggle"
                        onClick={() => setExpandedTb(open ? null : tb.id)}
                      >
                        <span>
                          {tb.code} — {tb.title}
                        </span>
                        <span className="hint">{open ? "Collapse" : "Expand"}</span>
                      </button>

                      {open && (
                        <div className="form-grid" style={{ marginTop: "0.85rem" }}>
                          <div className="field">
                            <label>Title</label>
                            <input
                              value={tb.title}
                              onChange={(e) => updateTb(tb.id, { title: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <label>Indicator label</label>
                            <input
                              value={tb.indicatorLabel}
                              onChange={(e) =>
                                updateTb(tb.id, { indicatorLabel: e.target.value })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Objective</label>
                            <textarea
                              value={tb.objective}
                              onChange={(e) =>
                                updateTb(tb.id, { objective: e.target.value })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Methodology reference</label>
                            <textarea
                              value={tb.methodologyRef}
                              onChange={(e) =>
                                updateTb(tb.id, { methodologyRef: e.target.value })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Keywords</label>
                            <textarea
                              value={tb.keywords}
                              onChange={(e) =>
                                updateTb(tb.id, { keywords: e.target.value })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Instructions</label>
                            <textarea
                              value={tb.instructions}
                              onChange={(e) =>
                                updateTb(tb.id, { instructions: e.target.value })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Output format</label>
                            <textarea
                              value={tb.outputFormat}
                              onChange={(e) =>
                                updateTb(tb.id, { outputFormat: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {promptMessage && <div className="status">{promptMessage}</div>}
          </div>

          <div className="field">
            <label>Company PDF</label>
            <div
              className={`dropzone ${dragOver ? "dragover" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                onFile(e.dataTransfer.files?.[0] || null);
              }}
            >
              <strong>{file ? file.name : "Drop PDF here"}</strong>
              <span>or choose a file</span>
              <div className="actions" style={{ justifyContent: "center" }}>
                <label className="btn btn-secondary" style={{ cursor: "pointer" }}>
                  Browse
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    hidden
                    onChange={(e) => onFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="actions">
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "Analyzing…" : "Analyze PDF"}
            </button>
          </div>
        </form>

        {loading && (
          <div className="status">
            Extracting PDF text and running each TB through Gemini. Large policies can take
            a minute.
          </div>
        )}
        {error && <div className="status error">{error}</div>}
      </section>

      {result && (
        <section className="panel">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
            <div>
              <h2>Results</h2>
              <p className="hint">
                {result.methodology.code} · {result.pdfFileName}
                {result.companyName ? ` · ${result.companyName}` : ""}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                copyText(
                  "all",
                  result.results.map((r) => r.rawOutput).join("\n\n")
                )
              }
            >
              {copiedKey === "all" ? "Copied" : "Copy all"}
            </button>
          </div>

          <div className="results">
            {result.results.map((item) => (
              <article key={item.taskBlockId} className="result-card">
                <header>
                  <div>
                    <h3>
                      {item.taskBlockCode} — {item.title}
                    </h3>
                    <div className="result-meta">{item.indicatorLabel}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => copyText(item.taskBlockId, item.rawOutput)}
                  >
                    {copiedKey === item.taskBlockId ? "Copied" : "Copy"}
                  </button>
                </header>
                <pre className="citation-block">{item.rawOutput}</pre>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
