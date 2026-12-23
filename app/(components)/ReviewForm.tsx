'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import StarInput from './StarInput';

interface Props {
  entityType: 'listing' | 'hire_listing' | 'hire_booking';
  entityId: string;
  reviewedId: string;
}

export default function ReviewForm({ entityType, entityId, reviewedId }: Props) {
  const t = useTranslations('Shared');
  const apiError = useApiError();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setError(t('pleaseChooseARating'));
      return;
    }
    setLoading(true);
    setError('');

    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity_type: entityType, entity_id: entityId, reviewed_id: reviewedId, rating, title: title || null, comment: comment || null }),
    });

    if (res.ok) {
      setSuccess(true);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(apiError(data.error, t('somethingWentWrong')));
    }
    setLoading(false);
  }

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
        <p className="text-green-700 font-semibold text-sm">{t('thankYouForYourReview')}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-slate-50 rounded-lg border border-slate-200 p-4 space-y-4">
      <h3 className="font-bold text-sm text-slate-800">{t('leaveAReview')}</h3>

      <div>
        <label className="block text-xs text-slate-500 mb-1">{t('rating')}</label>
        <StarInput value={rating} onChange={setRating} />
      </div>

      <div>
        <label className="block text-xs text-slate-500 mb-1">{t('titleOptional')}</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
          placeholder={t('inAWord')}
        />
      </div>

      <div>
        <label className="block text-xs text-slate-500 mb-1">{t('comment')}</label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green resize-none"
          placeholder={t('shareYourExperience')}
        />
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-brand-navy text-white font-semibold py-2.5 rounded-lg hover:bg-brand-navy-dark transition disabled:opacity-50 text-sm"
      >
        {loading ? t('sending') : t('postMyReview')}
      </button>
    </form>
  );
}
