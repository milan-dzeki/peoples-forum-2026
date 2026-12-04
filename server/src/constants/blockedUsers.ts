export const BLOCKED_USERS_FIELD_NAMES = {
  BLOCKER: 'blocker',
  BLOCKED: 'blocked',
  PAIR_KEY: 'pairKey'
} as const;

export const BLOCK_RELATION = {
  BLOCKED_USER: 'blocked-user',
  BLOCKED_BY_USER: 'blocked-by-user',
  NONE: 'none'
} as const;

export type BlockRelation = typeof BLOCK_RELATION[keyof typeof BLOCK_RELATION];