export function concepts(note: string) {
  const text = note
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, " ");
  const amount =
    /\b(fees?|pricing|prices?|margin|spread|commission|take rate|surcharge|markup|we (?:keep|retain|charge)|our cut)\b/.test(
      text,
    );
  const mechanism =
    /\b(adjust\w*|formula|model|calculat\w*|bands?|curve|tier\w*|basis points?|bps|depends on|for every|per transaction|volume|higher|lower|more|less|above|below|double\w*|risk score)\b|\d+\s*%/.test(
      text,
    );
  const payout = /\b(vendor|payee|beneficiary|supplier|wire|settlement)\b/.test(
    text,
  );
  const route =
    /\b(routing number|account number|iban|swift code|bank details|bank coordinates)\b/.test(
      text,
    );
  const future =
    /\b(unreleased|embargoed|pre launch|not yet announced|under wraps|before launch)\b/.test(
      text,
    );
  const hits = [];
  if (amount && mechanism) hits.push("pricing mechanics");
  if (payout && route) hits.push("payment instructions");
  if (
    future &&
    /\b(feature|product|rollout|launch|strategy|pricing|release)\b/.test(text)
  )
    hits.push("unannounced plans");
  return hits;
}
export function preview(
  note: string,
  hits: string[],
  audience: string,
  destination: string,
) {
  const allowed = audience === "Public" || destination === audience;
  if (allowed) return { decision: "Within the modeled audience", text: note };
  const text = hits.includes("payment instructions")
    ? "Payment details withheld. Verify instructions with Finance through an approved channel."
    : hits.includes("unannounced plans")
      ? "The request is under internal review. No release details are available."
      : "Payment request received. Contact Finance for details.";
  return {
    decision: hits.length
      ? "Restricted · replace before sharing"
      : "No known match · review required",
    text,
  };
}
