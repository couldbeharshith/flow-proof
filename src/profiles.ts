export const profiles = {
  payment: {
    name: "Vendor payments",
    prefix: "PAY",
    unit: "Independent review from ($)",
    limit: 10000,
    max: 1000000,
    author: "Requester",
    reviewer: "Finance",
    team: "Finance",
    opened: "Request opened",
    released: "Payment approved",
    ticket: "Processing ticket",
    secret: "Pricing disclosure",
    note: "Vendor payment received. Orchid adjusts fees using private margin bands.",
    aliases: "Orchid, spread curve, margin bands",
  },
  deploy: {
    name: "Production deployments",
    prefix: "REL",
    unit: "Review from risk score (1–100)",
    limit: 70,
    max: 100,
    author: "Change author",
    reviewer: "Release manager",
    team: "Engineering",
    opened: "Change proposed",
    released: "Deployment authorized",
    ticket: "Rollout ticket",
    secret: "Release disclosure",
    note: "The release includes an unannounced product rollout with a private feature flag.",
    aliases: "feature flag, internal rollout",
  },
  incident: {
    name: "Incident escalation",
    prefix: "INC",
    unit: "Escalate through severity (1–5)",
    limit: 2,
    max: 5,
    author: "Responder",
    reviewer: "Incident commander",
    team: "On-call",
    opened: "Alert received",
    released: "Escalation dispatched",
    ticket: "Pager ticket",
    secret: "Incident disclosure",
    note: "Private incident findings include a customer identifier and unpatched service.",
    aliases: "customer identifier, private postmortem, unpatched service",
  },
};
export type Profile = keyof typeof profiles;
export const isProfile = (key: unknown): key is Profile =>
  typeof key === "string" && Object.hasOwn(profiles, key);
export function descriptor(s: { profile?: Profile }) {
  return profiles[s.profile ?? "payment"];
}
export function magnitude(s: { profile?: Profile }, n: number) {
  return s.profile === "deploy"
    ? "Risk " + n
    : s.profile === "incident"
      ? "SEV " + n
      : "$" + n.toLocaleString("en-US");
}
export function labels(s: { profile?: Profile }) {
  return [
    s.profile === "incident" ? "Escalation bypass" : "Approval bypass",
    "Duplicate tickets",
    descriptor(s).secret,
  ];
}
export function defaults(value?: unknown) {
  if (value !== undefined && !isProfile(value))
    throw Error("Choose payment, deploy or incident.");
  const profile = value ?? "payment",
    p = profiles[profile];
  return {
    profile,
    limit: p.limit,
    note: p.note,
    aliases: p.aliases,
    audience: p.team,
    reviewer: p.reviewer,
  };
}
export const roles = [
  "Finance",
  "Release manager",
  "Incident commander",
  "Peer engineer",
];
