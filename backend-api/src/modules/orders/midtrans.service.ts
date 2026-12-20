import { createHash, timingSafeEqual } from 'crypto';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface MidtransQrisChargeInput {
  gatewayRef: string;
  amount: number;
  timeoutMinutes: number;
  customerName?: string | null;
  customerPhone?: string | null;
}

export interface MidtransQrisChargeResult {
  mode: 'midtrans' | 'simulation';
  isSandbox: boolean;
  gatewayRef: string;
  qrString: string | null;
  qrCodeUrl: string | null;
  expiresAt: string;
}

export interface MidtransStatusResponse {
  status_code: string;
  order_id?: string;
  transaction_status?: string;
  fraud_status?: string;
}

interface MidtransAction {
  name: string;
  method: string;
  url: string;
}

interface MidtransChargeApiResponse {
  status_code: string;
  status_message?: string;
  transaction_id?: string;
  order_id?: string;
  qr_string?: string;
  expiry_time?: string;
  actions?: MidtransAction[];
}

export interface MidtransNotificationPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
}

@Injectable()
export class MidtransService {
  private readonly logger = new Logger(MidtransService.name);

  constructor(private readonly configService: ConfigService) {}

  private getServerKey(): string {
    return (this.configService.get<string>('MIDTRANS_SERVER_KEY') ?? '').trim();
  }

  isConfigured(): boolean {
    const key = this.getServerKey();
    return Boolean(key && key !== 'your-server-key');
  }

  isProductionMode(): boolean {
    return this.configService.get<string>('MIDTRANS_IS_PRODUCTION') === 'true';
  }

  private getBaseUrl(): string {
    return this.isProductionMode()
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
  }

  async createQrisCharge(
    input: MidtransQrisChargeInput,
  ): Promise<MidtransQrisChargeResult> {
    const fallbackExpiresAt = new Date(
      Date.now() + input.timeoutMinutes * 60 * 1000,
    ).toISOString();

    if (!this.isConfigured()) {
      this.logger.warn(
        'MIDTRANS_SERVER_KEY belum dikonfigurasi; menggunakan mode simulasi QRIS.',
      );
      return {
        mode: 'simulation',
        isSandbox: true,
        gatewayRef: input.gatewayRef,
        qrString: `000201010212CAFE-ALLINONE-${input.gatewayRef}`,
        qrCodeUrl: null,
        expiresAt: fallbackExpiresAt,
      };
    }

    const authHeader = `Basic ${Buffer.from(`${this.getServerKey()}:`).toString('base64')}`;
    const acquirer =
      this.configService.get<string>('MIDTRANS_QRIS_ACQUIRER')?.trim() ||
      (this.isProductionMode() ? 'gopay' : 'airpay shopee');
    const body = {
      payment_type: 'qris',
      transaction_details: {
        order_id: input.gatewayRef,
        gross_amount: Math.round(input.amount),
      },
      qris: {
        acquirer,
      },
      custom_expiry: {
        expiry_duration: input.timeoutMinutes,
        unit: 'minute',
      },
      ...(input.customerName || input.customerPhone
        ? {
            customer_details: {
              ...(input.customerName ? { first_name: input.customerName } : {}),
              ...(input.customerPhone ? { phone: input.customerPhone } : {}),
            },
          }
        : {}),
    };

    const response = await fetch(`${this.getBaseUrl()}/v2/charge`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(body),
    });

    const data = (await response.json()) as MidtransChargeApiResponse;
    if (!response.ok || !['200', '201'].includes(data.status_code)) {
      this.logger.error(
        `Midtrans charge failed (${data.status_code}): ${data.status_message ?? 'Unknown error'}`,
      );
      throw new InternalServerErrorException(
        `Gagal membuat pembayaran QRIS Midtrans: ${data.status_message ?? response.statusText}`,
      );
    }

    const qrAction = data.actions?.find(
      (action) => action.name === 'generate-qr-code',
    );
    const expiresAt = data.expiry_time
      ? new Date(data.expiry_time.replace(' ', 'T') + '+07:00').toISOString()
      : fallbackExpiresAt;

    return {
      mode: 'midtrans',
      isSandbox: !this.isProductionMode(),
      gatewayRef: input.gatewayRef,
      qrString: data.qr_string ?? null,
      qrCodeUrl: qrAction?.url ?? null,
      expiresAt,
    };
  }

  async getTransactionStatus(
    gatewayRef: string,
  ): Promise<MidtransStatusResponse | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const authHeader = `Basic ${Buffer.from(`${this.getServerKey()}:`).toString('base64')}`;
    try {
      const response = await fetch(
        `${this.getBaseUrl()}/v2/${encodeURIComponent(gatewayRef)}/status`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: authHeader,
          },
        },
      );
      if (!response.ok) {
        return null;
      }
      return (await response.json()) as MidtransStatusResponse;
    } catch (err) {
      this.logger.warn(
        `Gagal cek status Midtrans untuk ${gatewayRef}: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
      return null;
    }
  }

  verifyNotificationSignature(payload: MidtransNotificationPayload): boolean {
    if (!this.isConfigured()) {
      return false;
    }

    const expectedHash = createHash('sha512')
      .update(
        `${payload.order_id}${payload.status_code}${payload.gross_amount}${this.getServerKey()}`,
      )
      .digest('hex');

    const receivedBuffer = Buffer.from(payload.signature_key ?? '', 'utf8');
    const expectedBuffer = Buffer.from(expectedHash, 'utf8');

    if (receivedBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(receivedBuffer, expectedBuffer);
  }
}
