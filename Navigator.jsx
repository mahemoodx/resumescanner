import React from "react";
import {
  AlignLeft,
  Wrench,
  ListChecks,
  PanelsTopLeft,
  Paintbrush,
  ArrowRight,
  FileText,
  Mail,
  ChartPie,
} from "lucide-react";
export const colors = ["#2869db", "#0b9685", "#d77815", "#de516d", "#8060da"];
const icons = [AlignLeft, Wrench, ListChecks, PanelsTopLeft, Paintbrush];
export function Radar({ data }) {
  const pos = (i, r) => [
    170 + Math.sin(i * Math.PI * 0.4) * r,
    153 - Math.cos(i * Math.PI * 0.4) * r,
  ];
  const points = (r) =>
    data.map((d, i) => pos(i, r * (d.percent / 100))).join(" ");
  return (
    <svg
      className="radar14"
      viewBox="0 0 340 304"
      role="img"
      aria-label={data.map((d) => d.name + " " + d.percent + "%").join(", ")}
    >
      {[1, 2, 3, 4, 5].map((v) => (
        <polygon
          key={v}
          points={data.map((d, i) => pos(i, v * 22)).join(" ")}
          stroke="#dce6e5"
          fill="none"
        />
      ))}
      {data.map((d, i) => {
        const [x, y] = pos(i, 110),
          [tx, ty] = pos(i, 141);
        return (
          <g key={i}>
            <path d={`M170 153 L${x} ${y}`} stroke="#dce6e5" />
            <text
              x={tx}
              y={ty + 4}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#455766"
            >
              {d.name}
            </text>
            <rect x={x - 4} y={y - 4} width="8" height="8" fill={colors[i]} />
          </g>
        );
      })}
      <polygon
        points={points(110)}
        fill="#16b38225"
        stroke="#06946f"
        strokeWidth="2.5"
      />
      {data.map((d, i) => {
        const [x, y] = pos(i, 1.1 * d.percent);
        return <circle key={i} cx={x} cy={y} r="4" fill="#078762" />;
      })}
    </svg>
  );
}
export function Rail({ report, tab, jump, open, letter }) {
  const count = report.categories.reduce((s, c) => s + c.count, 0);
  return (
    <aside className="rail14">
      <div className="railSteps">
        <button onClick={() => jump(0)}>
          <ChartPie />
          Report
        </button>
        <button onClick={open}>
          <FileText />
          Resume
        </button>
        <button onClick={letter}>
          <Mail />
          Cover letter
        </button>
      </div>
      <h3>{report.title}</h3>
      <button className="score14" onClick={() => jump(0)}>
        <div style={{ "--fill": report.total + "%" }}>
          <b>{report.total}</b>
        </div>
        <div>
          <b>
            {count} suggestion{count !== 1 ? "s" : ""}
          </b>
          <small>Estimated match out of 100</small>
        </div>
      </button>
      <div className="label16">Editing checklist</div>
      {report.categories.map((c, i) => (
        <button
          className="cat14"
          key={i}
          onClick={() => jump(i + 1)}
          aria-pressed={tab === i + 1}
        >
          <b>{c.name}</b>
          <span>{c.percent}%</span>
          <small>
            {c.count
              ? c.count + " suggestion" + (c.count === 1 ? "" : "s")
              : "✓ No flags"}
          </small>
          <div>
            <div style={{ width: c.percent + "%", background: colors[i] }} />
          </div>
        </button>
      ))}
      <button className="open14" onClick={open}>
        Edit tailored resume <ArrowRight />
      </button>
    </aside>
  );
}
export function Summary({ item, index }) {
  const Icon = icons[index];
  return (
    <div className="sum14" style={{ "--color": colors[index] }}>
      <Icon />
      <div>
        {item.count
          ? [
              "Make your achievements more specific",
              "Review the gaps before adding skills",
              "Check the flagged formatting details",
              "Confirm the missing fields",
              "Replace vague wording with examples",
            ][index]
          : "No issues flagged by these checks"}
        <div>
          {item.counts.map(([k, v], n) => (
            <div key={k}>
              {k}
              <b
                style={{
                  color: item.statuses[n]
                    ? "#485869"
                    : v
                      ? "#9d5c10"
                      : "#08765c",
                }}
              >
                {item.statuses[n] || v || "Pass"}
              </b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
