export function schedules(deliveries: number) {
  if (!Number.isInteger(deliveries) || deliveries < 1 || deliveries > 100)
    throw Error("Choose 1–100 deliveries.");
  // Before the first commit, every read sees an empty receipt.
  const n = Math.min(5, deliveries);
  const histogram = Array<number>(n).fill(0);
  function visit(unread: number, pending: number, first: number) {
    if (!unread && !pending) {
      histogram[first - 1]++;
      return;
    }
    for (let i = 0; i < unread; i++) visit(unread - 1, pending + 1, first);
    for (let i = 0; i < pending; i++)
      visit(unread, pending - 1, first || pending);
  }
  visit(n, 0, 0);
  const total = histogram.reduce((a, b) => a + b, 0);
  return {
    deliveries,
    enumeratedDeliveries: n,
    total,
    duplicateSchedules: total - histogram[0],
    schedulesByTicketCount: histogram.map((count, i) => ({
      tickets: i + 1,
      count,
    })),
    atomicClaimTickets: 1,
    worstCaseTickets: deliveries,
    witness:
      deliveries === 1
        ? ["A reads empty", "A creates"]
        : ["A reads empty", "B reads empty", "A creates", "B creates"],
    assumption:
      "Successful handlers, one request. Counts describe event orders, not probabilities.",
  };
}

export function compareSchedules(deliveries: number) {
  const result = schedules(deliveries);
  return { ...result, serialTickets: 1, suppressedWithClaim: deliveries - 1 };
}
