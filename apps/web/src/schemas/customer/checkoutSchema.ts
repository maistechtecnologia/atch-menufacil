import { z } from 'zod';
import { addressSchema } from './addressSchema';

export const checkoutSchema = z.object({
  paymentMethod: z.enum(['credit_card', 'debit_card', 'pix', 'cash'], {
    required_error: 'Selecione a forma de pagamento',
  }),
  addressId: z.string().nullable().optional(),
  newAddress: addressSchema.optional(),
  notes: z.string().optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
