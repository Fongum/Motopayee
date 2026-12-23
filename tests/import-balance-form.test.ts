import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PAYMENT_RULES } from '@/lib/import-payment-types';

describe('import payment form', () => {
  const form = readFileSync(join(process.cwd(), 'app', 'me', 'import-orders', '[id]', 'ImportPaymentRequestForm.tsx'), 'utf8');

  it('opens at the stages the API accepts, for the balance as well as the deposit', () => {
    // It once listed the deposit stages only, so the balance could never be paid.
    expect(form).toContain('PAYMENT_RULES[paymentType].allowedStatuses.includes(orderStatus)');
    expect(PAYMENT_RULES.purchase_balance.allowedStatuses).toContain('deposit_paid');
  });
});
