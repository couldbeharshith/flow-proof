import { useMemo, useState } from "react";
import { compareSchedules } from "../src/race";

export function Race({ deliveries }: { deliveries: number }) {
  const report = useMemo(() => compareSchedules(deliveries), [deliveries]);
  const [ordered, order] = useState(false);
  if (deliveries < 2) return null;
  const events = ordered
    ? ["A reads empty", "A creates", "B sees A", "B skips"]
    : report.witness;
  return (
    <details className="interleave">
      <summary>RaceGuard · Explore competing deliveries</summary>
      <p>
        Each handler reads the receipt before writing. Swap the middle events to
        see how two deliveries collide.
      </p>
      <ol>
        {events.map((event, i) => (
          <li key={event} className={i === 3 ? (ordered ? "good" : "bad") : ""}>
            {event}
          </li>
        ))}
      </ol>
      <button className="outline" onClick={() => order(!ordered)}>
        {ordered ? "Overlap reads" : "Finish A first"}
      </button>
      <h3>
        {report.duplicateSchedules.toLocaleString()} of{" "}
        {report.total.toLocaleString()} event orders create duplicates
      </h3>
      <p>
        All read and write orders for {report.enumeratedDeliveries} of{" "}
        {deliveries} deliveries, assuming successful writes. Counts are not
        probabilities.
      </p>
      {report.schedulesByTicketCount.map(({ tickets, count }) => (
        <div className="frequency" key={tickets}>
          <span>
            {tickets} {tickets === 1 ? "ticket" : "tickets"}
          </span>
          <progress value={count} max={report.total} />
          <strong>{count.toLocaleString()}</strong>
        </div>
      ))}
      <p>
        With an atomic claim, one delivery wins and {deliveries - 1} wait or
        skip. Without it, up to {deliveries} tickets can be created.
      </p>
    </details>
  );
}
