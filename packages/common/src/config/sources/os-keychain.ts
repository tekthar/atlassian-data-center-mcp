import type { ConfigKey, ProductDefinition, SourceId, WritableSource } from '../source.js';
import { LEGACY_KEYCHAIN_SERVICE, SHARED_SETTING_PREFIX, sharedSetting, toolName } from '../names.js';
import { resolveKeychainBackend, type KeychainBackend } from './keychain-backend.js';

export const KEYCHAIN_ENV_VAR = `${SHARED_SETTING_PREFIX}KEYCHAIN`;

export type OsKeychainDeps = {
  resolveBackend: () => KeychainBackend | undefined;
  env: Record<string, string | undefined>;
};

const accountFor = (product: ProductDefinition) => `${product.id}-token`;

/**
 * The token in the OS keychain: macOS Keychain, Windows Credential Manager, or the Secret Service keyring on
 * Linux, under the server's own name (service `mcp-jira-dc`, account `jira-token`). Only the token is kept here;
 * the other settings stay in the home file. `MCP_DC_KEYCHAIN=off` leaves the keychain alone, so the token stays in
 * the home file.
 */
export class OsKeychainSource implements WritableSource {
  readonly id: SourceId = 'os-keychain';
  readonly priority = 40;

  private backend: KeychainBackend | undefined;
  private resolved = false;
  private readonly cache = new Map<string, string | undefined>();
  private readonly deps: OsKeychainDeps;

  constructor(deps: Partial<OsKeychainDeps> = {}) {
    this.deps = { resolveBackend: () => resolveKeychainBackend(), env: process.env, ...deps };
  }

  isAvailable(): boolean {
    return this.getBackend() !== undefined;
  }

  read(product: ProductDefinition, key: ConfigKey): string | undefined {
    const backend = key === 'token' ? this.getBackend() : undefined;
    if (!backend) return undefined;
    if (!this.cache.has(product.id)) {
      const own = backend.get(toolName(product.id), accountFor(product)) || undefined;
      this.cache.set(product.id, own ?? this.adoptLegacyToken(backend, product));
    }
    return this.cache.get(product.id);
  }

  describe(): string {
    return this.getBackend()?.name ?? 'OS keychain';
  }

  /** Where the product's token is kept, for setup's summary. */
  describeForProduct(product: ProductDefinition): string {
    return `${this.describe()} (service ${toolName(product.id)}, account ${accountFor(product)})`;
  }

  write(product: ProductDefinition, key: ConfigKey, value: string): void {
    if (key !== 'token') throw new Error('The OS keychain only stores the token');
    const backend = this.getBackend();
    if (!backend) throw new Error('There is no OS keychain to use on this machine');
    backend.set(toolName(product.id), accountFor(product), value);
    this.cache.set(product.id, value);
  }

  clear(product: ProductDefinition, key: ConfigKey): void {
    const backend = key === 'token' ? this.getBackend() : undefined;
    if (!backend) return;
    backend.delete(toolName(product.id), accountFor(product));
    this.cache.set(product.id, undefined);
  }

  /**
   * Copies the token a version before 0.50.0 saved under the `atlassian-dc-mcp` service, which stays as it is.
   * When the copy fails, the old entry is read in place.
   */
  private adoptLegacyToken(backend: KeychainBackend, product: ProductDefinition): string | undefined {
    const token = backend.get(LEGACY_KEYCHAIN_SERVICE, accountFor(product)) || undefined;
    if (token === undefined) return undefined;
    try {
      backend.set(toolName(product.id), accountFor(product), token);
    } catch {
      // Read in place.
    }
    return token;
  }

  private getBackend(): KeychainBackend | undefined {
    if (!this.resolved) {
      const off = ['off', 'false', '0', 'no'].includes((sharedSetting('KEYCHAIN', this.deps.env) ?? '').trim().toLowerCase());
      this.backend = off ? undefined : this.deps.resolveBackend();
      this.resolved = true;
    }
    return this.backend;
  }
}
