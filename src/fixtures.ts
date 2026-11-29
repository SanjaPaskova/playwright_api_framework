import fs from 'node:fs';
import { test as base } from '@playwright/test';
import auth from '../test-data/auth.json';
import { AuthClient } from './clients/auth.client';
import { BookingClient } from './clients/booking.client';

/** Where the setup project saves the token for the protected calls. Git-ignored. */
export const TOKEN_FILE = '.auth/token.json';

export interface Credentials {
  username: string;
  password: string;
}

interface Fixtures {
  authClient: AuthClient;
  bookingClient: BookingClient;
  credentials: Credentials;
  token: string;
}

export const test = base.extend<Fixtures>({
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request));
  },

  bookingClient: async ({ request }, use) => {
    await use(new BookingClient(request));
  },

  // Read lazily, so a missing password fails only the tests that need it.
  credentials: async ({}, use) => {
    const password = process.env.API_PASSWORD;
    if (!password) {
      throw new Error('API_PASSWORD is not set. Copy .env.example to .env and set it, or export it.');
    }
    await use({ username: auth.username, password });
  },

  token: async ({}, use) => {
    if (!fs.existsSync(TOKEN_FILE)) {
      throw new Error(
        `${TOKEN_FILE} not found. The setup project creates it: run the tests without --no-deps.`,
      );
    }
    const { token } = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8')) as { token: string };
    await use(token);
  },
});

export { expect } from '@playwright/test';
