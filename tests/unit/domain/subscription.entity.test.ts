import { Subscription } from '../../../src/domain/entities/subscription.entity';
import { SubscriptionPlan, SubscriptionStatus } from '../../../src/domain/entities/enums';

describe('Subscription Entity', () => {
  const validSubscriptionData = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    userId: '123e4567-e89b-12d3-a456-426614174001',
    plan: SubscriptionPlan.Pro,
    status: SubscriptionStatus.Active,
    stripeCustomerId: 'cus_test123',
    stripeSubscriptionId: 'sub_test123',
    currentPeriodStart: new Date('2024-01-01'),
    currentPeriodEnd: new Date('2024-02-01'),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  describe('constructor', () => {
    it('should create a valid subscription', () => {
      const subscription = new Subscription(validSubscriptionData);

      expect(subscription.id).toBe(validSubscriptionData.id);
      expect(subscription.userId).toBe(validSubscriptionData.userId);
      expect(subscription.plan).toBe(SubscriptionPlan.Pro);
      expect(subscription.status).toBe(SubscriptionStatus.Active);
    });

    it('should throw error for invalid period dates', () => {
      const invalidData = {
        ...validSubscriptionData,
        currentPeriodStart: new Date('2024-02-01'),
        currentPeriodEnd: new Date('2024-01-01'),
      };

      expect(() => new Subscription(invalidData)).toThrow('Period end must be after period start');
    });
  });

  describe('activate', () => {
    it('should activate a canceled subscription', () => {
      const subscription = new Subscription({
        ...validSubscriptionData,
        status: SubscriptionStatus.Canceled,
      });

      subscription.activate();

      expect(subscription.status).toBe(SubscriptionStatus.Active);
    });

    it('should throw error when activating expired subscription', () => {
      const subscription = new Subscription({
        ...validSubscriptionData,
        status: SubscriptionStatus.Expired,
      });

      expect(() => subscription.activate()).toThrow('Cannot activate an expired subscription');
    });
  });

  describe('cancel', () => {
    it('should cancel an active subscription', () => {
      const subscription = new Subscription(validSubscriptionData);

      subscription.cancel();

      expect(subscription.status).toBe(SubscriptionStatus.Canceled);
    });

    it('should throw error when canceling already canceled subscription', () => {
      const subscription = new Subscription({
        ...validSubscriptionData,
        status: SubscriptionStatus.Canceled,
      });

      expect(() => subscription.cancel()).toThrow('Subscription is already canceled');
    });
  });

  describe('renew', () => {
    it('should renew subscription with new period end', () => {
      const subscription = new Subscription(validSubscriptionData);
      const newPeriodEnd = new Date('2024-03-01');

      subscription.renew(newPeriodEnd);

      expect(subscription.currentPeriodEnd).toEqual(newPeriodEnd);
      expect(subscription.status).toBe(SubscriptionStatus.Active);
    });

    it('should throw error when renewing with past date', () => {
      const subscription = new Subscription(validSubscriptionData);
      const pastDate = new Date('2023-01-01');

      expect(() => subscription.renew(pastDate)).toThrow('New period end must be in the future');
    });
  });

  describe('isActive', () => {
    it('should return true for active subscription', () => {
      const subscription = new Subscription(validSubscriptionData);

      expect(subscription.isActive()).toBe(true);
    });

    it('should return false for canceled subscription', () => {
      const subscription = new Subscription({
        ...validSubscriptionData,
        status: SubscriptionStatus.Canceled,
      });

      expect(subscription.isActive()).toBe(false);
    });
  });

  describe('markPastDue', () => {
    it('should mark active subscription as past due', () => {
      const subscription = new Subscription(validSubscriptionData);

      subscription.markPastDue();

      expect(subscription.status).toBe(SubscriptionStatus.PastDue);
    });
  });

  describe('pause', () => {
    it('should pause an active subscription', () => {
      const subscription = new Subscription(validSubscriptionData);

      subscription.pause();

      expect(subscription.status).toBe(SubscriptionStatus.Paused);
    });

    it('should throw error when pausing non-active subscription', () => {
      const subscription = new Subscription({
        ...validSubscriptionData,
        status: SubscriptionStatus.Canceled,
      });

      expect(() => subscription.pause()).toThrow('Can only pause active subscriptions');
    });
  });
});
