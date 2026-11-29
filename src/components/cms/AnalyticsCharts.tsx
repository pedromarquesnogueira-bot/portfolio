import { useEffect, useId, useState } from "react";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type DailyPoint = {
  date: string;
  current: number;
  previous: number;
};

type DailySeries = {
  total: number;
  points: DailyPoint[];
};

type AnalyticsData = {
  visitsDaily: DailySeries;
  projectViewsDaily: DailySeries;
};

declare global {
  interface Window {
    __analyticsData?: AnalyticsData;
  }
  interface WindowEventMap {
    "analytics:data": CustomEvent<AnalyticsData>;
  }
}

const numberFormat = new Intl.NumberFormat("pt-BR");

type ChartTooltipProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string }>;
  label?: string;
};

function ChartTooltip({ active, payload, label = "" }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      <strong>{new Date(`${label}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</strong>
      <span><i className="dot current" />Período atual: {numberFormat.format(Number(payload[0]?.value ?? 0))}</span>
      <span><i className="dot previous" />Período anterior: {numberFormat.format(Number(payload[1]?.value ?? 0))}</span>
    </div>
  );
}

function DailyChart({ title, noun, series }: { title: string; noun: string; series: DailySeries }) {
  const gradientId = useId().replace(/:/g, "");

  return (
    <article className="chart-card">
      <div className="chart-heading">
        <div>
          <h2>{title}</h2>
          <p><strong>{numberFormat.format(series.total)}</strong> {noun} nos últimos 30 dias</p>
        </div>
        <div className="legend" aria-label="Legenda">
          <span><i className="dot current" />Últimos 30 dias</span>
          <span><i className="dot previous" />30 dias anteriores</span>
        </div>
      </div>
      <div className="chart" role="img" aria-label={`${title}: ${numberFormat.format(series.total)} ${noun} nos últimos 30 dias`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series.points} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e0ed65" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#e0ed65" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#444" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" axisLine={false} tickLine={false} minTickGap={26} tick={{ fill: "#aaa", fontSize: 12 }} tickFormatter={(date) => date.slice(8, 10)} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={42} tick={{ fill: "#aaa", fontSize: 12 }} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#777", strokeDasharray: "3 3" }} />
            <Area type="monotone" dataKey="current" stroke="#e0ed65" strokeWidth={3} fill={`url(#${gradientId})`} activeDot={{ r: 5, fill: "#e0ed65", stroke: "#292929", strokeWidth: 2 }} />
            <Line type="monotone" dataKey="previous" stroke="#8a8a8a" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}

export default function AnalyticsCharts() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    const receiveData = (event: WindowEventMap["analytics:data"]) => setData(event.detail);
    if (window.__analyticsData) setData(window.__analyticsData);
    window.addEventListener("analytics:data", receiveData);
    return () => window.removeEventListener("analytics:data", receiveData);
  }, []);

  if (!data) return null;

  return (
    <div className="charts-grid">
      <DailyChart title="VISITANTES POR DIA" noun="visitantes registrados por dia" series={data.visitsDaily} />
      <DailyChart title="PROJETOS VISUALIZADOS POR DIA" noun="visualizações" series={data.projectViewsDaily} />
    </div>
  );
}
