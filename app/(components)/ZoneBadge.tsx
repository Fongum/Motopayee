interface Props {
  zone: string;
}

const ZONE_STYLES: Record<string, string> = {
  A: 'bg-slate-50 text-slate-700 border-slate-200',
  B: 'bg-slate-50 text-slate-700 border-slate-200',
  C: 'bg-slate-50 text-slate-700 border-slate-200',
};

const ZONE_LABELS: Record<string, string> = {
  A: 'Zone A',
  B: 'Zone B',
  C: 'Zone C',
};

export default function ZoneBadge({ zone }: Props) {
  const style = ZONE_STYLES[zone] ?? 'bg-slate-50 text-slate-700 border-slate-200';
  const label = ZONE_LABELS[zone] ?? `Zone ${zone}`;

  return (
    <span className={`text-xs border px-2 py-0.5 rounded-full whitespace-nowrap ${style}`}>
      {label}
    </span>
  );
}
