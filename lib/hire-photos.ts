import { PUBLIC_MEDIA_BUCKET } from './storage-buckets';
import { isAcceptedUpload } from './uploads';

export const MAX_HIRE_PHOTOS = 10;
export const MAX_HIRE_PHOTO_BYTES = 10 * 1024 * 1024;
export const HIRE_PHOTO_REFUSED = 'Photo not accepted. Send a JPG, PNG or WebP photo of 10 MB or less.';
export const HIRE_PHOTO_LIMIT = 'This vehicle already has the maximum number of photos.';

/** Where a rental photo is served from. The route decides who may see it. */
export const hirePhotoSrc = (photoId: string) => `/api/files/hire-photo/${photoId}`;

/** Photos only: the bucket also takes videos, which rental pages cannot show. */
export function isAcceptedHirePhoto(contentType: string, size: number): boolean {
  return contentType.startsWith('image/') && size <= MAX_HIRE_PHOTO_BYTES && isAcceptedUpload(PUBLIC_MEDIA_BUCKET, contentType, size);
}
