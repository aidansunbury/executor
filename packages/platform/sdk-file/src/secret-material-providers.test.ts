import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import {
  createLocalInstanceConfigResolver,
  KEYCHAIN_SECRET_PROVIDER_ID,
  LOCAL_SECRET_PROVIDER_ID,
  resolveDefaultSecretStoreProviderId,
} from "./secret-material-providers";

describe("secret-material-providers", () => {
  it.effect("prefers explicit provider over env and config defaults", () =>
    Effect.gen(function* () {
      const resolved = yield* resolveDefaultSecretStoreProviderId({
        storeProviderId: LOCAL_SECRET_PROVIDER_ID,
        configStoreProviderId: KEYCHAIN_SECRET_PROVIDER_ID,
        env: {
          EXECUTOR_SECRET_STORE_PROVIDER: KEYCHAIN_SECRET_PROVIDER_ID,
        },
        platform: "linux",
      });

      expect(resolved).toBe(LOCAL_SECRET_PROVIDER_ID);
    }),
  );

  it.effect("prefers env default over config default", () =>
    Effect.gen(function* () {
      const resolved = yield* resolveDefaultSecretStoreProviderId({
        configStoreProviderId: LOCAL_SECRET_PROVIDER_ID,
        env: {
          EXECUTOR_SECRET_STORE_PROVIDER: KEYCHAIN_SECRET_PROVIDER_ID,
        },
        platform: "linux",
      });

      expect(resolved).toBe(KEYCHAIN_SECRET_PROVIDER_ID);
    }),
  );

  it.effect("uses config default when env and explicit defaults are absent", () =>
    Effect.gen(function* () {
      const resolved = yield* resolveDefaultSecretStoreProviderId({
        configStoreProviderId: LOCAL_SECRET_PROVIDER_ID,
        env: {},
        platform: "linux",
      });

      expect(resolved).toBe(LOCAL_SECRET_PROVIDER_ID);
    }),
  );

  it.effect("instance config respects config default and env override", () =>
    Effect.gen(function* () {
      const previous = process.env.EXECUTOR_SECRET_STORE_PROVIDER;

      try {
        delete process.env.EXECUTOR_SECRET_STORE_PROVIDER;
        const resolveFromConfig = createLocalInstanceConfigResolver({
          localConfig: {
            secrets: {
              defaults: {
                store: "local",
              },
            },
          },
        });
        const fromConfig = yield* resolveFromConfig();
        expect(fromConfig.defaultSecretStoreProvider).toBe("local");

        process.env.EXECUTOR_SECRET_STORE_PROVIDER = "keychain";
        const resolveFromEnv = createLocalInstanceConfigResolver({
          localConfig: {
            secrets: {
              defaults: {
                store: "local",
              },
            },
          },
        });
        const fromEnv = yield* resolveFromEnv();
        expect(fromEnv.defaultSecretStoreProvider).toBe("keychain");
      } finally {
        if (previous === undefined) {
          delete process.env.EXECUTOR_SECRET_STORE_PROVIDER;
        } else {
          process.env.EXECUTOR_SECRET_STORE_PROVIDER = previous;
        }
      }
    }),
  );
});
