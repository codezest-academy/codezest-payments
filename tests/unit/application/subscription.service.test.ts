import { SubscriptionService } from '../../../src/application/services/subscription.service';
import { SubscriptionRepository } from '../../../src/domain/repositories/subscription.repository.interface';
import { EventPublisherInterface } from '../../../src/domain/repositories/event-publisher.interface';
import { Subscription } from '../../../src/domain/entities/subscription.entity';
import { SubscriptionPlan, SubscriptionStatus } from '../../../src/domain/entities/enums';
import { NotFoundError } from '../../../src/domain/errors';

describe('SubscriptionService', () => {
  let subscriptionService: SubscriptionService;
  let mockSubscriptionRepository: jest.Mocked<SubscriptionRepository>;
  let mockEventPublisher: jest.Mocked<EventPublisherInterface>;

  const mockSubscription = new Subscription({
    id: '123e4567-e89b-12d3-a456-426614174000',
    userId: 'user123',
    plan: SubscriptionPlan.Pro,
    status: SubscriptionStatus.Active,
    stripeCustomerId: 'cus_test123',
    stripeSubscriptionId: 'sub_test123',
    currentPeriodStart: new Date('2024-01-01'),
    currentPeriodEnd: new Date('2024-02-01'),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  });

  beforeEach(() => {
    mockSubscriptionRepository = {
      findByUserId: jest.fn(),
      findByStripeId: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as jest.Mocked<SubscriptionRepository>;

    mockEventPublisher = {
      publish: jest.fn(),
    } as jest.Mocked<EventPublisherInterface>;

    subscriptionService = new SubscriptionService(mockSubscriptionRepository, mockEventPublisher);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSubscription', () => {
    it('should return subscription DTO when subscription exists', async () => {
      mockSubscriptionRepository.findByUserId.mockResolvedValue(mockSubscription);

      const result = await subscriptionService.getSubscription('user123');

      expect(result).toBeDefined();
      expect(result?.id).toBe(mockSubscription.id);
      expect(result?.userId).toBe('user123');
      expect(mockSubscriptionRepository.findByUserId).toHaveBeenCalledWith('user123');
    });

    it('should return null when subscription does not exist', async () => {
      mockSubscriptionRepository.findByUserId.mockResolvedValue(null);

      const result = await subscriptionService.getSubscription('user123');

      expect(result).toBeNull();
    });
  });

  describe('cancelSubscription', () => {
    it('should cancel subscription and publish event', async () => {
      mockSubscriptionRepository.findByUserId.mockResolvedValue(mockSubscription);
      mockSubscriptionRepository.update.mockResolvedValue(mockSubscription);

      const result = await subscriptionService.cancelSubscription('user123');

      expect(result).toBeDefined();
      expect(mockSubscription.status).toBe(SubscriptionStatus.Canceled);
      expect(mockSubscriptionRepository.update).toHaveBeenCalledWith(mockSubscription);
      expect(mockEventPublisher.publish).toHaveBeenCalledWith(
        'subscription.canceled',
        expect.objectContaining({
          userId: 'user123',
          subscriptionId: mockSubscription.id,
        })
      );
    });

    it('should throw NotFoundError when subscription does not exist', async () => {
      mockSubscriptionRepository.findByUserId.mockResolvedValue(null);

      await expect(subscriptionService.cancelSubscription('user123')).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('reactivateSubscription', () => {
    it('should reactivate canceled subscription', async () => {
      const canceledSubscription = new Subscription({
        ...mockSubscription,
        status: SubscriptionStatus.Canceled,
      });

      mockSubscriptionRepository.findByUserId.mockResolvedValue(canceledSubscription);
      mockSubscriptionRepository.update.mockResolvedValue(canceledSubscription);

      const result = await subscriptionService.reactivateSubscription('user123');

      expect(result).toBeDefined();
      expect(canceledSubscription.status).toBe(SubscriptionStatus.Active);
      expect(mockSubscriptionRepository.update).toHaveBeenCalled();
    });

    it('should throw NotFoundError when subscription does not exist', async () => {
      mockSubscriptionRepository.findByUserId.mockResolvedValue(null);

      await expect(subscriptionService.reactivateSubscription('user123')).rejects.toThrow(
        NotFoundError
      );
    });
  });
});
