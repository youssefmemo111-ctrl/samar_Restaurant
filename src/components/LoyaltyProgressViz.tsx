import { motion } from 'motion/react';
import { Award, CheckCircle2, Coffee, Sparkles, Utensils } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n';

export interface LoyaltyOrderSummary {
  id: string;
  total: number;
}

interface LoyaltyProgressVizProps {
  lang: Language;
  points: number;
  drinkTarget: number;
  mealTarget: number;
  orders: LoyaltyOrderSummary[];
}

export function LoyaltyProgressViz({
  lang,
  points,
  drinkTarget,
  mealTarget,
  orders,
}: LoyaltyProgressVizProps) {
  const t = TRANSLATIONS[lang];
  const overallPercent = Math.min(100, Math.round((points / mealTarget) * 100));
  const drinkPercentPos = Math.round((drinkTarget / mealTarget) * 100);
  const drinkUnlocked = points >= drinkTarget;
  const mealUnlocked = points >= mealTarget;

  const recentPointOrders = orders
    .slice(0, 4)
    .map((ord) => ({
      id: ord.id,
      total: Math.round(Math.max(0, Number(ord.total || 0))),
      earned: Math.floor(Math.max(0, Number(ord.total || 0)) / 10),
    }))
    .filter((o) => o.earned > 0);

  return (
    <div className="p-5 rounded-xl bg-[#F2EDE6]/75 border border-[#E4DDD3] space-y-5">
      {/* Header Row with Percentage Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#231914]">
            <Sparkles className="w-4 h-4 text-[#9A5B25]" />
            <span>{t.activity.loyalty.milestoneTrackTitle}</span>
          </div>
          <p className="text-[11px] text-[#5C4D44]">{t.activity.loyalty.milestoneTrackDesc}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-[#E4DDD3] text-xs font-bold tabular-nums text-[#231914]">
            {points} / {mealTarget} {t.activity.loyalty.pointsUnit}
          </span>
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-bold tabular-nums ${
              mealUnlocked
                ? 'bg-[#4A644B] text-white'
                : 'bg-[#9A5B25] text-white'
            }`}
          >
            {overallPercent}%
          </span>
        </div>
      </div>

      {/* Dynamic Multi-Milestone Progress Bar */}
      <div className="space-y-3 pt-1">
        <div className="relative pt-2 pb-1">
          <div
            role="progressbar"
            aria-label={t.activity.loyalty.milestoneTrackTitle}
            aria-valuemin={0}
            aria-valuemax={mealTarget}
            aria-valuenow={Math.min(points, mealTarget)}
            className="h-3.5 w-full rounded-full bg-[#E4DDD3] overflow-hidden relative"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${overallPercent}%` }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className={`h-full rounded-full ${
                mealUnlocked
                  ? 'bg-[#4A644B]'
                  : drinkUnlocked
                  ? 'bg-gradient-to-r rtl:bg-gradient-to-l from-[#9A5B25] to-[#4A644B]'
                  : 'bg-[#9A5B25]'
              }`}
            />
          </div>

          {/* Drink Milestone Pin at 37.5% (150 / 400) */}
          <div
            className="absolute top-0 -translate-x-1/2 rtl:translate-x-1/2 flex flex-col items-center"
            style={{ insetInlineStart: `${drinkPercentPos}%` }}
          >
            <div
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-sm transition-colors ${
                drinkUnlocked
                  ? 'bg-[#4A644B] border-[#FFFFFF] text-white'
                  : 'bg-[#FFFFFF] border-[#9A5B25] text-[#9A5B25]'
              }`}
              title={`${t.activity.loyalty.drinkRewardTitle} (${drinkTarget} ${t.activity.loyalty.pointsUnit})`}
            >
              {drinkUnlocked ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <Coffee className="w-3.5 h-3.5" />
              )}
            </div>
          </div>

          {/* Meal Milestone Pin at 100% (400 / 400) */}
          <div
            className="absolute top-0 flex flex-col items-center"
            style={{ insetInlineEnd: '0%' }}
          >
            <div
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-sm transition-colors ${
                mealUnlocked
                  ? 'bg-[#4A644B] border-[#FFFFFF] text-white'
                  : 'bg-[#FFFFFF] border-[#231914]/40 text-[#231914]'
              }`}
              title={`${t.activity.loyalty.mealRewardTitle} (${mealTarget} ${t.activity.loyalty.pointsUnit})`}
            >
              {mealUnlocked ? (
                <Award className="w-3.5 h-3.5" />
              ) : (
                <Utensils className="w-3.5 h-3.5" />
              )}
            </div>
          </div>
        </div>

        {/* Milestone Legend Labels */}
        <div className="grid grid-cols-3 text-[11px] gap-2">
          <div className="text-[#5C4D44] font-medium tabular-nums">
            0 {t.activity.loyalty.pointsUnit}
          </div>
          <div className="text-center font-semibold text-[#231914]">
            <span className={drinkUnlocked ? 'text-[#4A644B]' : 'text-[#9A5B25]'}>
              {drinkTarget} {t.activity.loyalty.pointsUnit}
            </span>{' '}
            · {t.activity.loyalty.drinkRewardShort}
          </div>
          <div className="text-end font-semibold text-[#231914]">
            <span className={mealUnlocked ? 'text-[#4A644B]' : 'text-[#231914]'}>
              {mealTarget} {t.activity.loyalty.pointsUnit}
            </span>{' '}
            · {t.activity.loyalty.mealRewardShort}
          </div>
        </div>
      </div>

      {/* Live Recent Order Contributions to Progress */}
      <div className="pt-3 border-t border-[#E4DDD3] space-y-2">
        <div className="text-[11px] font-semibold text-[#5C4D44]">
          {t.activity.loyalty.recentBreakdownLabel}
        </div>
        {recentPointOrders.length === 0 ? (
          <p className="text-xs text-[#5C4D44]">{t.activity.loyalty.noPointsHistory}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recentPointOrders.map((item) => (
              <div
                key={item.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs"
              >
                <span className="font-mono text-[#5C4D44]">
                  #{item.id.slice(0, 6).toUpperCase()}
                </span>
                <span className="text-[#5C4D44] tabular-nums">
                  {item.total} {t.currency}
                </span>
                <span className="font-bold text-[#4A644B] tabular-nums">
                  +{item.earned} {t.activity.loyalty.pointsUnit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
