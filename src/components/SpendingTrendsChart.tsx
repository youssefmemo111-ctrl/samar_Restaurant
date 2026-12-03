import { useMemo, useState } from 'react';
import type { Timestamp } from 'firebase/firestore';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n';

export interface SpendingOrderInput {
  id: string;
  total: number;
  serviceType: string;
  createdAt?: Timestamp | null;
}

interface SpendingTrendsChartProps {
  lang: Language;
  orders: SpendingOrderInput[];
}

interface ChartPoint {
  label: string;
  spend: number;
  orderCount: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    dataKey?: string;
  }>;
  label?: string;
  lang: Language;
  currency: string;
}

function getOrderTimestampMs(ord: SpendingOrderInput): number {
  if (ord.createdAt && typeof ord.createdAt.toMillis === 'function') {
    return ord.createdAt.toMillis();
  }
  return Date.now();
}

function formatDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function CustomChartTooltip({ active, payload, label, lang, currency }: CustomTooltipProps) {
  const t = TRANSLATIONS[lang];
  if (!active || !payload || payload.length === 0) return null;

  const entry = payload[0];
  const isSpend = entry.dataKey === 'spend';

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-lg px-3 py-2 shadow-md text-xs space-y-1">
      <div className="font-semibold text-[#231914]">{label}</div>
      <div className="font-bold tabular-nums text-[#9A5B25]">
        {isSpend
          ? `${entry.value ?? 0} ${currency}`
          : `${entry.value ?? 0} ${t.activity.analytics.ordersUnit}`}
      </div>
    </div>
  );
}

