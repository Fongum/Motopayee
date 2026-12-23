/**
 * Finds the translation of an error returned by the API.
 *
 * Routes keep answering with plain text, which staff tools and logs rely on.
 * Customer pages look that text up here and show the message in the reader's
 * language (see i18n/useApiError.ts). tests/api-errors.test.ts fails when a
 * customer route returns text that is missing from this file.
 */

const EXACT: Record<string, string[]> = {
  signInRequired: ['Authentication required.', 'Not authenticated.', 'Session expired. Please log in again.'],
  buyerOnly: ['Buyer access required.'],
  sellerOnly: ['Seller access required.'],
  notAllowed: [
    'Admin access required.', 'Field agent access required.', 'Inspector access required.', 'MFI partner access required.',
    'Staff access required.', 'Verifier access required.', 'Staff only.', 'Access denied.', 'Unauthorized', 'Not found or unauthorized',
    'Not allowed to view this payment.', 'Not assigned to this listing.',
  ],
  tooMany: [
    'Too many requests. Please slow down and try again shortly.', 'Trop de requêtes.', 'Trop de messages. Réessayez dans un instant.',
    'Trop de demandes. Réessayez dans un instant.', 'Trop de demandes. Reessayez dans un instant.',
  ],
  wrongLogin: ['Invalid login credentials', 'Invalid credentials.', 'User account not found.', 'User not found.'],
  emailTaken: ['An account with this email already exists.', 'A user with this email address has already been registered'],
  passwordTooShort: ['Password must be at least 8 characters.'],
  mfiInviteOnly: ['MFI partner registration requires an admin-created partner access record.'],
  accountNotCreated: ['Failed to create account.'],
  checkDetails: [
    'Requête invalide.', 'Invalid request.', 'Missing or invalid params.', 'No fields provided.', 'Invalid action', 'Invalid lead details.',
    'Invalid import request data.', 'Invalid inspection request.', 'Invalid acceptance payload.', 'Invalid buyer response.',
    'Invalid document metadata.', 'Invalid contact event.', 'Invalid error report.', 'bucket and path required.', 'doc parameter required.',
    'bucket, filename, and contentType required.', 'reviewed_id or entity_type+entity_id required.', 'Consultation invalide.',
    'Conversation invalide.', 'Message invalide.', 'Annonce invalide.', 'Mise à jour de réservation invalide.', 'Annonce de location invalide.',
    'Réservation invalide.', 'Mise à jour invalide.', 'Demande de paiement invalide.', 'Demande de devis invalide.',
    'Alerte de prix invalide.', 'Avis invalide.', 'Réponse invalide.', 'Recherche enregistrée invalide.', 'Import CSV invalide.',
  ],
  tryAgain: [
    'Failed to load.', 'Failed to save document.', 'Failed to submit application.', 'Failed to create application.',
    'Failed to fetch applications.', 'Failed to save language.', 'Failed to update profile.', 'Failed to load conversations.',
    'Failed to generate signed URL.', 'Failed to generate upload URL.', 'Failed to fetch hire listings.', 'Failed to create import payment record.',
    'Failed to fetch import offers.', 'Failed to create import order.', 'Failed to create import request.', 'Failed to submit inspection request.',
    'Failed to save inspection.', 'Failed to fetch insurance partners.', 'Failed to submit lead.', 'Failed to fetch listings.',
    'Failed to save buyer response.', 'Failed to create payment record.', 'Failed to fetch reviews.', 'Failed to update listing.',
    'Failed to save photo.', 'Failed to delete photo.', 'Failed to submit listing.', 'Failed to create listing.', 'Failed to create vehicle record.',
    'Erreur lors de la création du véhicule.', "Erreur lors de la création de l'annonce.",
  ],
  documentRefused: ['Fichier non accepté. Envoyez un PDF, JPG ou PNG de 20 Mo maximum.'],
  photoRefused: ['Photo not accepted. Send a JPG, PNG or WebP photo of 10 MB or less.'],
  photoLimit: ['This vehicle already has the maximum number of photos.'],
  photoRequired: ['A published vehicle needs at least one photo.'],
  mediaRefused: ['Fichier non accepté. Envoyez une photo JPG, PNG ou WebP, ou une vidéo MP4 ou MOV, de 50 Mo maximum.'],
  paymentUnavailable: ['Unknown MTN error', 'MTN MoMo credentials not configured or token fetch failed.', 'MTN MoMo credentials not configured.'],
  notFound: [
    'Not found', 'Not found.', 'Application not found.', 'Document not found.', 'Booking not found', 'Import document not found.',
    'Import payment not found.', 'Import offer not found.', 'Import order not found.', 'Quote not found.', 'Offer not found.',
    'Payment not found.', 'Listing not found.', 'Avis non trouvé.', 'Partenaire non trouvé.', 'Photo not found.',
  ],
  listingUnavailable: ['Listing not available.', 'Listing not available', 'This listing is no longer active.'],
  applicationClosed: ['Application is finalized.', 'Application is closed.'],
  applicationSubmitted: ['Application already submitted.'],
  applicationExists: ['You already have an application for this listing.'],
  notFinanceable: ['Only Finance eligible listings can receive financing requests.'],
  applicationNotApproved: ['Application not found or not in approved status.'],
  offerGone: ['This offer is no longer available.', 'Selected import offer is no longer available.'],
  messageSelf: ['Cannot message yourself.'],
  bookOwn: ['Cannot book your own listing'],
  datesTaken: ['Dates conflict with an existing booking'],
  noDriver: ['This listing does not offer driver service'],
  driverRequired: ['This listing requires a driver'],
  cannotEdit: ['Cannot edit in current status', 'Can only update draft listings.'],
  cannotCancel: ['Can only cancel pending or confirmed bookings'],
  ownerOnly: [
    'Only owner can complete active bookings', 'Only owner can confirm pending bookings', 'Only owner can start confirmed bookings',
    'Only the seller can request an inspection for their own listing.',
  ],
  quoteUnavailable: ['Only active sent quotes can be accepted.', 'Quote not available to this buyer.', 'This quote is missing a reservation deposit amount.'],
  quoteExpired: ['This quote has expired.'],
  paymentInProgress: ['A payment is already in progress for this application.'],
  paymentDone: ['This payment has already been completed.'],
  alertExists: ['Alerte déjà configurée.'],
  badReferral: ['Code de parrainage invalide.'],
  referralUsed: ['Code déjà utilisé.'],
  ownReferral: ['Vous ne pouvez pas utiliser votre propre code.'],
  replyNotYours: ['Seul le vendeur/propriétaire peut répondre.'],
  alreadyReplied: ['Vous avez déjà répondu à cet avis.'],
  reviewTooEarly: ['La réservation doit être terminée pour laisser un avis.'],
  renterOnly: ['Seul le locataire peut laisser un avis.'],
  alreadyReviewed: ['Vous avez déjà laissé un avis.'],
  reviewSelf: ['Vous ne pouvez pas vous noter vous-même.'],
  listingSubmitted: ['Listing already submitted.'],
  tooManyRows: ['Maximum 100 rows per upload.'],
  noRows: ['No rows found. Include a header row.'],
};

