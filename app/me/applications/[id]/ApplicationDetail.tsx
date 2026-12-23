'use client';

import { useApiError } from '@/i18n/useApiError';
import { useLocale, useTranslations } from 'next-intl';
import LegalNote from '@/app/(components)/LegalNote';
import { formatDate, formatXAF } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import type { FinancingApplication, MFIApplicationOffer } from '@/lib/types';

interface Props {
  application: FinancingApplication & {
    offers?: Array<MFIApplicationOffer & { institution?: { name: string; code: string } | null }>;
  };
}

export default function ApplicationDetail({ application: initial }: Props) {
  const t = useTranslations('AccountForm');
  const apiError = useApiError();
  const locale = useLocale();
  const STEPS = [
    { key: 'draft', label: t('draft') },
    { key: 'submitted', label: t('submitted') },
    { key: 'docs_pending', label: t('documentsNeeded') },
    { key: 'docs_received', label: t('documentsReceived') },
    { key: 'under_review', label: t('underReview') },
    { key: 'approved', label: t('approved') },
    { key: 'disbursed', label: t('financed') },
  ];
  const router = useRouter();
  const [app, setApp] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [respondingOfferId, setRespondingOfferId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const listing = app.listing as { asking_price: number; zone: string; vehicle?: { make: string; model: string; year: number } } | undefined;
  const vehicle = listing?.vehicle;
  const offers = app.offers ?? [];
  const visibleOffers = offers.filter((offer) => ['accepted', 'shortlisted', 'submitted'].includes(offer.status));

  const currentStepIdx = STEPS.findIndex((s) => s.key === app.status);
  const isFinal = ['approved', 'rejected', 'disbursed', 'withdrawn'].includes(app.status);
  const canSubmit = app.status === 'draft';

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    const res = await fetch(`/api/applications/${app.id}/submit`, { method: 'POST' });
    if (!res.ok) {
      const d = await res.json();
      setError(apiError(d.error, t('weCouldNotSubmitYour')));
      setSubmitting(false);
      return;
    }
    const d = await res.json();
    setApp(d.application);
    setSubmitting(false);
    router.refresh();
  }

  async function handleOfferResponse(offerId: string, buyerResponse: 'interested' | 'not_interested') {
    setRespondingOfferId(offerId);
    setError('');

    const res = await fetch(`/api/mfi-offers/${offerId}/buyer-response`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyer_response: buyerResponse }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(apiError(data?.error, t('weCouldNotSaveYour')));
      setRespondingOfferId(null);
      return;
    }

    setApp((current) => ({
      ...current,
      offers: (current.offers ?? []).map((offer) => (
        offer.id === offerId
          ? {
              ...offer,
              buyer_response: data.offer.buyer_response,
              buyer_responded_at: data.offer.buyer_responded_at,
            }
          : offer
      )),
    }));
    setRespondingOfferId(null);
    router.refresh();
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>, docType: string) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');

    // 1. Get signed upload URL
    const urlRes = await fetch('/api/files/upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bucket: 'documents-private', filename: file.name, contentType: file.type, size: file.size }),
    });

    if (!urlRes.ok) {
      const data = urlRes.status === 400 ? await urlRes.json().catch(() => null) : null;
      setError(apiError(data?.error, t('weCouldNotPrepareThe')));
      setUploading(false);
      return;
    }

    const { signedUrl, path } = await urlRes.json();

    // 2. Upload file
    const uploadRes = await fetch(signedUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
    });

    if (!uploadRes.ok) {
      setError(t('theUploadFailed'));
      setUploading(false);
      return;
    }

    // 3. Save metadata
    const metaRes = await fetch(`/api/applications/${app.id}/docs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doc_type: docType,
        storage_path: path,
        bucket: 'documents-private',
        filename: file.name,
        content_type: file.type,
        file_size_bytes: file.size,
      }),
    });

    if (!metaRes.ok) {
      setError(t('theDocumentWasUploadedBut'));
    }

    setUploading(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h1 className="text-xl font-bold text-gray-900 mb-1">
          {vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : t('financingApplication')}
        </h1>
        {listing && (
          <p className="text-gray-500 text-sm">{t('zone', { askingprice: formatXAF(listing.asking_price, locale), zone: listing.zone })}</p>
        )}
        {app.status === 'disbursed' && app.disbursed_at && (
          <div className="mt-4 rounded-xl border border-green-100 bg-green-50 p-4">
            <p className="text-sm font-semibold text-green-800">{t('financingPaidOut')}</p>
            <p className="mt-1 text-sm text-green-700">
              {t('yourFinancingWasPaidOut', { value: formatDate(app.disbursed_at, locale) })}
            </p>
          </div>
        )}
      </div>

      {visibleOffers.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="font-semibold text-gray-900">{t('repliesFromPartnerMfis')}</h2>
              <p className="text-sm text-gray-500 mt-1">
                {t('motopayeeComparesTheTermsAnd')}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 whitespace-nowrap">
              {t('other', { visibleOffers: visibleOffers.length })}
            </span>
          </div>
          <div className="space-y-3">
            {visibleOffers.map((offer) => {
              const statusLabel =
                offer.status === 'accepted'
                  ? t('offerChosenByMotopayee')
                  : offer.status === 'shortlisted'
                    ? t('shortlistedOffer')
                    : t('offerReceived');
              return (
                <div key={offer.id} className="border border-gray-100 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {offer.institution?.name ?? t('partnerMfi')}
                      </p>
                      {offer.institution?.code && (
                        <p className="text-xs text-gray-400">{offer.institution.code}</p>
                      )}
                    </div>
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap ${
                      offer.status === 'accepted'
                        ? 'bg-green-100 text-green-700'
                        : offer.status === 'shortlisted'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-600'
                    }`}>
                      {statusLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-400">{t('proposedDownPayment')}</p>
                      <p className="font-semibold text-gray-800">
                        {offer.proposed_down_payment_percent != null ? `${offer.proposed_down_payment_percent}%` : t('toBeConfirmed')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">{t('proposedTerm')}</p>
                      <p className="font-semibold text-gray-800">
                        {offer.proposed_tenor_months != null ? t('termMonths', { count: offer.proposed_tenor_months }) : t('toBeConfirmed')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">{t('indicativeRate')}</p>
                      <p className="font-semibold text-gray-800">
                        {offer.proposed_interest_rate_percent != null ? `${offer.proposed_interest_rate_percent}%` : t('toBeConfirmed')}
                      </p>
                    </div>
                  </div>
                  {offer.notes && (
                    <p className="text-sm text-gray-500 mt-3 border-t border-gray-100 pt-3">{offer.notes}</p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                    {offer.buyer_response && (
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                        offer.buyer_response === 'interested'
                          ? 'bg-green-50 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {offer.buyer_response === 'interested' ? t('youAreInterested') : t('notInterested')}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOfferResponse(offer.id, 'interested')}
                      disabled={respondingOfferId !== null || offer.buyer_response === 'interested'}
                      className="rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 transition hover:bg-green-100 disabled:opacity-50"
                    >
                      {respondingOfferId === offer.id ? '...' : t('iAmInterested')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOfferResponse(offer.id, 'not_interested')}
                      disabled={respondingOfferId !== null || offer.buyer_response === 'not_interested'}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      {t('notInterested')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Status stepper */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="font-semibold text-gray-900 mb-4">{t('applicationStatus')}</h2>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {STEPS.filter((s) => !['docs_pending', 'docs_received'].includes(s.key) || currentStepIdx >= STEPS.findIndex((x) => x.key === s.key)).map((step, idx) => {
            const stepIdx = STEPS.findIndex((s) => s.key === step.key);
            const done = stepIdx < currentStepIdx;
            const current = stepIdx === currentStepIdx;
            return (
              <div key={step.key} className="flex items-center gap-1 flex-shrink-0">
                {idx > 0 && <div className={`w-8 h-0.5 ${done || current ? 'bg-[#3d9e3d]' : 'bg-gray-200'}`} />}
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  done ? 'bg-[#3d9e3d] text-white' :
                  current ? 'bg-[#2d8a2d] text-white ring-2 ring-[#3d9e3d]/30' :
                  'bg-gray-100 text-gray-400'
                }`}>
                  {done ? '✓' : idx + 1}
                </div>
                <span className={`text-xs whitespace-nowrap ${current ? 'text-blue-700 font-semibold' : 'text-gray-500'}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {app.status === 'rejected' && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
            {t('applicationDeclined')} {app.notes && <span>{app.notes}</span>}
          </div>
        )}
        {app.status === 'approved' && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4 text-green-700 text-sm">
            {t('congratulationsYourFinancingIsApproved')}
          </div>
        )}
        {app.status === 'disbursed' && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4 text-green-700 text-sm">
            {t('financingPaidOut2', { part: app.disbursed_at ? t('date', { value: formatDate(app.disbursed_at, locale) }) : '' })}
          </div>
        )}
      </div>

      {/* Documents */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="font-semibold text-gray-900 mb-4">{t('documentsNeeded')}</h2>
        <LegalNote kind="documents" className="mb-4" />
        <div className="space-y-3">
          {[
            { type: 'id_national', label: t('nationalIdOrPassport') },
            { type: 'income_proof', label: t('proofOfIncome') },
            { type: 'bank_statement', label: t('bankStatement3Months') },
            { type: 'utility_bill', label: t('proofOfAddress') },
          ].map((doc) => {
            const uploaded = app.documents?.find((d) => d.doc_type === doc.type);
            return (
              <div key={doc.type} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{doc.label}</p>
                  {uploaded && <p className="text-xs text-green-600 mt-0.5">✓ {uploaded.filename}</p>}
                </div>
                {!isFinal && (
                  <label className="cursor-pointer">
                    <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition">
                      {uploaded ? t('replace') : t('upload')}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleUpload(e, doc.type)}
                      disabled={uploading}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">{error}</div>
      )}

      {canSubmit && (
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full bg-[#3d9e3d] text-white font-semibold py-3 rounded-xl hover:bg-[#2d8a2d] disabled:opacity-50 transition shadow-sm"
        >
          {submitting ? t('submitting') : t('submitApplication')}
        </button>
      )}
    </div>
  );
}
