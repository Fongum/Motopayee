interface Props {
  zone: string;
}

const ZONE_STYLES: Record<string, string> = {
  A: 'bg-slate-50 text-slate-700 border-slate-200',
  B: 'bg-slate-50 text-slate-700 border-slate-200',
  C: 'bg-slate-50 text-slate-700 border-slate-200',
};

export default function ZoneBadge({ zone }: Props) {
  const t = useTranslations('Shared');
  const ZONE_LABELS: Record<string, string> = {
    A: t('zoneA'),
    B: t('zoneB'),
    C: t('zoneC'),
  };
  const style = ZONE_STYLES[zone] ?? 'bg-slate-50 text-slate-700 border-slate-200';
  const label = ZONE_LABELS[zone] ?? t('zone3', { zone });

  return (
    <span className={`text-xs border px-2 py-0.5 rounded-full whitespace-nowrap ${style}`}>
      {label}
    </span>
  );
}import { useTranslations } from 'next-intl';

