import { z } from 'zod';
import type { PublicationForm } from '../types/auth';
import { boliviaTodayIso } from '../utils/geo';

const PRODUCT_CATEGORIES = ['verdura', 'fruta', 'tuberculo', 'grano', 'legumbre', 'otro'] as const;
const UNITS_OF_MEASURE = ['kg', 'arroba', 'quintal', 'tonelada', 'unidad', 'caja', 'docena'] as const;
const PUBLICATION_STATUSES = ['draft', 'published', 'paused', 'sold_out'] as const;

function parseLocalizedNumber(value: string) {
  return Number(value.trim().replace(',', '.'));
}

function parseLocalDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

export const publicationSchema = z.object({
  product_name: z.string().trim().min(1, 'Ingresá el nombre del producto.'),
  category: z.enum(PRODUCT_CATEGORIES).nullable().refine(Boolean, {
    message: 'Seleccioná una categoría.',
  }),
  description: z.string().trim().min(1, 'Ingresá una descripción del producto.'),
  quantity_kg: z.string().trim()
    .min(1, 'Ingresá la cantidad disponible.')
    .refine((value) => Number.isFinite(parseLocalizedNumber(value)) && parseLocalizedNumber(value) > 0, {
      message: 'La cantidad debe ser mayor a cero.',
    }),
  unit_price: z.string().trim()
    .min(1, 'Ingresá el precio por unidad.')
    .refine((value) => Number.isFinite(parseLocalizedNumber(value)) && parseLocalizedNumber(value) >= 0, {
      message: 'El precio no puede ser negativo.',
    }),
  currency: z.string().trim().min(1, 'Ingresá la moneda.'),
  unit_of_measure: z.enum(UNITS_OF_MEASURE, {
    message: 'Seleccioná una unidad de medida.',
  }),
  available_from: z.string().trim()
    .min(1, 'Ingresá la fecha de disponibilidad.')
    .refine((value) => parseLocalDate(value) !== null, {
      message: 'Usá el formato YYYY-MM-DD.',
    })
    .refine((value) => {
      const date = parseLocalDate(value);
      if (!date) return true;
      return value.trim() >= boliviaTodayIso();
    }, {
      message: 'La fecha no puede ser anterior a hoy.',
    }),
  available_until: z.string().trim().refine((value) => !value || parseLocalDate(value) !== null, {
    message: 'Usá el formato YYYY-MM-DD.',
  }),
  status: z.enum(PUBLICATION_STATUSES),
  photo_urls: z.array(z.string().min(1))
    .min(1, 'Agregá al menos una foto del producto.')
    .max(4, 'Podés agregar hasta 4 fotos.'),
}).superRefine((values, ctx) => {
  if (!values.available_until) return;

  const from = parseLocalDate(values.available_from);
  const until = parseLocalDate(values.available_until);
  if (from && until && until < from) {
    ctx.addIssue({
      code: 'custom',
      path: ['available_until'],
      message: 'La fecha final no puede ser anterior a la fecha inicial.',
    });
  }
});

export function validatePublicationForm(values: PublicationForm): PublicationForm {
  const result = publicationSchema.safeParse(values);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? 'Revisá los datos de la publicación.');
  }
  return result.data as PublicationForm;
}
