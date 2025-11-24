import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().min(1),
  userId: z.string().uuid(),
});

export type ValidateCouponDto = z.infer<typeof validateCouponSchema>;

export interface CouponValidationResultDto {
  valid: boolean;
  discount?: string;
  discountAmount?: number;
  message?: string;
}
