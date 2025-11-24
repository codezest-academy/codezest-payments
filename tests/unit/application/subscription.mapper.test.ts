import { SubscriptionMapper } from '../../../src/application/mappers/subscription.mapper';
import { Subscription } from '../../../src/domain/entities/subscription.entity';
import { SubscriptionPlan, SubscriptionStatus } from '../../../src/domain/entities/enums';

describe('SubscriptionMapper', () => {
  const mockPrismaSubscription = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    userId: 'user123',
    plan: 'PRO' as const,
    status: 'ACTIVE' as const,
    stripeCustomerId: 'cus_test123',
    stripeSubscriptionId: 'sub_test123',
    currentPeriodStart: new Date('2024-01-01'),
    currentPeriodEnd: new Date('2024-02-01'),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockDomainSubscription = new Subscription({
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

  describe('toDomain', () => {
    it('should map Prisma subscription to domain entity', () => {
      const result = SubscriptionMapper.toDomain(mockPrismaSubscription);

      expect(result).toBeInstanceOf(Subscription);
      expect(result.id).toBe(mockPrismaSubscription.id);
      expect(result.userId).toBe(mockPrismaSubscription.userId);
      expect(result.plan).toBe(SubscriptionPlan.Pro);
      expect(result.status).toBe(SubscriptionStatus.Active);
    });

    it('should handle optional Stripe IDs', () => {
      const prismaWithoutStripeIds = {
        ...mockPrismaSubscription,
        stripeCustomerId: null,
        stripeSubscriptionId: null,
      };

      const result = SubscriptionMapper.toDomain(prismaWithoutStripeIds);

      expect(result.stripeCustomerId).toBeUndefined();
      expect(result.stripeSubscriptionId).toBeUndefined();
    });
  });

  describe('toPrisma', () => {
    it('should map domain entity to Prisma format', () => {
      const result = SubscriptionMapper.toPrisma(mockDomainSubscription);

      expect(result.id).toBe(mockDomainSubscription.id);
      expect(result.userId).toBe(mockDomainSubscription.userId);
      expect(result.plan).toBe('PRO');
      expect(result.status).toBe('ACTIVE');
    });

    it('should handle optional Stripe IDs', () => {
      const domainWithoutStripeIds = new Subscription({
        ...mockDomainSubscription,
        stripeCustomerId: undefined,
        stripeSubscriptionId: undefined,
      });

      const result = SubscriptionMapper.toPrisma(domainWithoutStripeIds);

      expect(result.stripeCustomerId).toBeNull();
      expect(result.stripeSubscriptionId).toBeNull();
    });
  });

  describe('toDto', () => {
    it('should map domain entity to DTO', () => {
      const result = SubscriptionMapper.toDto(mockDomainSubscription);

      expect(result.id).toBe(mockDomainSubscription.id);
      expect(result.userId).toBe(mockDomainSubscription.userId);
      expect(result.plan).toBe('PRO');
      expect(result.status).toBe('ACTIVE');
      expect(result.currentPeriodStart).toBeInstanceOf(Date);
      expect(result.currentPeriodEnd).toBeInstanceOf(Date);
    });
  });
});
