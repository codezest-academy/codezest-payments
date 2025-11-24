import { randomUUID } from 'crypto';
import { PrismaClient } from '@codezest-academy/db';
import { CacheClientInterface } from '@codezest-academy/codezest-cache';
import { CouponRepository as ICouponRepository } from '../../domain/repositories/coupon.repository.interface';
import { Coupon } from '../../domain/entities/coupon.entity';
import { CouponMapper } from '../../application/mappers/coupon.mapper';
import logger from '../../common/logger';

/**
 * Coupon Repository Implementation
 * Implements Repository Pattern with caching
 */
export class CouponRepository implements ICouponRepository {
  private readonly cachePrefix = 'coupon:';
  private readonly cacheTTL = 300; // 5 minutes

  constructor(
    private prisma: PrismaClient,
    private cache: CacheClientInterface
  ) {}

  /**
   * Find coupon by code
   */
  async findByCode(code: string): Promise<Coupon | null> {
    try {
      // Check cache
      const cacheKey = `${this.cachePrefix}code:${code}`;
      const cached = await this.cache.get<any>(cacheKey);

      if (cached) {
        logger.debug('Coupon found in cache', { code });
        return CouponMapper.toDomain(cached);
      }

      // Query database
      const prismaCoupon = await this.prisma.coupon.findUnique({
        where: { code },
      });

      if (!prismaCoupon) {
        return null;
      }

      // Cache the result
      await this.cache.set(cacheKey, prismaCoupon, this.cacheTTL);

      return CouponMapper.toDomain(prismaCoupon);
    } catch (error) {
      logger.error('Error finding coupon by code', { error, code });
      throw error;
    }
  }

  /**
   * Find coupon by ID
   */
  async findById(id: string): Promise<Coupon | null> {
    try {
      const prismaCoupon = await this.prisma.coupon.findUnique({
        where: { id },
      });

      if (!prismaCoupon) {
        return null;
      }

      return CouponMapper.toDomain(prismaCoupon);
    } catch (error) {
      logger.error('Error finding coupon by ID', { error, id });
      throw error;
    }
  }

  /**
   * Create a new coupon
   */
  async create(coupon: Coupon): Promise<Coupon> {
    try {
      const data = CouponMapper.toPrismaCreate(coupon);

      const prismaCoupon = await this.prisma.coupon.create({
        data,
      });

      // Invalidate cache
      await this.invalidateCache(coupon.code);

      logger.info('Coupon created', { couponId: prismaCoupon.id, code: coupon.code });

      return CouponMapper.toDomain(prismaCoupon);
    } catch (error) {
      logger.error('Error creating coupon', { error, code: coupon.code });
      throw error;
    }
  }

  /**
   * Update an existing coupon
   */
  async update(coupon: Coupon): Promise<Coupon> {
    try {
      const data = CouponMapper.toPrismaUpdate(coupon);

      const prismaCoupon = await this.prisma.coupon.update({
        where: { id: coupon.id },
        data,
      });

      // Invalidate cache
      await this.invalidateCache(coupon.code);

      logger.info('Coupon updated', { couponId: coupon.id, code: coupon.code });

      return CouponMapper.toDomain(prismaCoupon);
    } catch (error) {
      logger.error('Error updating coupon', { error, couponId: coupon.id });
      throw error;
    }
  }

  /**
   * Check if user has redeemed a specific coupon
   */
  async hasUserRedeemed(userId: string, couponId: string): Promise<boolean> {
    try {
      const redemption = await this.prisma.couponRedemption.findUnique({
        where: {
          userId_couponId: {
            userId,
            couponId,
          },
        },
      });

      return redemption !== null;
    } catch (error) {
      logger.error('Error checking coupon redemption', { error, userId, couponId });
      throw error;
    }
  }

  /**
   * Record a coupon redemption
   */
  async recordRedemption(userId: string, couponId: string, transactionId: string): Promise<void> {
    try {
      await this.prisma.couponRedemption.create({
        data: {
          id: randomUUID(),
          userId,
          couponId,
          transactionId,
        },
      });

      logger.info('Coupon redemption recorded', { userId, couponId, transactionId });
    } catch (error) {
      logger.error('Error recording coupon redemption', { error, userId, couponId });
      throw error;
    }
  }

  /**
   * Get all active coupons
   */
  async findAllActive(): Promise<Coupon[]> {
    try {
      const prismaCoupons = await this.prisma.coupon.findMany({
        where: {
          isActive: true,
          validFrom: {
            lte: new Date(),
          },
          OR: [
            { validUntil: null },
            {
              validUntil: {
                gte: new Date(),
              },
            },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });

      return prismaCoupons.map(
        (coupon: {
          id: string;
          code: string;
          stripeCouponId: string;
          discountType: string;
          discountValue: number;
          isActive: boolean;
          maxRedemptions: number | null;
          redemptionCount: number;
          validFrom: Date;
          validUntil: Date | null;
          createdAt: Date;
          updatedAt: Date;
        }) => CouponMapper.toDomain(coupon)
      );
    } catch (error) {
      logger.error('Error finding active coupons', { error });
      throw error;
    }
  }

  /**
   * Invalidate cache for a coupon
   */
  private async invalidateCache(code: string): Promise<void> {
    try {
      await this.cache.del(`${this.cachePrefix}code:${code}`);
      logger.debug('Coupon cache invalidated', { code });
    } catch (error) {
      logger.warn('Failed to invalidate coupon cache', { error, code });
      // Don't throw - cache invalidation failures shouldn't break the main flow
    }
  }
}
