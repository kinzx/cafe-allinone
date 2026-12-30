import {
  OrderFeedback,
  OrderResponse,
  QrisPaymentResponse,
  TableMenuResponse,
} from './types';

function isPrivateHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host)
  );
}

function getApiBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:3000/v1'
  ).replace(/\/+$/, '');

  let resolved = raw;
  if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
    try {
      const parsed = new URL(raw);
      if (
        isPrivateHost(parsed.hostname) &&
        isPrivateHost(window.location.hostname)
      ) {
        parsed.hostname = window.location.hostname;
        resolved = parsed.toString().replace(/\/+$/, '');
      }
    } catch {
      // ignore malformed URL
    }
  }

  return resolved.endsWith('/v1') ? resolved : `${resolved}/v1`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    let message = `Request gagal (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(errBody.message)) {
        message = errBody.message.join(', ');
      } else if (errBody.message) {
        message = errBody.message;
      }
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export function fetchTableMenu(token: string): Promise<TableMenuResponse> {
  return request<TableMenuResponse>(`/m/${encodeURIComponent(token)}`);
}

export function createQrOrder(
  token: string,
  payload: {
    customerName?: string;
    customerPhone?: string;
    note?: string;
    items: { menuId: string; qty: number; note?: string }[];
  },
): Promise<OrderResponse> {
  return request<OrderResponse>(`/m/${encodeURIComponent(token)}/orders`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchActiveTableOrders(
  token: string,
): Promise<OrderResponse[]> {
  return request<OrderResponse[]>(`/m/${encodeURIComponent(token)}/orders`);
}

export function fetchOrderStatus(
  token: string,
  orderId: string,
): Promise<OrderResponse> {
  return request<OrderResponse>(
    `/m/${encodeURIComponent(token)}/orders/${encodeURIComponent(orderId)}`,
  );
}

export function initiateQrisPayment(
  token: string,
  orderId: string,
): Promise<QrisPaymentResponse> {
  return request<QrisPaymentResponse>(
    `/m/${encodeURIComponent(token)}/orders/${encodeURIComponent(orderId)}/pay`,
    { method: 'POST' },
  );
}

export function cancelQrOrder(
  token: string,
  orderId: string,
): Promise<OrderResponse> {
  return request<OrderResponse>(
    `/m/${encodeURIComponent(token)}/orders/${encodeURIComponent(orderId)}/cancel`,
    { method: 'DELETE' },
  );
}

export function fetchOrderFeedback(
  token: string,
  orderId: string,
): Promise<OrderFeedback | null> {
  return request<OrderFeedback | null>(
    `/m/${encodeURIComponent(token)}/orders/${encodeURIComponent(orderId)}/feedback`,
  );
}

export function submitOrderFeedback(
  token: string,
  orderId: string,
  payload: { rating: number; comment?: string },
): Promise<OrderFeedback> {
  return request<OrderFeedback>(
    `/m/${encodeURIComponent(token)}/orders/${encodeURIComponent(orderId)}/feedback`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}
