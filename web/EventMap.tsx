import { useLayoutEffect, useRef, useState } from "react";
import {
  FileText,
  Waypoints,
  MailCheck,
  ShieldCheck,
  GitFork,
  OctagonAlert,
  Layers,
  Copy,
  PauseCircle,
  Check,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import type { Step } from "../src/model";
import { eventState } from "../src/decision";

const label = (step: Step) =>
  step.title
    .replace(/^Entered /, "")
    .replace("Deliveries received", "Deliveries")
    .replace("Description copied", "Copy sent")
    .replace("Safe summary copied", "Redacted copy");
function icon(step: Step, i: number) {
  if (step.fail !== undefined) return OctagonAlert;
  if (!i) return FileText;
  if (step.actor === "Workflow") return Waypoints;
  if (step.title === "Held for review") return PauseCircle;
  if (step.title.includes("suppressed")) return ShieldCheck;
  if (step.title.includes("Deliveries")) return Layers;
  if (step.title.includes("copied")) return Copy;
  if (step.title.includes("created")) return MailCheck;
  return Check;
}

export function EventMap({
  lanes,
  event,
  difference,
  seek,
}: {
  lanes: Step[][];
  event: number;
  difference: number;
  seek: (n: number) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(800);
  useLayoutEffect(() => {
    const el = viewport.current!;
    const obs = new ResizeObserver(() => resize(el.clientWidth || 800));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const count = Math.max(...lanes.map((l) => l.length));
  const split = difference >= 0;
  const visible = Math.max(2, Math.min(6, Math.floor(width / 155)));
  const cell = Math.max(140, width / Math.min(count, visible));
  const x = (i: number) => Math.round(cell * (i + 0.5));
  const y = (i: number, l: number) =>
    !split || i < difference ? 102 : l ? 142 : 62;
  useLayoutEffect(() => {
    const el = viewport.current!;
    const left = Math.max(0, (event - Math.floor(visible / 2)) * cell);
    el.scrollTo({
      left,
      behavior:
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        Math.abs(el.scrollLeft - left) > width
          ? "instant"
          : "smooth",
    });
  }, [event, cell, width, visible]);
  const marks = Array.from({ length: count }, (_, i) => i);
  const cols = lanes.flatMap((lane, l) =>
    lane.flatMap((step, i) =>
      l && (!split || i < difference) ? [] : [{ step, i, l }],
    ),
  );
  return (
    <div className="eventMap">
      <div className="mapLegend">
        <span>
          <GitFork />
          {split
            ? "Paths split at event " + (difference + 1)
            : "Matching paths"}
        </span>
        <div>
          <span>Original</span>
          <span>Candidate</span>
        </div>
      </div>
      <div
        className="mapViewport"
        ref={viewport}
        role="group"
        aria-label="Workflow event map"
      >
        <div className="mapPlane" style={{ width: count * cell }}>
          <div className="mapHead" style={{ left: x(event) }} />
          {marks.map((i) => (
            <button
              key={i}
              className="tick"
              style={{ left: x(i) }}
              aria-label={"Inspect event " + (i + 1)}
              aria-current={event === i ? "step" : undefined}
              onClick={() => seek(i)}
            >
              {String(i + 1).padStart(2, "0")}
            </button>
          ))}
          <svg
            className="tracks"
            aria-hidden="true"
            width={count * cell}
            height={186}
          >
            {cols.map(({ i, l }) => {
              if (!i) return null;
              const mid = (x(i) + x(i - 1)) / 2;
              return (
                <path
                  key={l + "-" + i}
                  d={`M${x(i - 1)} ${y(i - 1, l)} C${mid} ${y(i - 1, l)} ${mid} ${y(i, l)} ${x(i)} ${y(i, l)}`}
                  fill="none"
                  stroke={
                    split && i >= difference
                      ? l
                        ? "#54dfc4"
                        : "#ff9f94"
                      : "#abaaff"
                  }
                  strokeWidth={i <= event ? 2.5 : 1.8}
                  strokeDasharray={i > event ? "5 4" : undefined}
                  opacity={i <= event ? 1 : 0.75}
                />
              );
            })}
          </svg>
          {cols.map(({ step, i, l }) => {
            const Icon = icon(step, i);
            const shared = !split || i < difference;
            const description =
              (shared ? "Both" : l ? "Candidate" : "Original") +
              " · " +
              (i + 1) +
              " · " +
              step.title +
              " · " +
              step.detail;
            return (
              <button
                key={l + "-" + i}
                className={
                  "station " +
                  (shared ? "shared" : l ? "candidate" : "original") +
                  (step.fail !== undefined ? " violation" : "")
                }
                aria-label={description}
                title={description}
                style={{
                  left: x(i),
                  top: y(i, l),
                  width: Math.min(148, cell - 32),
                }}
                onClick={() => seek(i)}
                aria-current={i === event ? "step" : undefined}
              >
                <Icon />
                <span>{label(step)}</span>
              </button>
            );
          })}
          {split &&
            lanes.map((lane, l) =>
              lane.length < count && lane.length > difference ? (
                <div
                  className="trackEnd"
                  key={l}
                  style={{
                    left:
                      x(lane.length - 1) + Math.min(74, (cell - 32) / 2) + 12,
                    top: y(lane.length - 1, l),
                  }}
                >
                  End of path
                </div>
              ) : null,
            )}
        </div>
      </div>
      <div className="mapFoot">
        {count > visible && (
          <button
            aria-label="Earlier events"
            disabled={!event}
            onClick={() => seek(Math.max(0, event - visible + 1))}
          >
            <ArrowLeft />
          </button>
        )}
        <div className="states">
          {lanes.map((lane, l) => (
            <div key={l}>
              <b>{l ? "Candidate" : "Original"}</b> {eventState(lane, event)}
            </div>
          ))}
        </div>
        {count > visible && (
          <button
            aria-label="Later events"
            disabled={event === count - 1}
            onClick={() => seek(Math.min(count - 1, event + visible - 1))}
          >
            <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
