import { useLocale, useTranslations } from 'next-intl';
import { formatDate } from '@/lib/format';
import StarRating from './StarRating';

interface ReviewData {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  created_at: string;
  reviewer?: { full_name: string | null };
  response?: { comment: string; created_at: string; responder?: { full_name: string | null } } | null;
}

export default function ReviewCard({ review }: { review: ReviewData }) {
  const t = useTranslations('Shared');
  const locale = useLocale();
  const date = formatDate(review.created_at, locale, { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4">
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-sm font-semibold text-slate-800">{review.reviewer?.full_name ?? t('user')}</p>
          <p className="text-[11px] text-slate-400">{date}</p>
        </div>
        <StarRating rating={review.rating} />
      </div>
      {review.title && (
        <p className="font-semibold text-sm text-slate-800 mb-1">{review.title}</p>
      )}
      {review.comment && (
        <p className="text-sm text-slate-600 leading-relaxed">{review.comment}</p>
      )}
      {review.response && (
        <div className="mt-3 ml-4 pl-3 border-l-2 border-slate-200">
          <p className="text-xs font-semibold text-slate-600 mb-0.5">
            {t('replyFrom', { fullname: review.response.responder?.full_name ?? t('theSeller') })}
          </p>
          <p className="text-xs text-slate-500">{review.response.comment}</p>
        </div>
      )}
    </div>
  );
}
