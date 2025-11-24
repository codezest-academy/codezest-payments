import { CacheClientInterface } from '@codezest-academy/codezest-cache';
import {
  EventPublisherInterface,
  DomainEvent,
} from '../../domain/repositories/event-publisher.interface';
import logger from '../../common/logger';

/**
 * Redis Event Publisher
 * Publishes domain events via Redis for consumption by other microservices
 * Implements Observer Pattern
 *
 * NOTE: This implementation stores events in Redis cache.
 * For production, consider implementing proper Redis Pub/Sub or using a message queue like RabbitMQ.
 */
export class RedisEventPublisher implements EventPublisherInterface {
  constructor(private cache: CacheClientInterface) {}

  /**
   * Publish a domain event
   */
  async publish(eventName: string, payload: unknown): Promise<void> {
    try {
      const event: DomainEvent = {
        eventName,
        payload,
        timestamp: new Date().toISOString(),
        service: 'codezest-payments',
      };

      const eventKey = `events:${eventName}:${Date.now()}`;
      const message = JSON.stringify(event);

      // Store event in Redis with 1 hour TTL
      // In production, use Redis Pub/Sub or a proper message queue
      await this.cache.set(eventKey, message, 3600);

      logger.info('Event published', {
        eventName,
        eventKey,
        payloadKeys: Object.keys(payload as object),
      });
    } catch (error) {
      logger.error('Failed to publish event', { error, eventName, payload });
      // Don't throw - event publishing failures shouldn't break the main flow
      // But log the error for monitoring
    }
  }
}
