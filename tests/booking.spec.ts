import bookingPayload from '../test-data/booking.json';
import { expect, test } from '../src/fixtures';

test('an authenticated client creates and deletes a booking', { tag: ['@smoke', '@booking'] }, async ({
  bookingClient,
  token,
}) => {
  const bookingId = await test.step('Arrange: create a booking', async () => {
    const { response, body } = await bookingClient.create(bookingPayload);
    expect(response.status()).toBe(200);
    expect(body.booking).toEqual(bookingPayload);
    expect(typeof body.bookingid).toBe('number');
    return body.bookingid;
  });

  await test.step('Act: delete it with the saved token', async () => {
    const response = await bookingClient.delete(bookingId, token);
    expect(response.status()).toBe(201);
  });

  await test.step('Assert: the booking is gone', async () => {
    const { response } = await bookingClient.get(bookingId);
    expect(response.status()).toBe(404);
  });
});
