import { CouponError } from '../errors';
import { DiscountType } from './enums';

export interface CouponProps {
  id: string;
  code: string;
  stripeCouponId: string;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
  maxRedemptions?: number;
  redemptionCount: number;
  validFrom: Date;
  validUntil?: Date;
}

export class Coupon {
  private _id: string;
  private _code: string;
  private _stripeCouponId: string;
  private _discountType: DiscountType;
  private _discountValue: number;
  private _isActive: boolean;
  private _maxRedemptions?: number;
  private _redemptionCount: number;
  private _validFrom: Date;
  private _validUntil?: Date;

  constructor(props: CouponProps) {
    this._id = props.id;
    this._code = props.code;
    this._stripeCouponId = props.stripeCouponId;
    this._discountType = props.discountType;
    this._discountValue = props.discountValue;
    this._isActive = props.isActive;
    this._redemptionCount = props.redemptionCount;
    this._validFrom = props.validFrom;

    // Only assign optional properties if they exist
    if (props.maxRedemptions !== undefined) {
      this._maxRedemptions = props.maxRedemptions;
    }
    if (props.validUntil) {
      this._validUntil = props.validUntil;
    }
  }

  // Getters
  get id(): string {
    return this._id;
  }

  get code(): string {
    return this._code;
  }

  get stripeCouponId(): string {
    return this._stripeCouponId;
  }

  get discountType(): DiscountType {
    return this._discountType;
  }

  get discountValue(): number {
    return this._discountValue;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get maxRedemptions(): number | undefined {
    return this._maxRedemptions;
  }

  get redemptionCount(): number {
    return this._redemptionCount;
  }

  get validFrom(): Date {
    return this._validFrom;
  }

  get validUntil(): Date | undefined {
    return this._validUntil;
  }

  // Business logic methods

  /**
   * Check if coupon is currently valid
   */
  isValid(): boolean {
    const now = new Date();

    // Check if active
    if (!this._isActive) {
      return false;
    }

    // Check date validity
    if (now < this._validFrom) {
      return false;
    }

    if (this._validUntil && now > this._validUntil) {
      return false;
    }

    // Check redemption limit
    if (this._maxRedemptions && this._redemptionCount >= this._maxRedemptions) {
      return false;
    }

    return true;
  }

  /**
   * Check if user can redeem this coupon
   */
  canBeRedeemedBy(_userId: string, hasRedeemedBefore: boolean): boolean {
    if (!this.isValid()) {
      return false;
    }

    // One-per-user rule
    if (hasRedeemedBefore) {
      return false;
    }

    return true;
  }

  /**
   * Increment redemption count
   */
  incrementRedemption(): void {
    if (!this.isValid()) {
      throw new CouponError('Cannot redeem invalid coupon', 'INVALID_COUPON');
    }

    this._redemptionCount += 1;
  }

  /**
   * Calculate discount amount for a given price
   */
  calculateDiscount(amount: number): number {
    if (this._discountType === DiscountType.Percentage) {
      return Math.floor((amount * this._discountValue) / 100);
    } else {
      // Fixed amount
      return Math.min(this._discountValue, amount);
    }
  }

  /**
   * Get discount description for display
   */
  getDiscountDescription(): string {
    if (this._discountType === DiscountType.Percentage) {
      return `${this._discountValue}% off`;
    } else {
      return `$${(this._discountValue / 100).toFixed(2)} off`;
    }
  }

  /**
   * Deactivate coupon
   */
  deactivate(): void {
    this._isActive = false;
  }

  /**
   * Activate coupon
   */
  activate(): void {
    this._isActive = true;
  }
}