/** Text with a changing part. `value` is filled from the first group. */
const PATTERNS: [RegExp, string][] = [
  [/^Minimum hire period is (\d+) days$/, 'minDays'],
  [/^Maximum hire period is (\d+) days$/, 'maxDays'],
  [/ already paid\.$/, 'paymentDone'],
  [/ payment is already in progress\.$/, 'paymentInProgress'],
  [/ is not available for an order in status /, 'paymentWrongStage'],
  [/^This order does not have a .* amount configured\.$/, 'amountNotSet'],
  [/^Failed to (?:create profile|link account): /, 'accountNotCreated'],
  [/^Champs manquants: (.+)$/, 'rowMissing'],
  [/^Année invalide: (.*)$/, 'rowYear'],
  [/^Kilométrage invalide: (.*)$/, 'rowMileage'],
  [/^Prix invalide: (.*)$/, 'rowPrice'],
  [/^Type carburant invalide: (.*)$/, 'rowFuel'],
  [/^Transmission invalide: (.*)$/, 'rowGearbox'],
  [/^Zone invalide \(A\/B\/C\): (.*)$/, 'rowZone'],
];

const BY_TEXT = new Map(Object.entries(EXACT).flatMap(([key, texts]) => texts.map((text) => [text, key] as const)));

export const API_ERROR_KEYS = Array.from(new Set([...Object.keys(EXACT), ...PATTERNS.map(([, key]) => key)]));

export function findApiError(text: unknown): { key: string; value?: string } | null {
  if (typeof text !== 'string') return null;
  const key = BY_TEXT.get(text);
  if (key) return { key };
  for (const [re, patternKey] of PATTERNS) {
    const match = re.exec(text);
    if (match) return { key: patternKey, value: match[1] };
  }
  return null;
}
