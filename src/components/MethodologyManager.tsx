"use client";

import { useEffect, useState } from "react";
import type { MethodologyListItem } from "@/lib/types";

type TbDraft = {
  code: string;
  title: string;
  indicatorLabel: string;
  objective: string;
  methodologyRef: string;
  keywords: string;
  instructions: string;
  outputFormat: string;
};

const emptyTb = (): TbDraft => ({
  code: "",
  title: "",
  indicatorLabel: "",
  objective: "",
  methodologyRef: "",
  keywords: "",
  instructions: "",
  outputFormat: "",
});

export default function MethodologyManager() {
  const [list, setList] = useState<MethodologyListItem[]>([]);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [taskBlocks, setTaskBlocks] = useState<TbDraft[]>([emptyTb()]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    const res = await fetch("/api/methodologies");
    const data = await res.json();
    setList(data);
  }

  useEffect(() => {
    refresh().catch(() => setError("Failed to load methodologies"));
  }, []);

  function updateTb(index: number, patch: Partial<TbDraft>) {
    setTaskBlocks((prev) => prev.map((tb, i) => (i === index ? { ...tb, ...patch } : tb)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/methodologies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          description,
          taskBlocks: taskBlocks.map((tb, index) => ({
            ...tb,
            sortOrder: index + 1,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save");
      }

      setMessage(`Saved ${data.code} with ${data.taskBlocks.length} task blocks.`);
      setCode("");
      setTitle("");
      setDescription("");
      setTaskBlocks([emptyTb()]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="panel">
        <h1>Methodologies</h1>
        <p className="lede">
          Methodologies live in the database. Select them on the Analyze page. Add new ones
          here by pasting each TB brief.
        </p>

        {list.length === 0 ? (
          <p className="hint">No methodologies yet. Seed the DB or add one below.</p>
        ) : (
          <div className="tb-list">
            {list.map((m) => (
              <div key={m.id} className="tb-card">
                <h3>
                  {m.code} — {m.title}
                </h3>
                <p className="hint">
                  {m.taskBlockCount} task block{m.taskBlockCount === 1 ? "" : "s"}
                  {m.description ? ` · ${m.description}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Add methodology</h2>
        <p className="hint" style={{ marginBottom: "1rem" }}>
          Paste the full analyst brief into each TB field (objective, keywords, instructions,
          output format).
        </p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="code">Code</label>
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="S.1.2"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Discrimination Policy"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="description">Description</label>
            <input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note about this indicator"
            />
          </div>

          {taskBlocks.map((tb, index) => (
            <div key={index} className="tb-card">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h3>Task block {index + 1}</h3>
                {taskBlocks.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      setTaskBlocks((prev) => prev.filter((_, i) => i !== index))
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="form-grid" style={{ marginTop: "0.75rem" }}>
                <div className="field">
                  <label>TB code</label>
                  <input
                    value={tb.code}
                    onChange={(e) => updateTb(index, { code: e.target.value })}
                    placeholder="TB1"
                    required
                  />
                </div>
                <div className="field">
                  <label>Title</label>
                  <input
                    value={tb.title}
                    onChange={(e) => updateTb(index, { title: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Indicator label</label>
                  <input
                    value={tb.indicatorLabel}
                    onChange={(e) => updateTb(index, { indicatorLabel: e.target.value })}
                    placeholder="S.1.2 - Tb_1"
                    required
                  />
                </div>
                <div className="field">
                  <label>Objective</label>
                  <textarea
                    value={tb.objective}
                    onChange={(e) => updateTb(index, { objective: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Methodology reference</label>
                  <textarea
                    value={tb.methodologyRef}
                    onChange={(e) => updateTb(index, { methodologyRef: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Keywords</label>
                  <textarea
                    value={tb.keywords}
                    onChange={(e) => updateTb(index, { keywords: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Instructions</label>
                  <textarea
                    value={tb.instructions}
                    onChange={(e) => updateTb(index, { instructions: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Output format</label>
                  <textarea
                    value={tb.outputFormat}
                    onChange={(e) => updateTb(index, { outputFormat: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTaskBlocks((prev) => [...prev, emptyTb()])}
            >
              Add another TB
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save methodology"}
            </button>
          </div>
        </form>

        {message && <div className="status">{message}</div>}
        {error && <div className="status error">{error}</div>}
      </section>
    </>
  );
}