export function SpendingTrendsChart({ lang, orders }: SpendingTrendsChartProps) {
  const t = TRANSLATIONS[lang];
  const [granularity, setGranularity] = useState<'daily' | 'weekly'>('daily');

  const analytics = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startWindow = new Date(todayStart);
    startWindow.setDate(todayStart.getDate() - 29);
    const windowStartMs = startWindow.getTime();

    const dayBuckets = new Map<string, { spend: number; orderCount: number; dateObj: Date }>();

    for (let i = 0; i < 30; i += 1) {
      const d = new Date(startWindow);
      d.setDate(startWindow.getDate() + i);
      dayBuckets.set(formatDayKey(d), { spend: 0, orderCount: 0, dateObj: d });
    }

    let monthSpend = 0;
    let monthOrders = 0;

    orders.forEach((ord) => {
      const ms = getOrderTimestampMs(ord);
      if (ms < windowStartMs) return;

      const d = new Date(ms);
      const key = formatDayKey(d);
      const bucket = dayBuckets.get(key);
      const amount = Math.max(0, Number(ord.total || 0));

      monthSpend += amount;
      monthOrders += 1;

      if (bucket) {
        bucket.spend += amount;
        bucket.orderCount += 1;
      }
    });

    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    const dailyData: ChartPoint[] = Array.from(dayBuckets.values()).map((b) => ({
      label: b.dateObj.toLocaleDateString(locale, { month: 'short', day: 'numeric' }),
      spend: Math.round(b.spend),
      orderCount: b.orderCount,
    }));

    // Group 30 days into 5-day / 4+ rolling periods (or 4 weekly buckets: W1..W4 covering past 28-30 days)
    const weeklyData: ChartPoint[] = [];
    const weekRanges = [
      { start: 0, end: 6 },
      { start: 7, end: 13 },
      { start: 14, end: 21 },
      { start: 22, end: 29 },
    ];
    weekRanges.forEach((range, idx) => {
      const slice = dailyData.slice(range.start, range.end + 1);
      const spend = slice.reduce((s, p) => s + p.spend, 0);
      const orderCount = slice.reduce((s, p) => s + p.orderCount, 0);
      const weekLabel =
        lang === 'ar' ? `أسبوع ${idx + 1}` : `Wk ${idx + 1}`;
      weeklyData.push({
        label: weekLabel,
        spend: Math.round(spend),
        orderCount,
      });
    });

    const avgOrder = monthOrders > 0 ? Math.round(monthSpend / monthOrders) : 0;

    return {
      monthSpend: Math.round(monthSpend),
      monthOrders,
      avgOrder,
      chartData: granularity === 'daily' ? dailyData : weeklyData,
    };
  }, [orders, granularity, lang]);

  return (
    <div className="bg-[#FFFFFF] border border-[#E4DDD3] rounded-2xl p-6 sm:p-7 space-y-6">
      {/* Header & Granularity Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#9A5B25]" />
            <h2 className="font-display text-xl font-bold text-[#231914]">
              {t.activity.analytics.title}
            </h2>
          </div>
          <p className="text-xs text-[#5C4D44]">{t.activity.analytics.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EDE6] rounded-lg border border-[#E4DDD3] w-fit">
          <button
            type="button"
            onClick={() => setGranularity('daily')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              granularity === 'daily' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
            }`}
          >
            {t.activity.analytics.dailyBtn}
          </button>
          <button
            type="button"
            onClick={() => setGranularity('weekly')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              granularity === 'weekly' ? 'bg-[#231914] text-white' : 'text-[#5C4D44]'
            }`}
          >
            {t.activity.analytics.weeklyBtn}
          </button>
        </div>
      </div>

      {/* 30-Day Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3]">
          <div className="text-xs text-[#5C4D44]">{t.activity.analytics.monthSpendLabel}</div>
          <div className="text-xl font-bold text-[#9A5B25] tabular-nums mt-1">
            {analytics.monthSpend}{' '}
            <span className="text-xs font-medium text-[#5C4D44]">{t.currency}</span>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3]">
          <div className="text-xs text-[#5C4D44]">{t.activity.analytics.monthOrdersLabel}</div>
          <div className="text-xl font-bold text-[#231914] tabular-nums mt-1">
            {analytics.monthOrders}{' '}
            <span className="text-xs font-medium text-[#5C4D44]">
              {t.activity.analytics.ordersUnit}
            </span>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3]">
          <div className="text-xs text-[#5C4D44]">{t.activity.analytics.avgOrderLabel}</div>
          <div className="text-xl font-bold text-[#4A644B] tabular-nums mt-1">
            {analytics.avgOrder}{' '}
            <span className="text-xs font-medium text-[#5C4D44]">{t.currency}</span>
          </div>
        </div>
      </div>

      {analytics.monthOrders === 0 && (
        <div className="px-4 py-2.5 rounded-lg bg-[#F2EDE6] border border-[#E4DDD3] text-xs text-[#5C4D44]">
          {t.activity.analytics.emptyMonthHint}
        </div>
      )}

      {/* Dual Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" dir="ltr">
        {/* Spending Trend AreaChart */}
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3] space-y-3">
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="flex items-center justify-between text-xs font-bold text-[#231914]"
          >
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#9A5B25]" />
              {t.activity.analytics.spendChartTitle}
            </span>
            <span className="text-[11px] font-medium text-[#5C4D44]">{t.currency}</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="sammarSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9A5B25" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#9A5B25" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#5C4D44' }}
                  axisLine={{ stroke: '#E4DDD3' }}
                  tickLine={false}
                  interval={granularity === 'daily' ? 5 : 0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#5C4D44' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  content={<CustomChartTooltip lang={lang} currency={t.currency} />}
                />
                <Area
                  type="monotone"
                  dataKey="spend"
                  stroke="#9A5B25"
                  strokeWidth={2}
                  fill="url(#sammarSpendGrad)"
                  activeDot={{ r: 4, fill: '#9A5B25' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Frequency BarChart */}
        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4DDD3] space-y-3">
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="flex items-center justify-between text-xs font-bold text-[#231914]"
          >
            <span className="flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#4A644B]" />
              {t.activity.analytics.freqChartTitle}
            </span>
            <span className="text-[11px] font-medium text-[#5C4D44]">
              {t.activity.analytics.ordersUnit}
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#5C4D44' }}
                  axisLine={{ stroke: '#E4DDD3' }}
                  tickLine={false}
                  interval={granularity === 'daily' ? 5 : 0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#5C4D44' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  content={<CustomChartTooltip lang={lang} currency={t.currency} />}
                />
                <Bar
                  dataKey="orderCount"
                  fill="#4A644B"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
