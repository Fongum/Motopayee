'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatXAF } from '@/lib/format';
import { useState, useEffect, useRef } from 'react';

interface EligibilityResult {
  financeable: boolean;
  down_payment_percent: number;
  max_tenor: number;
  manual_review_required: boolean;
}

interface Props {
  defaultPrice?: number;
  defaultZone?: string;
  defaultConditionGrade?: string;
  defaultPriceBand?: string;
  compact?: boolean;
}

const TENORS = [6, 12, 18, 24, 36, 48, 60];
const RATES = [
  { value: 12, label: '12%' },
  { value: 15, label: '15%' },
  { value: 18, label: '18%' },
  { value: 24, label: '24%' },
];

/** Standard PMT amortization formula */
function pmt(principal: number, annualRatePct: number, months: number): number {
  if (months <= 0 || principal <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  const factor = Math.pow(1 + r, months);
  return (principal * r * factor) / (factor - 1);
}

export default function FinancingCalculator({
  defaultPrice,
  defaultZone,
  defaultConditionGrade,
  defaultPriceBand,
  compact = false,
}: Props) {
  const t = useTranslations('Shared');
  const locale = useLocale();
  const INCOME_GRADES = [
    { value: 'A', label: t('gradeAOver500000Xafmonth') },
    { value: 'B', label: t('gradeB150000To500000') },
    { value: 'C', label: t('gradeC80000To150000') },
    { value: 'D', label: t('gradeDUnder80000Xafmonth') },
  ];
  const CONDITION_GRADES = [
    { value: 'A', label: t('aExcellent') },
    { value: 'B', label: t('bGood') },
    { value: 'C', label: t('cFair') },
    { value: 'D', label: t('dPoor') },
  ];
  const [price, setPrice] = useState(defaultPrice ?? 0);
  const [zone, setZone] = useState(defaultZone ?? 'A');
  const [incomeGrade, setIncomeGrade] = useState('B');
  const [conditionGrade, setConditionGrade] = useState(defaultConditionGrade ?? 'B');
  const [priceBand] = useState(defaultPriceBand ?? 'green');
  const [downPct, setDownPct] = useState(30);
  const [tenor, setTenor] = useState(24);
  const [rate, setRate] = useState(15);
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(null);
  const [loading, setLoading] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/calculator/eligibility?zone=${zone}&income_grade=${incomeGrade}&price_band=${priceBand}&condition_grade=${conditionGrade}`
        );
        if (res.ok) {
          const data: EligibilityResult = await res.json();
          setEligibility(data);
          if (downPct < data.down_payment_percent) setDownPct(data.down_payment_percent);
          if (tenor > data.max_tenor) setTenor(data.max_tenor);
        }
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zone, incomeGrade, priceBand, conditionGrade]);

  const downAmount = (price * downPct) / 100;
  const loanAmount = Math.max(0, price - downAmount);
  const monthlyPayment = loanAmount > 0 ? pmt(loanAmount, rate, tenor) : 0;
  const totalRepayment = monthlyPayment * tenor;
  const totalInterest = totalRepayment - loanAmount;

  const minDown = eligibility?.down_payment_percent ?? 20;
  const maxTenor = eligibility?.max_tenor ?? 60;
  const isEligible = eligibility ? eligibility.financeable : null;

  return (
    <div className={`bg-white rounded-xl border border-slate-200 overflow-hidden ${compact ? '' : 'shadow-md'}`}>
      {/* Header */}
      <div className={`bg-brand-navy ${compact ? 'px-4 py-3' : 'p-5'}`}>
        <p className={`text-white font-bold ${compact ? 'text-sm' : 'text-xl'}`}>{t('financingCalculator')}</p>
        {!compact && (
          <p className="text-slate-300 text-sm mt-1">{t('estimateYourMonthlyPaymentsIn')}</p>
        )}
      </div>

      <div className={`${compact ? 'p-4' : 'p-5'} space-y-4`}>

        {/* Price input (hidden if defaultPrice is set) */}
        {defaultPrice === undefined && (
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">
              {t('vehiclePriceXaf')}
            </label>
            <input
              type="number"
              value={price || ''}
              onChange={(e) => setPrice(Number(e.target.value))}
              placeholder={t('eg3500000')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            />
          </div>
        )}

        {/* Zone selector (hidden if defaultZone is set) */}
        {defaultZone === undefined && (
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">
              {t('zone')}
            </label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            >
              <option value="A">{t('zoneAMajorCities')}</option>
              <option value="B">{t('zoneBSecondaryTowns')}</option>
              <option value="C">{t('zoneCRural')}</option>
            </select>
          </div>
        )}

        {/* Condition grade selector (hidden if defaultConditionGrade is set) */}
        {defaultConditionGrade === undefined && (
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">
              {t('vehicleCondition')}
            </label>
            <select
              value={conditionGrade}
              onChange={(e) => setConditionGrade(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            >
              {CONDITION_GRADES.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Income grade */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">
            {t('yourMonthlyIncome')}
          </label>
          <select
            value={incomeGrade}
            onChange={(e) => setIncomeGrade(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
          >
            {INCOME_GRADES.map((g) => (
              <option key={g.value} value={g.value}>{g.label}</option>
            ))}
          </select>
        </div>

        {/* Eligibility status */}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-300 animate-pulse" />
            {t('checkingEligibility')}
          </div>
        )}
        {!loading && isEligible === false && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-700 text-sm font-semibold">{t('thisProfileIsNotEligible')}</p>
            <p className="text-red-600 text-xs mt-1">{t('tryAnotherZoneOrA')}</p>
          </div>
        )}
        {!loading && isEligible === true && eligibility?.manual_review_required && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-amber-800 text-sm font-semibold">{t('eligibleIndividualReviewRequired')}</p>
            <p className="text-amber-700 text-xs mt-1">{t('ourTeamWillReviewYour')}</p>
          </div>
        )}
        {!loading && isEligible === true && !eligibility?.manual_review_required && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-green-700 text-sm font-semibold">{t('eligibleForAutomaticFinancing')}</p>
          </div>
        )}

        {/* Calculation section — only renders when price is known */}
        {price > 0 && (
          <>
            {/* Down payment slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{t('downPayment')}</label>
                <span className="text-sm font-bold text-brand-navy">{downPct}% — {formatXAF(downAmount, locale)}</span>
              </div>
              <input
                type="range"
                min={minDown}
                max={70}
                step={5}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-green"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>{t('min', { minDown })}</span>
                <span>{t('max70')}</span>
              </div>
            </div>

            {/* Tenor pills */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">
                {t('repaymentPeriod')}
              </label>
              <div className="flex flex-wrap gap-2">
                {TENORS.filter((n) => n <= maxTenor).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTenor(n)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      tenor === n
                        ? 'bg-brand-navy text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t('months', { t: n })}
                  </button>
                ))}
              </div>
            </div>

            {/* Interest rate pills */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">
                {t('annualInterestRate')}
              </label>
              <div className="flex gap-2">
                {RATES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRate(r.value)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                      rate === r.value
                        ? 'bg-brand-green text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Result card */}
            {monthlyPayment > 0 && (
              <div className="bg-brand-navy rounded-lg p-4 text-white">
                <p className="text-slate-300 text-xs font-semibold uppercase tracking-wide mb-1">
                  {t('estimatedMonthlyPayment')}
                </p>
                <p className="text-3xl font-extrabold mb-3">
                  {formatXAF(monthlyPayment, locale)}
                  <span className="text-base font-normal text-slate-300"> {t('month')}</span>
                </p>
                <div className="grid grid-cols-3 gap-2 border-t border-white/20 pt-3 text-center">
                  <div>
                    <p className="text-xs text-slate-300">{t('amountFinanced')}</p>
                    <p className="text-sm font-bold">{formatXAF(loanAmount, locale)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-300">{t('totalRepaid')}</p>
                    <p className="text-sm font-bold">{formatXAF(totalRepayment, locale)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-300">{t('costOfCredit')}</p>
                    <p className="text-sm font-bold">{formatXAF(totalInterest, locale)}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-3 text-center">
                  {t('estimateOnlySubjectToApproval')}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
