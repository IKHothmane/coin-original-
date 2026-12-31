type Data = Record<string, unknown>;
export function decodeFields(fields?: Data): Data;
export function normalizeOrder(data: Data): {
  customer: Data;
  items: Data[];
  total: number;
};
export function userSql(user: Data, adminEmail?: string): string | null;
export function productSql(document: { id: string; data: Data }): string;
export function favoriteSql(userId: string, slug: string, favoritedAt?: unknown): string;
