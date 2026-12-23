import { PRIVATE_DOCUMENT_BUCKET, PUBLIC_MEDIA_BUCKET, type StorageBucket } from './storage-buckets';

const MB = 1024 * 1024;

interface UploadRule {
  maxBytes: number;
  /** Accepted content type -> the extension the stored file gets. */
  types: Record<string, string>;
  /** Shown to the person uploading. */
  refusal: string;
}

export const UPLOAD_RULES: Record<StorageBucket, UploadRule> = {
  [PRIVATE_DOCUMENT_BUCKET]: {
    maxBytes: 20 * MB,
    types: { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' },
    refusal: 'Fichier non accepté. Envoyez un PDF, JPG ou PNG de 20 Mo maximum.',
  },
  [PUBLIC_MEDIA_BUCKET]: {
    maxBytes: 50 * MB,
    types: {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/quicktime': 'mov',
    },
    refusal: 'Fichier non accepté. Envoyez une photo JPG, PNG ou WebP, ou une vidéo MP4 ou MOV, de 50 Mo maximum.',
  },
};

export function isAcceptedUpload(bucket: StorageBucket, contentType: string, size?: number): boolean {
  const rule = UPLOAD_RULES[bucket];
  if (!Object.hasOwn(rule.types, contentType)) return false;
  return size === undefined || (size > 0 && size <= rule.maxBytes);
}

/**
 * True for a path /api/files/upload-url could have given this person:
 * `{their id}/{file name}`, nothing nested, relative or URL-encoded.
 *
 * The browser reports the path back once the file is sent. Trusting it would
 * let someone attach another person's file to their own record and open it.
 */
export function isOwnUploadPath(path: string, userId: string): boolean {
  const [folder, file, ...rest] = path.split('/');
  return folder === userId && rest.length === 0 && /^(?!\.{1,2}$)[^%?#\\]+$/.test(file ?? '');
}
