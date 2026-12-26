// ============================================================
// MotoPayee — Shared TypeScript Types
// ============================================================

// --------------- Roles ---------------
export type Role =
  | 'buyer'
  | 'seller_individual'
  | 'seller_dealer'
  | 'field_agent'
  | 'inspector'
  | 'verifier'
  | 'mfi_partner'
  | 'admin';

export type SellerRole = 'seller_individual' | 'seller_dealer';
export type StaffRole = 'field_agent' | 'inspector' | 'verifier' | 'admin';

// --------------- Profile ---------------
export interface Profile {
  id: string;
  auth_id: string | null;
  email: string;
  full_name: string | null;
  phone: string | null;
  city: string | null;
  zone: string | null;
  role: Role;
  status: 'active' | 'inactive' | 'suspended';
  is_verified: boolean;
  mfi_institution_id: string | null;
  avg_rating: number | null;
  total_reviews: number;
  last_login_at: string | null;
  preferred_language: 'fr' | 'en' | null;
  created_at: string;
  updated_at: string;
}

// --------------- Favourite ---------------
export interface Favourite {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
  listing?: Listing;
}

// --------------- MFI Institution ---------------
export interface MFIInstitution {
  id: string;
  name: string;
  code: string;
  contact_email: string | null;
  contact_phone: string | null;
  city: string | null;
  active: boolean;
  created_at: string;
}

// --------------- Dealer ---------------
export interface Dealer {
  id: string;
  profile_id: string;
  dealer_name: string;
  dealer_code: string | null;
  address: string | null;
  city: string | null;
  zone: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  verified: boolean;
  created_at: string;
}

// --------------- Vehicle ---------------
export type ConditionGrade = 'A' | 'B' | 'C' | 'D';
export type FuelType = 'petrol' | 'diesel' | 'electric' | 'hybrid' | 'other';
export type TransmissionType = 'manual' | 'automatic' | 'other';

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  mileage_km: number;
  fuel_type: FuelType;
  transmission: TransmissionType;
  color: string | null;
  vin: string | null;
  engine_cc: number | null;
  seats: number | null;
  condition_grade: ConditionGrade | null;
  inspection_notes: string | null;
  created_at: string;
}

// --------------- Listing Status ---------------
export type ListingStatus =
  | 'draft'
  | 'ownership_submitted'
  | 'ownership_verified'
  | 'media_done'
  | 'inspection_scheduled'
  | 'inspected'
  | 'pricing_review'
  | 'published'
  | 'sold'
  | 'withdrawn';

// --------------- Listing ---------------
export interface Listing {
  id: string;
  vehicle_id: string;
  seller_id: string;
  dealer_id: string | null;
  status: ListingStatus;
  asking_price: number;
  suggested_price: number | null;
  mve_low: number | null;
  mve_high: number | null;
  price_band: 'green' | 'yellow' | 'red' | null;
  zone: string;
  city: string | null;
  description: string | null;
  financeable: boolean;
  published_at: string | null;
  sold_at: string | null;
  // Assignments
  field_agent_id: string | null;
  inspector_id: string | null;
  verifier_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  vehicle?: Vehicle;
  /** `dealers` is embedded as `dealers!profile_id(verified)` for the Trusted Dealer badge. */
  seller?: Profile & { dealers?: Array<{ verified: boolean }> | null };
  media?: MediaAsset[];
  /**
   * Attached separately, never embedded: documents is polymorphic
   * (entity_type/entity_id) so PostgREST cannot join it. Present only where a
   * caller fetched it, which is why the documents badge appears on the detail
   * page and not on grid cards.
   */
  documents?: Array<{ id: string; doc_type: string; filename: string | null; verified: boolean }>;
}

// --------------- Media Asset ---------------
export type MediaAssetType = 'photo' | 'video';

export interface MediaAsset {
  id: string;
  listing_id: string;
  asset_type: MediaAssetType;
  storage_path: string;
  bucket: string;
  display_order: number;
  caption: string | null;
  uploaded_by: string;
  created_at: string;
}

// --------------- Inspection ---------------
export interface Inspection {
  id: string;
  listing_id: string;
  inspector_id: string;
  condition_grade: ConditionGrade;
  financeable: boolean;
  report_json: Record<string, unknown>;
  repair_estimate_low: number | null;
  repair_estimate_high: number | null;
  notes: string | null;
  inspected_at: string;
  created_at: string;
}

