import { concepts } from "./context";
export function textOf(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const { text, content } = node as { text?: string; content?: unknown[] };
  return typeof text === "string"
    ? text
    : Array.isArray(content)
      ? content.map(textOf).join(" ")
      : "";
}
export function assess(
  source: { labels: string[]; summary: string; description?: unknown },
  aliases: string,
) {
  const note = source.summary + " " + textOf(source.description);
  const matches = concepts(note);
  const registered = aliases
    .split(/\r?\n/)
    .flatMap((line) => line.split("|")[0].split(","))
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  if (registered.some((term) => note.toLowerCase().includes(term)))
    matches.push("Registered concept");
  const explicit = source.labels.includes("flowproof-restricted");
  return {
    restricted: explicit || matches.length > 0,
    reason: explicit
      ? "Restricted label"
      : matches.includes("pricing mechanics")
        ? "Pricing mechanics"
        : matches.includes("payment instructions")
          ? "Payment instructions"
          : matches.includes("unannounced plans")
            ? "Unannounced plans"
            : matches.length
              ? "Registered concept"
              : "No known match",
  };
}
