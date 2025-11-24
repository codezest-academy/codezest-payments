import { CouponRepository } from '../../domain/repositories/coupon.repository.interface';
import { CouponError } from '../../domain/errors';
import { CouponValidationResultDto } from '../dtos/coupon.dto';
import logger from '../../common/logger';

export class CouponService {
  constructor(private couponRepository: CouponRepository) {}

  /**
   * Validate a coupon code for a specific user
   */
  async validateCoupon(dto: {
    userId: string;
    couponCode: string;
  }): Promise<CouponValidationResultDto> {
    try {
      const { userId, couponCode } = dto;
      logger.info('Validating coupon', { code: couponCode, userId });

      // Find coupon by code
      const coupon = await this.couponRepository.findByCode(couponCode);

      if (!coupon) {
        return {
          valid: false,
          message: 'Coupon code not found',
        };
      }

      // Check if coupon is valid
      if (!coupon.isValid()) {
        return {
          valid: false,
          message: 'Coupon is not valid or has expired',
        };
      }

      // Check if user has already redeemed this coupon
      const hasRedeemed = await this.couponRepository.hasUserRedeemed(userId, coupon.id);

      if (!coupon.canBeRedeemedBy(userId, hasRedeemed)) {
        return {
          valid: false,
          message: 'You have already used this coupon',
        };
      }

      logger.info('Coupon validation successful', { code: couponCode, userId });

      return {
        valid: true,
        discount: coupon.getDiscountDescription(),
        discountAmount: coupon.discountValue,
      };
    } catch (error) {
      logger.error('Error validating coupon', { error, dto });
      throw new CouponError('Failed to validate coupon', 'VALIDATION_FAILED');
    }
  }

  /**
   * Get coupon by code (for internal use)
   */
  async getCouponByCode(code: string) {
    return this.couponRepository.findByCode(code);
  }

  /**
   * Record a coupon redemption
   */
  async recordRedemption(userId: string, couponId: string, transactionId: string): Promise<void> {
    try {
      logger.info('Recording coupon redemption', { userId, couponId, transactionId });

      // Get coupon and increment redemption count
      const coupon = await this.couponRepository.findById(couponId);

      if (!coupon) {
        throw new CouponError('Coupon not found', 'NOT_FOUND');
      }

      coupon.incrementRedemption();

      // Update coupon
      await this.couponRepository.update(coupon);

      // Record redemption
      await this.couponRepository.recordRedemption(userId, couponId, transactionId);

      logger.info('Coupon redemption recorded successfully', { userId, couponId });
    } catch (error) {
      logger.error('Error recording coupon redemption', { error, userId, couponId });
      throw error;
    }
  }
}
