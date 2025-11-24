import { Coupon, CouponProps } from '../../domain/entities/coupon.entity';

export class CouponMapper {
  /**
   * Convert Prisma coupon to Domain entity
   */
  static toDomain(prismaCoupon: any): Coupon {
    const props: CouponProps = {
      id: prismaCoupon.id,
      code: prismaCoupon.code,
      stripeCouponId: prismaCoupon.stripeCouponId,
      discountType: prismaCoupon.discountType,
      discountValue: prismaCoupon.discountValue,
      isActive: prismaCoupon.isActive,
      redemptionCount: prismaCoupon.redemptionCount,
      validFrom: new Date(prismaCoupon.validFrom),
      // Only include optional properties if they exist
      ...(prismaCoupon.maxRedemptions !== null && prismaCoupon.maxRedemptions !== undefined
        ? { maxRedemptions: prismaCoupon.maxRedemptions }
        : {}),
      ...(prismaCoupon.validUntil ? { validUntil: new Date(prismaCoupon.validUntil) } : {}),
    };

    return new Coupon(props);
  }

  /**
   * Convert Domain entity to Prisma create input
   */
  static toPrismaCreate(coupon: Coupon): any {
    return {
      id: coupon.id,
      code: coupon.code,
      stripeCouponId: coupon.stripeCouponId,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      isActive: coupon.isActive,
      maxRedemptions: coupon.maxRedemptions,
      redemptionCount: coupon.redemptionCount,
      validFrom: coupon.validFrom,
      validUntil: coupon.validUntil,
    };
  }

  /**
   * Convert Domain entity to Prisma update input
   */
  static toPrismaUpdate(coupon: Coupon): any {
    return {
      isActive: coupon.isActive,
      redemptionCount: coupon.redemptionCount,
    };
  }
}
