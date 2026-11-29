import fs from 'node:fs';
import path from 'node:path';
import { expect, test as setup, TOKEN_FILE } from '../src/fixtures';

setup('authenticate and save the token', async ({ authClient, credentials }) => {
  const { response, body } = await authClient.createToken(credentials.username, credentials.password);

  expect(response.status()).toBe(200);
  expect(body.token).toBeTruthy();

  fs.mkdirSync(path.dirname(TOKEN_FILE), { recursive: true });
  fs.writeFileSync(TOKEN_FILE, JSON.stringify({ token: body.token }));
});
