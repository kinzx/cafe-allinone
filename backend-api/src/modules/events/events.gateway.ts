import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

const allowedWsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : '*';

@WebSocketGateway({
  cors: { origin: allowedWsOrigins },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(EventsGateway.name);

  @WebSocketServer()
  server?: Server;

  handleConnection(client: Socket): void {
    this.logger.debug(`WS connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`WS disconnected: ${client.id}`);
  }

  emitOrderCreated(payload: Record<string, unknown>): void {
    this.server?.emit('order.created', payload);
  }

  emitOrderStatusChanged(payload: Record<string, unknown>): void {
    this.server?.emit('order.status.changed', payload);
  }

  emitStockLow(payload: Record<string, unknown>): void {
    this.server?.emit('stock.low', payload);
  }

  emitShiftReminder(payload: Record<string, unknown>): void {
    this.server?.emit('shift.reminder', payload);
  }
}
