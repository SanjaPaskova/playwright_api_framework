import type { APIRequestContext, APIResponse } from '@playwright/test';
import { parseBody, TokenResponseSchema, type TokenResponse } from '../schemas';

export class AuthClient {
  constructor(private readonly request: APIRequestContext) {}

  /** POST /auth. Returns the raw response and the schema-validated body. */
  async createToken(
    username: string,
    password: string,
  ): Promise<{ response: APIResponse; body: TokenResponse }> {
    const response = await this.request.post('/auth', { data: { username, password } });
    return { response, body: await parseBody(response, TokenResponseSchema) };
  }
}
