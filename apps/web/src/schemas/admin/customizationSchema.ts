import { z } from 'zod';

export const customizationSchema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  slug: z.string().min(1, 'Slug obrigatório'),
  primaryColor: z.string().min(1, 'Cor obrigatória'),
  secondaryColor: z.string().nullable().optional().default(null),
  accentColor: z.string().nullable().optional().default(null),
  logoUrl: z.string().nullable().optional().default(null),
  bannerUrl: z.string().nullable().optional().default(null),
});

export type CustomizationFormData = z.infer<typeof customizationSchema>;
