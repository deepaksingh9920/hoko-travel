import { sanitizeAuditValue } from './audit-logs.service';

describe('AuditLogs sanitizeAuditValue', () => {
  it('strips passport numbers, passwords, tokens, and bank account fields recursively', () => {
    const cleaned = sanitizeAuditValue({
      bookingId: 'b-1',
      passportNo: 'Z1234567',
      passportExpiry: '2030-01-01',
      password: 'secret',
      token: 'ht_sess_abc',
      bankAccountNo: '1234567890',
      bankIfsc: 'HDFC0000123',
      nested: {
        clientName: 'Rohan',
        accessToken: 'xyz',
      },
    });

    expect(cleaned).toEqual({
      bookingId: 'b-1',
      nested: {
        clientName: 'Rohan',
      },
    });
  });
});
