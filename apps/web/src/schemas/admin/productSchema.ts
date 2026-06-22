import { z } from 'zod';

const variationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Nome obrigatório'),
  description: z.string().optional().default(''),
  price: z.coerce.number().min(0, 'Preço inválido'),
});

export const productSchema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  description: z.string().optional().default(''),
  basePrice: z.coerce.number().min(0, 'Preço inválido'),
  categoryId: z.string().min(1, 'Categoria obrigatória'),
  imageUrl: z.string().nullable().optional().default(null),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
  minVariations: z.coerce.number().int().min(0).default(0),
  maxVariations: z.coerce.number().int().min(0).default(0),
  dietaryTags: z.array(z.string()).default([]),
  variations: z.array(variationSchema).default([]),
  extraGroupIds: z.array(z.string()).default([]),
});

export type ProductFormData = z.infer<typeof productSchema>;
