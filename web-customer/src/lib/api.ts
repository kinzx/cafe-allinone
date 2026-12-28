import {
  OrderFeedback,
  OrderResponse,
  QrisPaymentResponse,
  TableMenuResponse,
} from './types';

function getApiBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:3000/v1';
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.endsWith('/v1') ? cleaned : `${cleaned}/v1`;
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
