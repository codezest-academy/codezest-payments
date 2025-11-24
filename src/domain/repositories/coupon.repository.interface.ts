import { Coupon } from '../entities/coupon.entity';

export interface CouponRepository {
  /**
   * Find coupon by code
   */
  findByCode(code: string): Promise<Coupon | null>;

  /**
   * Find coupon by ID
   */
  findById(id: string): Promise<Coupon | null>;

  /**
   * Create a new coupon
   */
  create(coupon: Coupon): Promise<Coupon>;

  /**
   * Update an existing coupon
   */
  update(coupon: Coupon): Promise<Coupon>;

  /**
   * Check if user has redeemed a specific coupon
   */
  hasUserRedeemed(userId: string, couponId: string): Promise<boolean>;

  /**
   * Record a coupon redemption
   */
  recordRedemption(userId: string, couponId: string, transactionId: string): Promise<void>;

  /**
   * Get all active coupons
   */
  findAllActive(): Promise<Coupon[]>;
}
