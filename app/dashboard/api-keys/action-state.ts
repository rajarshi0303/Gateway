export type CreateApiKeyResult =
  | {
      ok: true;
      key: {
        id: string;
        name: string;
        key: string;
        key_prefix: string;
        last4: string;
        created_at: string;
      };
    }
  | { ok: false; error: string };

export type RevokeApiKeyResult =
  | { ok: true }
  | { ok: false; error: string };
