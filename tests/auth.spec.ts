import { expect, test } from '../src/fixtures';

// Authentication itself is under test, so this spec does not use the saved token.
test('valid credentials return an auth token', { tag: ['@smoke', '@auth'] }, async ({
  authClient,
  credentials,
}) => {
  const { response, body } = await test.step('Act: request a token', () =>
    authClient.createToken(credentials.username, credentials.password),
  );

  await test.step('Assert: 200 with a token and no failure reason', () => {
    expect(response.status()).toBe(200);
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
    // POST /auth also returns 200 for bad credentials, with a `reason` field.
    expect(body).not.toHaveProperty('reason');
  });
});