export type InspectionRequestType = 'buyer_requested' | 'seller_package' | 'finance_check';
export type InspectionRequestStatus =
  | 'submitted'
  | 'contacted'
  | 'quoted'
  | 'paid'
  | 'scheduled'
  | 'completed'
  | 'cancelled';

export interface InspectionRequest {
  id: string;
  listing_id: string;
  requester_id: string | null;
  requester_name: string;
  requester_phone: string;
  requester_email: string | null;
  request_type: InspectionRequestType;
  status: InspectionRequestStatus;
  fee_xaf: number;
  preferred_window: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  listing?: Listing;
  requester?: Profile;
}

// --------------- Financing Application Status ---------------
export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'docs_pending'
  | 'docs_received'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'disbursed'
  | 'withdrawn';

// --------------- Income Grade ---------------
export type IncomeGrade = 'A' | 'B' | 'C' | 'D';

// --------------- Financing Application ---------------
export interface FinancingApplication {
  id: string;
  listing_id: string;
  buyer_id: string;
  verifier_id: string | null;
  status: ApplicationStatus;
  income_grade: IncomeGrade | null;
  down_payment_percent: number | null;
  max_tenor: number | null;
  manual_review_required: boolean;
  notes: string | null;
  submitted_at: string | null;
  mfi_institution_id: string | null;
  follow_up_status: 'none' | 'call_needed' | 'contacted' | 'waiting_buyer' | 'waiting_mfi' | 'closed';
  follow_up_notes: string | null;
  next_follow_up_at: string | null;
  follow_up_actor_id: string | null;
  follow_up_updated_at: string | null;
  decided_at: string | null;
  disbursed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  listing?: Listing;
  buyer?: Profile;
  documents?: Document[];
}

export type MFIOfferStatus = 'submitted' | 'shortlisted' | 'accepted' | 'declined' | 'withdrawn';
export type MFIOfferBuyerResponse = 'interested' | 'not_interested';

export interface MFIApplicationOffer {
  id: string;
  application_id: string;
  mfi_institution_id: string;
  responder_id: string | null;
  status: MFIOfferStatus;
  proposed_down_payment_percent: number | null;
  proposed_tenor_months: number | null;
  proposed_interest_rate_percent: number | null;
  buyer_response: MFIOfferBuyerResponse | null;
  buyer_responded_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  application?: FinancingApplication;
  institution?: MFIInstitution;
  responder?: Profile;
}

export type FinanceCommissionStatus = 'expected' | 'invoiced' | 'paid' | 'waived';

