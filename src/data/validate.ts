import { getBalance } from '@/domain/ledger';
import { SCHEMA_VERSION, type AppData } from '@/domain/types';

const RECORD_KEYS = [
  'users',
  'communities',
  'memberships',
  'posts',
  'proposals',
  'exchanges',
  'conversations',
  'messages',
  'notifications',
  'reviews',
  'reports',
  'impactBaselines',
] as const;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Structural + invariant check for persisted state. Anything that fails is treated as unusable and replaced
 * by a fresh seed rather than risking corrupt balances on stage.
 */
export function isValidAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== SCHEMA_VERSION) return false;
  if (typeof value.seq !== 'number' || typeof value.currentUserId !== 'string' || typeof value.activeCommunityId !== 'string') return false;
  if (!RECORD_KEYS.every((k) => isRecord(value[k]))) return false;
  if (!Array.isArray(value.ledger)) return false;
  const data = value as unknown as AppData;
  if (!data.users[data.currentUserId] || !data.communities[data.activeCommunityId]) return false;
  for (const tx of data.ledger) {
    if (!isRecord(tx) || !Number.isSafeInteger(tx.amount) || tx.amount <= 0) return false;
  }
  // No wallet may ever be negative.
  const wallets = new Set(data.ledger.map((tx) => `${tx.communityId}\u0000${tx.userId}`));
  for (const key of wallets) {
    const [c, u] = key.split('\u0000') as [string, string];
    const b = getBalance(data, c, u);
    if (b.available < 0 || b.reserved < 0) return false;
  }
  return true;
}
