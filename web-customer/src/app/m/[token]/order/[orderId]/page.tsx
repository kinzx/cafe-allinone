import { OrderStatusClient } from '@/components/OrderStatusClient';

export default function LegacyOrderStatusPage({
  params,
}: {
  params: { token: string; orderId: string };
}) {
  return (
    <OrderStatusClient token={params.token} orderId={params.orderId} />
  );
}
