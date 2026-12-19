import { createHash } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { MidtransService } from './midtrans.service';

describe('MidtransService', () => {
  it('falls back to simulation mode when MIDTRANS_SERVER_KEY is placeholder', async () => {
    const config = {
      get: jest.fn((key: string) =>
        key === 'MIDTRANS_SERVER_KEY' ? 'your-server-key' : 'false',
      ),
    } as unknown as ConfigService;

    const service = new MidtransService(config);
    expect(service.isConfigured()).toBe(false);

    const charge = await service.createQrisCharge({
      gatewayRef: 'QRIS-TEST1234',
      amount: 25000,
      timeoutMinutes: 15,
    });

    expect(charge.mode).toBe('simulation');
    expect(charge.qrString).toContain('QRIS-TEST1234');
    expect(charge.qrCodeUrl).toBeNull();
  });

  it('verifies valid Midtrans SHA-512 webhook signature', () => {
    const serverKey = 'SB-Mid-server-secret-key';
    const config = {
      get: jest.fn((key: string) =>
        key === 'MIDTRANS_SERVER_KEY' ? serverKey : 'false',
      ),
    } as unknown as ConfigService;

    const service = new MidtransService(config);
    const validSig = createHash('sha512')
      .update(`QRIS-12320050000.00${serverKey}`)
      .digest('hex');

    expect(
      service.verifyNotificationSignature({
        order_id: 'QRIS-123',
        status_code: '200',
        gross_amount: '50000.00',
        signature_key: validSig,
        transaction_status: 'settlement',
      }),
    ).toBe(true);

    expect(
      service.verifyNotificationSignature({
        order_id: 'QRIS-123',
        status_code: '200',
        gross_amount: '50000.00',
        signature_key: 'invalid-signature',
        transaction_status: 'settlement',
      }),
    ).toBe(false);
  });
});
