import type { APIResponse } from '@playwright/test';
import { z } from 'zod';

/** POST /auth success body. Strict: a `reason` key (bad credentials) is rejected. */
export const TokenResponseSchema = z.strictObject({
  token: z.string().min(1),
});
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected a YYYY-MM-DD date');

export const BookingSchema = z.strictObject({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number(),
  depositpaid: z.boolean(),
  bookingdates: z.strictObject({
    checkin: isoDate,
    checkout: isoDate,
  }),
  additionalneeds: z.string().optional(),
});
export type Booking = z.infer<typeof BookingSchema>;

/** POST /booking success body. */
export const CreateBookingResponseSchema = z.strictObject({
  bookingid: z.number().int(),
  booking: BookingSchema,
});
export type CreateBookingResponse = z.infer<typeof CreateBookingResponseSchema>;

/**
 * Parses a successful response body with its schema. A non-2xx response cannot be
 * parsed, so it fails with the status and body text instead of a JSON error.
 */
export async function parseBody<T>(response: APIResponse, schema: z.ZodType<T>): Promise<T> {
  if (!response.ok()) {
    throw new Error(
      `Cannot parse ${response.url()}: status ${String(response.status())}, body: ${await response.text()}`,
    );
  }
  return schema.parse(await response.json());
}
