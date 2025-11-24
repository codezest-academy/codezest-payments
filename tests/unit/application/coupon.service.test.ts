import { CouponService } from '../../../src/application/services/coupon.service';
import { CouponRepository } from '../../../src/domain/repositories/coupon.repository.interface';
import { Coupon } from '../../../src/domain/entities/coupon.entity';
import { CouponType } from '../../../src/domain/entities/enums';
import { CouponError } from '../../../src/domain/errors';

describe('CouponService', () => {
  let couponService: CouponService;
  let mockCouponRepository: jest.Mocked<CouponRepository>;

  const mockCoupon = new Coupon({
    id: '123e4567-e89b-12d3-a456-426614174000',
    code: 'SAVE20',
    type: CouponType.Percentage,
    discountValue: 20,
    stripeCouponId: 'coupon_test123',
    maxRedemptions: 100,
    currentRedemptions: 0,
    validFrom: new Date('2024-01-01'),
    validUntil: new Date('2099-12-31'),
    isActive: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  });

  beforeEach(() => {
    mockCouponRepository = {
      findByCode: jest.fn(),
      findById: jest.fn(),
      hasUserRedeemed: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      recordRedemption: jest.fn(),
    } as jest.Mocked<CouponRepository>;

    couponService = new CouponService(mockCouponRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateCoupon', () => {
    it('should return valid result for valid coupon', async () => {
      mockCouponRepository.findByCode.mockResolvedValue(mockCoupon);
      mockCouponRepository.hasUserRedeemed.mockResolvedValue(false);

      const result = await couponService.validateCoupon({
        userId: 'user123',
        couponCode: 'SAVE20',
      });

      expect(result.valid).toBe(true);
      expect(result.discount).toBe('20% off');
      expect(result.discountAmount).toBe(20);
    });

    it('should return invalid result when coupon not found', async () => {
      mockCouponRepository.findByCode.mockResolvedValue(null);

      const result = await couponService.validateCoupon({
        userId: 'user123',
        couponCode: 'INVALID',
      });

      expect(result.valid).toBe(false);
      expect(result.message).toBe('Coupon code not found');
    });

    it('should return invalid result when coupon is expired', async () => {
      const expiredCoupon = new Coupon({
        ...mockCoupon,
        validUntil: new Date('2020-01-01'),
      });

      mockCouponRepository.findByCode.mockResolvedValue(expiredCoupon);

      const result = await couponService.validateCoupon({
        userId: 'user123',
        couponCode: 'SAVE20',
      });

      expect(result.valid).toBe(false);
      expect(result.message).toBe('Coupon is not valid or has expired');
    });

    it('should return invalid result when user already redeemed', async () => {
      mockCouponRepository.findByCode.mockResolvedValue(mockCoupon);
      mockCouponRepository.hasUserRedeemed.mockResolvedValue(true);

      const result = await couponService.validateCoupon({
        userId: 'user123',
        couponCode: 'SAVE20',
      });

      expect(result.valid).toBe(false);
      expect(result.message).toBe('You have already used this coupon');
    });
  });

  describe('getCouponByCode', () => {
    it('should return coupon when found', async () => {
      mockCouponRepository.findByCode.mockResolvedValue(mockCoupon);

      const result = await couponService.getCouponByCode('SAVE20');

      expect(result).toBe(mockCoupon);
      expect(mockCouponRepository.findByCode).toHaveBeenCalledWith('SAVE20');
    });

    it('should return null when coupon not found', async () => {
      mockCouponRepository.findByCode.mockResolvedValue(null);

      const result = await couponService.getCouponByCode('INVALID');

      expect(result).toBeNull();
    });
  });

  describe('recordRedemption', () => {
    it('should increment redemption count and record redemption', async () => {
      mockCouponRepository.findById.mockResolvedValue(mockCoupon);
      mockCouponRepository.update.mockResolvedValue(mockCoupon);

      await couponService.recordRedemption('user123', mockCoupon.id, 'txn_123');

      expect(mockCoupon.currentRedemptions).toBe(1);
      expect(mockCouponRepository.update).toHaveBeenCalledWith(mockCoupon);
      expect(mockCouponRepository.recordRedemption).toHaveBeenCalledWith(
        'user123',
        mockCoupon.id,
        'txn_123'
      );
    });

    it('should throw CouponError when coupon not found', async () => {
      mockCouponRepository.findById.mockResolvedValue(null);

      await expect(
        couponService.recordRedemption('user123', 'invalid-id', 'txn_123')
      ).rejects.toThrow(CouponError);
    });
  });
});
