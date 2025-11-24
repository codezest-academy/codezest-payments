export interface DomainEvent {
  eventName: string;
  payload: unknown;
  timestamp: string;
  service: string;
}

export interface EventPublisherInterface {
  /**
   * Publish a domain event
   */
  publish(eventName: string, payload: unknown): Promise<void>;
}
