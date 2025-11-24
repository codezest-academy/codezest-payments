import { Coupon } from '../../../src/domain/entities/coupon.entity';
import { CouponType } from '../../../src/domain/entities/enums';

describe('Coupon Entity', () => {
  const validCouponData = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    code: 'SAVE20',
    type: CouponType.Percentage,
    discountValue: 20,
    stripeCouponId: 'coupon_test123',
    maxRedemptions: 100,
    currentRedemptions: 0,
    validFrom: new Date('2024-01-01'),
    validUntil: new Date('2024-12-31'),
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  describe('constructor', () => {
    it('should create a valid percentage coupon', () => {
      const coupon = new Coupon(validCouponData);

      expect(coupon.code).toBe('SAVE20');
      expect(coupon.type).toBe(CouponType.Percentage);
      expect(coupon.discountValue).toBe(20);
    });

    it('should create a valid fixed amount coupon', () => {
      const coupon = new Coupon({
        ...validCouponData,
        type: CouponType.FixedAmount,
        discountValue: 1000,
      });

      expect(coupon.type).toBe(CouponType.FixedAmount);
      expect(coupon.discountValue).toBe(1000);
    });

    it('should throw error for invalid percentage value', () => {
      const invalidData = {
        ...validCouponData,
        discountValue: 150,
      };

      expect(() => new Coupon(invalidData)).toThrow(
        'Percentage discount must be between 0 and 100'
      );
    });

    it('should throw error for negative fixed amount', () => {
      const invalidData = {
        ...validCouponData,
        type: CouponType.FixedAmount,
        discountValue: -100,
      };

      expect(() => new Coupon(invalidData)).toThrow('Fixed amount discount must be positive');
    });

    it('should throw error for invalid date range', () => {
      const invalidData = {
        ...validCouponData,
        validFrom: new Date('2024-12-31'),
        validUntil: new Date('2024-01-01'),
      };

      expect(() => new Coupon(invalidData)).toThrow(
        'Valid until date must be after valid from date'
      );
    });
  });

  describe('isValid', () => {
    it('should return true for valid active coupon', () => {
      const coupon = new Coupon(validCouponData);

      expect(coupon.isValid()).toBe(true);
    });

    it('should return false for inactive coupon', () => {
      const coupon = new Coupon({
        ...validCouponData,
        isActive: false,
      });

      expect(coupon.isValid()).toBe(false);
    });

    it('should return false for expired coupon', () => {
      const coupon = new Coupon({
        ...validCouponData,
        validUntil: new Date('2020-01-01'),
      });

      expect(coupon.isValid()).toBe(false);
    });

    it('should return false for coupon not yet valid', () => {
      const coupon = new Coupon({
        ...validCouponData,
        validFrom: new Date('2099-01-01'),
      });

      expect(coupon.isValid()).toBe(false);
    });

    it('should return false for fully redeemed coupon', () => {
      const coupon = new Coupon({
        ...validCouponData,
        maxRedemptions: 10,
        currentRedemptions: 10,
      });

      expect(coupon.isValid()).toBe(false);
    });
  });

  describe('canBeRedeemedBy', () => {
    it('should allow redemption for new user', () => {
      const coupon = new Coupon(validCouponData);

      expect(coupon.canBeRedeemedBy('user123', false)).toBe(true);
    });

    it('should prevent redemption for user who already redeemed', () => {
      const coupon = new Coupon(validCouponData);

      expect(coupon.canBeRedeemedBy('user123', true)).toBe(false);
    });
  });

  describe('incrementRedemption', () => {
    it('should increment redemption count', () => {
      const coupon = new Coupon(validCouponData);
      const initialCount = coupon.currentRedemptions;

      coupon.incrementRedemption();

      expect(coupon.currentRedemptions).toBe(initialCount + 1);
    });

    it('should throw error when exceeding max redemptions', () => {
      const coupon = new Coupon({
        ...validCouponData,
        maxRedemptions: 10,
        currentRedemptions: 10,
      });

      expect(() => coupon.incrementRedemption()).toThrow('Coupon has reached maximum redemptions');
    });
  });

  describe('getDiscountDescription', () => {
    it('should return correct description for percentage coupon', () => {
      const coupon = new Coupon(validCouponData);

      expect(coupon.getDiscountDescription()).toBe('20% off');
    });

    it('should return correct description for fixed amount coupon', () => {
      const coupon = new Coupon({
        ...validCouponData,
        type: CouponType.FixedAmount,
        discountValue: 1000,
      });

      expect(coupon.getDiscountDescription()).toBe('$10.00 off');
    });
  });

  describe('deactivate', () => {
    it('should deactivate an active coupon', () => {
      const coupon = new Coupon(validCouponData);

      coupon.deactivate();

      expect(coupon.isActive).toBe(false);
    });
  });
});
