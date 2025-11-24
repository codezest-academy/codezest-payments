import { z } from 'zod';

export interface SubscriptionDto {
  id: string;
  userId: string;
  plan: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  createdAt: string;
  updatedAt: string;
}

export const cancelSubscriptionSchema = z.object({
  userId: z.string().uuid(),
});

export type CancelSubscriptionDto = z.infer<typeof cancelSubscriptionSchema>;