export interface FinanceCommission {
  id: string;
  application_id: string;
  listing_id: string | null;
  buyer_id: string | null;
  mfi_institution_id: string | null;
  vehicle_value_xaf: number;
  commission_rate_percent: number;
  commission_amount_xaf: number;
  status: FinanceCommissionStatus;
  due_at: string | null;
  paid_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// --------------- Document ---------------
export type DocumentType =
  | 'ownership_title'
  | 'id_national'
  | 'id_passport'
  | 'income_proof'
  | 'bank_statement'
  | 'utility_bill'
  | 'other';

export interface Document {
  id: string;
  entity_type: 'listing' | 'application';
  entity_id: string;
  uploader_id: string;
  doc_type: DocumentType;
  storage_path: string;
  bucket: string;
  filename: string;
  content_type: string;
  file_size_bytes: number | null;
  verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

// --------------- Zone Rule ---------------
export type ZoneCode = 'A' | 'B' | 'C';

export interface ZoneRule {
  id: string;
  zone: ZoneCode;
  income_grade: IncomeGrade;
  vehicle_price_band: 'green' | 'yellow' | 'red';
  condition_grade: ConditionGrade;
  financeable: boolean;
  down_payment_percent: number;
  max_tenor_months: number;
  manual_review_required: boolean;
  created_at: string;
  updated_at: string;
}

// --------------- Payment ---------------
export type PaymentStatus = 'pending' | 'processing' | 'successful' | 'failed' | 'cancelled';
export type PaymentProvider = 'mtn_momo' | 'orange_money' | 'cash' | 'bank_transfer';
export type PaymentType = 'down_payment' | 'monthly' | 'fee' | 'inspection_fee';

export interface Payment {
  id: string;
  application_id: string | null;
  inspection_request_id: string | null;
  buyer_id: string | null;
  amount: number;
  currency: string;
  payment_type: PaymentType;
  provider: PaymentProvider;
  phone: string;
  external_ref: string | null;
  status: PaymentStatus;
  initiated_at: string;
  completed_at: string | null;
  meta: Record<string, unknown>;
  created_at: string;
}

// --------------- Import Request ---------------
export type ImportRequestMode = 'offer' | 'custom';
export type ImportBodyType = 'sedan' | 'suv' | 'pickup' | 'hatchback' | 'van' | 'coupe' | 'wagon' | 'other';
export type ImportRequestStatus =
  | 'draft'
  | 'submitted'
  | 'reviewing'
  | 'quoted'
  | 'accepted'
  | 'cancelled'
  | 'expired';

export interface ImportRequest {
  id: string;
  buyer_id: string;
  offer_id: string | null;
  mode: ImportRequestMode;
  source_country: string;
  make: string;
  model: string | null;
  year_min: number | null;
  year_max: number | null;
  budget_max_xaf: number;
  body_type: ImportBodyType | null;
  fuel_type: FuelType | null;
  transmission: TransmissionType | null;
  color_preferences: string | null;
  notes: string | null;
  status: ImportRequestStatus;
  created_at: string;
  updated_at: string;
  buyer?: Profile;
  offer?: ImportOffer;
  quotes?: ImportQuote[];
}

// --------------- Import Offer ---------------
export type ImportOfferStatus = 'draft' | 'active' | 'reserved' | 'withdrawn' | 'expired';
export type ImportSourceType = 'auction' | 'dealer' | 'private';

export interface ImportOffer {
  id: string;
  partner_name: string;
  source_country: string;
  source_type: ImportSourceType;
  external_ref: string | null;
  external_url: string | null;
  lot_number: string | null;
  status: ImportOfferStatus;
  headline: string;
  make: string;
  model: string;
  year: number;
  mileage_km: number | null;
  fuel_type: FuelType | null;
  transmission: TransmissionType | null;
  color: string | null;
  vin_last6: string | null;
  title_status: string | null;
  condition_summary: string | null;
  damage_summary: string | null;
  vehicle_price: number;
  auction_fee: number;
  inland_transport_fee: number;
  shipping_fee: number;
  insurance_fee: number;
  documentation_fee: number;
  motopayee_fee: number;
  estimated_customs_fee: number;
  estimated_port_fee: number;
  total_estimated_xaf: number;
  cover_image_url: string | null;
  media_json: Array<Record<string, unknown>>;
  auction_end_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// --------------- Import Quote ---------------
export type ImportQuoteStatus =
  | 'draft'
  | 'sent'
  | 'superseded'
  | 'expired'
  | 'accepted'
  | 'rejected';

export interface ImportQuote {
  id: string;
  request_id: string;
  partner_name: string;
  currency: string;
  fx_rate_to_xaf: number | null;
  vehicle_price: number;
  auction_fee: number;
  inland_transport_fee: number;
  shipping_fee: number;
  insurance_fee: number;
  documentation_fee: number;
  motopayee_fee: number;
  estimated_customs_fee: number;
  estimated_port_fee: number;
  total_estimated_xaf: number;
  reservation_deposit_amount: number;
  quote_terms: string | null;
  expires_at: string;
  quote_version: number;
  status: ImportQuoteStatus;
  created_by: string;
  created_at: string;
}

// --------------- Import Order ---------------
export type ClearingMode = 'self_clear' | 'broker_assist';
export type ImportOrderStatus =
  | 'quote_sent'
  | 'deposit_pending'
  | 'deposit_paid'
  | 'purchase_authorized'
  | 'purchased'
  | 'docs_pending'
  | 'shipping_booked'
  | 'in_transit'
  | 'arrived_cameroon'
  | 'ready_for_clearing'
  | 'clearing_in_progress'
  | 'completed'
  | 'cancelled'
  | 'refund_pending'
  | 'refunded'
  | 'disputed';

export interface ImportOrder {
  id: string;
  buyer_id: string;
  request_id: string;
  accepted_quote_id: string;
  partner_name: string;
  status: ImportOrderStatus;
  clearing_mode: ClearingMode;
  destination_port: string | null;
  destination_city: string | null;
  reservation_deposit_amount: number | null;
  purchase_amount_due: number | null;
  shipping_amount_due: number | null;
  final_amount_due: number | null;
  currency: string;
  fx_rate_locked: number | null;
  buyer_acknowledged_terms: boolean;
  purchased_at: string | null;
  arrived_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
  accepted_quote?: ImportQuote;
  buyer?: Profile;
  request?: ImportRequest;
  shipments?: ImportShipment[];
  documents?: ImportDocument[];
}

// --------------- Import Payment ---------------
export type ImportPaymentType =
  | 'reservation_deposit'
  | 'purchase_balance'
  | 'shipping_fee'
  | 'service_fee'
  | 'refund';

export interface ImportPayment {
  id: string;
  order_id: string;
  buyer_id: string;
  amount: number;
  currency: string;
  payment_type: ImportPaymentType;
  provider: PaymentProvider | 'cash' | 'bank_transfer';
  phone: string;
  external_ref: string | null;
  status: PaymentStatus;
  initiated_at: string;
  completed_at: string | null;
  meta: Record<string, unknown>;
  created_at: string;
}

// --------------- Import Shipment ---------------
export type ImportShipmentStatus = 'draft' | 'booked' | 'departed' | 'arrived' | 'released' | 'closed';

export interface ImportShipment {
  id: string;
  order_id: string;
  carrier_name: string;
  container_type: string | null;
  container_no: string | null;
  booking_ref: string | null;
  bill_of_lading_no: string | null;
  port_of_loading: string | null;
  port_of_discharge: string | null;
  etd: string | null;
  eta: string | null;
  actual_departure_at: string | null;
  actual_arrival_at: string | null;
  status: ImportShipmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// --------------- Import Document ---------------
export type ImportDocumentType =
  | 'auction_invoice'
  | 'bill_of_sale'
  | 'title'
  | 'partner_condition_report'
  | 'export_certificate'
  | 'insurance_certificate'
  | 'bill_of_lading'
  | 'ectn'
  | 'fimex_record'
  | 'customs_notice'
  | 'delivery_note'
  | 'other';

export interface ImportDocument {
  id: string;
  order_id: string;
  shipment_id: string | null;
  uploader_id: string;
  doc_type: ImportDocumentType;
  storage_path: string;
  bucket: string;
  filename: string;
  content_type: string;
  file_size_bytes: number | null;
  verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

// --------------- Audit Log ---------------
export interface AuditLog {
  id: string;
  actor_id: string;
  actor_email: string;
  actor_role: Role;
  action: string;
  entity_type: string;
  entity_id: string;
  meta: Record<string, unknown>;
  created_at: string;
}

// --------------- Eligibility Result ---------------
export interface EligibilityResult {
  financeable: boolean;
  down_payment_percent: number;
  max_tenor: number;
  manual_review_required: boolean;
}

// --------------- MVE Result ---------------
export interface MVEResult {
  mve_low: number;
  mve_high: number;
  suggested_price: number;
}

export type PriceBand = 'green' | 'yellow' | 'red';

// --------------- Hire Feature ---------------
export type HireType = 'self_drive' | 'with_driver' | 'both';
export type HireListingStatus = 'draft' | 'pending_review' | 'published' | 'suspended' | 'withdrawn';
export type HireAvailability = 'available' | 'hired_out' | 'maintenance' | 'unavailable';
export type HireBookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'disputed';
export type HirePaymentStatus = 'unpaid' | 'deposit_paid' | 'fully_paid' | 'refunded';

export interface HireListing {
  id: string;
  owner_id: string;
  dealer_id: string | null;
  // Vehicle
  make: string;
  model: string;
  year: number;
  fuel_type: FuelType;
  transmission: TransmissionType;
  color: string | null;
  seats: number;
  engine_cc: number | null;
  plate_number: string | null;
  // Hire config
  hire_type: HireType;
  daily_rate: number;
  weekly_rate: number | null;
  monthly_rate: number | null;
  deposit_amount: number;
  driver_daily_rate: number | null;
  mileage_limit_per_day_km: number | null;
  extra_km_charge: number | null;
  min_hire_days: number;
  max_hire_days: number | null;
  // Location
  city: string;
  zone: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  // Details
  description: string | null;
  conditions: string | null;
  features: string[];
  insurance_included: boolean;
  // Status
  status: HireListingStatus;
  availability: HireAvailability;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  owner?: Profile;
  media?: HireListingMedia[];
}

export interface HireListingMedia {
  id: string;
  hire_listing_id: string;
  asset_type: MediaAssetType;
  storage_path: string;
  bucket: string;
  display_order: number;
  caption: string | null;
  uploaded_by: string;
  created_at: string;
}

export interface HireBooking {
  id: string;
  hire_listing_id: string;
  renter_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  hire_type: 'self_drive' | 'with_driver';
  daily_rate: number;
  driver_daily_rate: number | null;
  deposit_amount: number;
  total_amount: number;
  pickup_location: string | null;
  dropoff_location: string | null;
  status: HireBookingStatus;
  renter_notes: string | null;
  owner_notes: string | null;
  cancellation_reason: string | null;
  payment_status: HirePaymentStatus;
  payment_provider: string | null;
  payment_phone: string | null;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  hire_listing?: HireListing;
  renter?: Profile;
  owner?: Profile;
}

export type HireServiceFeeStatus = 'expected' | 'invoiced' | 'paid' | 'waived' | 'refunded';

export interface HireServiceFee {
  id: string;
  hire_booking_id: string;
  hire_listing_id: string | null;
  renter_id: string | null;
  owner_id: string | null;
  booking_value_xaf: number;
  fee_rate_percent: number;
  fee_amount_xaf: number;
  status: HireServiceFeeStatus;
  paid_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// --------------- Reviews ---------------
export type ReviewEntityType = 'listing' | 'hire_listing' | 'hire_booking';
export type ReviewStatus = 'published' | 'hidden' | 'flagged';

export interface Review {
  id: string;
  reviewer_id: string;
  reviewed_id: string;
  entity_type: ReviewEntityType;
  entity_id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: ReviewStatus;
  created_at: string;
  updated_at: string;
  reviewer?: Profile;
  reviewed?: Profile;
  response?: ReviewResponse | null;
}

export interface ReviewResponse {
  id: string;
  review_id: string;
  responder_id: string;
  comment: string;
  created_at: string;
  responder?: Profile;
}

// --------------- Saved Searches ---------------
export type NotifyVia = 'sms' | 'whatsapp' | 'none';

export interface SavedSearch {
  id: string;
  user_id: string;
  search_type: 'listing' | 'hire';
  label: string;
  filters: Record<string, string>;
  notify_via: NotifyVia;
  active: boolean;
  last_notified_at: string | null;
  last_match_count: number;
  created_at: string;
  updated_at: string;
}

// --------------- Price Alerts ---------------
export interface PriceAlert {
  id: string;
  user_id: string;
  listing_id: string;
  threshold_price: number;
  active: boolean;
  last_notified_at: string | null;
  created_at: string;
  listing?: Listing;
}

// --------------- Messaging ---------------
export interface Conversation {
  id: string;
  participant_a: string;
  participant_b: string;
  listing_id: string | null;
  hire_listing_id: string | null;
  last_message_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  sender?: Profile;
}

// --------------- Referral Program ---------------
export interface ReferralCode {
  id: string;
  user_id: string;
  code: string;
  total_uses: number;
  reward_balance_xaf: number;
  created_at: string;
}

export interface ReferralUse {
  id: string;
  code_id: string;
  referred_user_id: string;
  reward_xaf: number;
  rewarded: boolean;
  created_at: string;
}

// --------------- Insurance ---------------
export interface InsurancePartner {
  id: string;
  name: string;
  code: string;
  logo_url: string | null;
  products: { type: string; label: string }[];
  active: boolean;
  created_at: string;
}

export type InsuranceQuoteStatus = 'pending' | 'quoted' | 'accepted' | 'expired';

export interface InsuranceQuote {
  id: string;
  partner_id: string;
  user_id: string;
  product_type: string;
  vehicle_value_xaf: number;
  annual_premium_xaf: number;
  listing_id: string | null;
  hire_listing_id: string | null;
  status: InsuranceQuoteStatus;
  created_at: string;
  partner?: InsurancePartner;
}

// --------------- Browsing History ---------------
export interface BrowsingHistory {
  id: string;
  user_id: string;
  entity_type: 'listing' | 'hire_listing';
  entity_id: string;
  viewed_at: string;
}
