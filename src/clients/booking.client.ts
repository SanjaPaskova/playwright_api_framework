import type { APIRequestContext, APIResponse } from '@playwright/test';
import {
  BookingSchema,
  CreateBookingResponseSchema,
  parseBody,
  type Booking,
  type CreateBookingResponse,
} from '../schemas';

export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  /** POST /booking (no auth). Returns the raw response and the validated body. */
  async create(
    booking: Booking,
  ): Promise<{ response: APIResponse; body: CreateBookingResponse }> {
    const response = await this.request.post('/booking', { data: booking });
    return { response, body: await parseBody(response, CreateBookingResponseSchema) };
  }

  /** GET /booking/{id}. The body is validated when the call succeeds, otherwise null. */
  async get(id: number): Promise<{ response: APIResponse; body: Booking | null }> {
    const response = await this.request.get(`/booking/${String(id)}`);
    return { response, body: response.ok() ? await parseBody(response, BookingSchema) : null };
  }

  /** DELETE /booking/{id}, authorised with the token cookie. Returns the raw response. */
  async delete(id: number, token: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${String(id)}`, {
      headers: { Cookie: `token=${token}` },
    });
  }
}
