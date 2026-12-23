'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useApiError } from '@/i18n/useApiError';
import { MAX_HIRE_PHOTOS, hirePhotoSrc } from '@/lib/hire-photos';

const LONGEST_SIDE = 1600;

/**
 * Redraws the photo smaller, as a JPG. It uses far less mobile data, and
 * leaves behind the GPS position phones store inside photos.
 */
async function preparePhoto(file: File): Promise<Blob | null> {
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return null;
    // A transparent PNG would otherwise turn black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  } catch {
    return null;
  }
}

class PhotoProblem extends Error {}

export default function HirePhotoManager({ listingId, photoIds, vehicle }: { listingId: string; photoIds: string[]; vehicle: string }) {
  const t = useTranslations('HirePhotos');
  const apiError = useApiError();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [busyPhoto, setBusyPhoto] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const busy = progress !== null || busyPhoto !== null;
  const room = MAX_HIRE_PHOTOS - photoIds.length;
  const base = `/api/hire/${listingId}/photos`;

  async function call(url: string, method: string, body?: object) {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new PhotoProblem(apiError(data?.error, t('failed')));
    return data;
  }

  const explain = (cause: unknown) => (cause instanceof PhotoProblem ? cause.message : t('failed'));

  async function addPhotos(files: File[]) {
    if (files.length === 0) return;
    setError('');
    setDone('');
    const chosen = files.slice(0, room);
    const problems: string[] = files.length > room ? [t('tooMany', { max: MAX_HIRE_PHOTOS, count: files.length - room })] : [];
    let added = 0;
    for (const [index, file] of chosen.entries()) {
      setProgress({ current: index + 1, total: chosen.length });
      try {
        const photo = await preparePhoto(file);
        if (!photo) throw new PhotoProblem(t('unreadable'));
        const { signedUrl, path } = await call(`${base}/upload-url`, 'POST', { contentType: photo.type, size: photo.size });
        const sent = await fetch(signedUrl, { method: 'PUT', body: photo, headers: { 'Content-Type': photo.type } });
        if (!sent.ok) throw new PhotoProblem(t('failed'));
        await call(base, 'POST', { storage_path: path });
        added += 1;
      } catch (cause) {
        problems.push(t('fileProblem', { file: file.name, problem: explain(cause) }));
      }
    }
    setProgress(null);
    setError(problems.join('\n'));
    if (added) {
      setDone(t('added', { count: added }));
      router.refresh();
    }
  }

  async function change(photoId: string, method: 'PATCH' | 'DELETE', message: string) {
    setError('');
    setDone('');
    setBusyPhoto(photoId);
    try {
      await call(`${base}/${photoId}`, method);
      setDone(message);
      router.refresh();
    } catch (cause) {
      setError(explain(cause));
    } finally {
      setBusyPhoto(null);
    }
  }

  const small = 'min-h-11 flex-1 px-2 text-sm font-medium disabled:opacity-50';

  return (
    <div>
      {photoIds.length > 0 && (
        <ul className="mb-6 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {photoIds.map((id, index) => (
            <li key={id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="relative aspect-[4/3] bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={hirePhotoSrc(id)} alt={t('photoAlt', { vehicle, number: index + 1 })} className="h-full w-full object-cover" />
                {index === 0 && <span className="absolute left-2 top-2 rounded-md bg-brand-navy px-2 py-1 text-xs font-semibold text-white">{t('main')}</span>}
              </div>
              <div className="flex divide-x divide-slate-200">
                {index > 0 && (
                  <button type="button" disabled={busy} onClick={() => change(id, 'PATCH', t('mainChanged'))} className={`${small} text-brand-navy hover:bg-slate-50`}>
                    {t('makeMain')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  aria-label={t('removeNumber', { number: index + 1 })}
                  onClick={() => change(id, 'DELETE', t('removed'))}
                  className={`${small} text-red-700 hover:bg-red-50`}
                >
                  {t('remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={input}
        type="file"
        multiple
        accept="image/*"
        aria-label={t('choose')}
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          void addPhotos(files);
        }}
      />
      {room > 0 ? (
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-primary w-full disabled:opacity-60 sm:w-auto">
          {progress ? t('sending', progress) : t('choose')}
        </button>
      ) : (
        <p className="text-sm text-slate-600">{t('full', { max: MAX_HIRE_PHOTOS })}</p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{t('advice', { max: MAX_HIRE_PHOTOS })}</p>
      <p role="status" className="mt-3 text-sm font-medium text-green-800">{done}</p>
      {error && <p role="alert" className="mt-3 whitespace-pre-line rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
