import { z } from 'zod';

export const createCheckoutSessionSchema = z.object({
  userId: z.string().uuid(),
  plan: z.enum(['PRO', 'ENTERPRISE']),
  couponCode: z.string().optional(),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

export type CreateCheckoutSessionDto = z.infer<typeof createCheckoutSessionSchema>;

export interface CheckoutSessionResponseDto {
  id: string;
  url: string;
}
