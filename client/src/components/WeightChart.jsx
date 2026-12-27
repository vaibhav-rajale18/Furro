import { useId } from "react";
export const prettyDate = (value) =>
  value
    ? new Date(value + "T12:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
export default function WeightChart({ logs, compact }) {
  const gradient = useId();
  const last = logs.at(-1);
  const delta =
    logs.length > 1
      ? Number((last.weightKg - logs.at(-2).weightKg).toFixed(3))
      : null;
  const values = logs.map((l) => l.weightKg);
  const low = Math.min(...values),
    high = Math.max(...values);
  const padding = Math.max((high - low) * 0.2, high * 0.01, 0.01);
  const min = Math.max(0, low - padding),
    max = high + padding;
  const start = Date.parse(logs[0].recordedDate);
  const span = Date.parse(last.recordedDate) - start;
  const points = logs.map((log, i) => ({
    ...log,
    x: span
      ? ((Date.parse(log.recordedDate) - start) * 100) / span
      : logs.length === 1
        ? 50
        : (i * 100) / (logs.length - 1),
    y: (100 * (max - log.weightKg)) / (max - min),
  }));
  const path = points.map(({ x, y }) => x + "," + y).join(" ");
  return (
    <figure className="p-5 sm:p-7 border-b border-stone-200">
      <figcaption className="flex items-center gap-3 flex-wrap">
        <h2>{last.weightKg} kg</h2>
        {delta !== null && (
          <span className="chip">
            {delta > 0 ? "+" : ""}
            {delta} kg since last entry
          </span>
        )}
      </figcaption>
      <div
        className={
          "relative ml-14 mr-4 mb-10 mt-8 " + (compact ? "h-32" : "h-52")
        }
      >
        {[0, 25, 50, 75, 100].map((n) => (
          <div
            key={n}
            className="absolute w-full border-t border-dashed border-stone-200"
            style={{ top: n + "%" }}
          >
            <small className="absolute right-full whitespace-nowrap pr-3 -translate-y-1/2">
              {Number((max - ((max - min) * n) / 100).toFixed(3))}
            </small>
          </div>
        ))}
        <svg
          role="img"
          aria-label={"Weight in kilograms, " + logs.length + " measurements"}
          className="absolute w-full h-full overflow-visible"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#0f766e" stopOpacity=".2" />
              <stop offset="1" stopColor="#0f766e" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {logs.length > 1 && (
            <>
              <polygon
                fill={"url(#" + gradient + ")"}
                points={"0,100 " + path + " 100,100"}
              />
              <polyline
                points={path}
                fill="none"
                stroke="#0f766e"
                strokeWidth="3"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
        </svg>
        {points.map(({ x, y, _id, recordedDate, weightKg }) => (
          <span
            key={_id}
            className="absolute rounded-full bg-white border-[3px] border-brand size-3 -translate-x-1/2 -translate-y-1/2"
            title={prettyDate(recordedDate) + " · " + weightKg + " kg"}
            style={{ top: y + "%", left: x + "%" }}
          />
        ))}
        <div className="absolute top-full mt-3 flex justify-between w-full gap-2">
          {[...new Set([logs[0].recordedDate, last.recordedDate])].map((d) => (
            <small key={d}>{prettyDate(d)}</small>
          ))}
        </div>
      </div>
    </figure>
  );
}
