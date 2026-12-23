import { isAdminRole } from './auth/roles';

/**
 * Who may open a private document. Being staff is not enough: field agents,
 * inspectors and verifiers work one vehicle or one file at a time, and these
 * are identity papers and bank statements.
 *
 *   application papers  the buyer who sent them, admins, the assigned verifier
 *   vehicle papers      the seller who sent them, admins, staff on that listing
 *   import papers       the buyer of the order, admins
 *
 * Kept free of the Supabase client so the policy can be tested directly.
 */

interface Person {
  id: string;
  role: string;
}

export interface ListingStaff {
  verifier_id?: string | null;
  inspector_id?: string | null;
  field_agent_id?: string | null;
}

export function canOpenApplicationDocuments(user: Person, application: { verifier_id?: string | null } | null): boolean {
  if (isAdminRole(user.role)) return true;
  return user.role === 'verifier' && application?.verifier_id === user.id;
}

export function canOpenListingDocuments(user: Person, listing: ListingStaff | null): boolean {
  if (isAdminRole(user.role)) return true;
  if (!listing) return false;
  // The role must still match: someone moved to another job keeps old rows.
  return (
    (user.role === 'verifier' && listing.verifier_id === user.id) ||
    (user.role === 'inspector' && listing.inspector_id === user.id) ||
    (user.role === 'field_agent' && listing.field_agent_id === user.id)
  );
}

export function canOpenImportDocuments(user: Person, order: { buyer_id?: string | null } | null): boolean {
  if (isAdminRole(user.role)) return true;
  return Boolean(order) && order?.buyer_id === user.id;
}
