import { useState } from "react";
import { invoke } from "./main";
export function Vault() {
  const [key, set] = useState(""),
    [result, show] = useState<string[]>([]),
    [terms, edit] = useState(""),
    [busy, wait] = useState(false);
  async function check(save = false) {
    wait(true);
    show([]);
    try {
      const response = await invoke<{ paths: string[]; policy?: string }>(
        "audit",
        { key, ...(save ? { terms } : {}) },
      );
      show(response.paths);
      if (response.policy !== undefined) edit(response.policy);
    } catch (e) {
      show([String(e).replace(/^.*invoking the function - /, "")]);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <hr />
      <h3>Check a Jira source</h3>
      <p>
        Inspect up to ten visible linked issues across two hops using source
        rules. A link shows potential exposure. It cannot prove a copy took
        place.
      </p>
      <label>
        Source key
        <input
          disabled={busy}
          value={key}
          placeholder="FPAY-1"
          onChange={(e) => {
            set(e.target.value.trim().toUpperCase());
            show([]);
            edit("");
          }}
        />
      </label>
      <button
        className="outline"
        disabled={busy || !key}
        onClick={() => check()}
      >
        Trace disclosure
      </button>
      {busy && <p>Checking visible items…</p>}
      <div aria-live="polite">
        {result.map((r, i) => (
          <p key={i}>{r}</p>
        ))}
      </div>
      <details>
        <summary>Project policy · administrators</summary>
        <p>
          Enter one concept per line. Use commas for aliases. Add an optional
          description after | and an example after a second |. Only aliases
          affect deterministic blocking. Changes apply to FlowProof task
          creation throughout the source project. The task never copies source
          text.
        </p>
        <label>
          Additional terms
          <textarea
            rows={4}
            placeholder="Orchid, margin curve | Private tariff | fee tiers by volume"
            maxLength={500}
            value={terms}
            disabled={busy}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <button
          disabled={
            !key ||
            busy ||
            !result.some((t) => t.includes("Policy administrator"))
          }
          onClick={() => check(true)}
        >
          Save project policy
        </button>
      </details>
    </>
  );
}
