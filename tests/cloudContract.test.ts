import { expect, it, vi } from 'vitest';
import { createSeedData } from '../src/lib/seed';
import { CloudConflictError, SupabaseRepository } from '../src/lib/repository';

const api = vi.hoisted(() => ({
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
}));
vi.mock('../src/lib/supabase', () => ({ supabase: api }));

it('passes the complete server timestamp to the owner-scoped conditional update', async () => {
  const client = new SupabaseRepository();
  const data = createSeedData();
  const stamp = '2026-12-25T12:00:00.000001+00:00';
  const next = '2026-12-25T12:00:00.000002+00:00';
  api.maybeSingle
    .mockResolvedValueOnce({ data: { data, updated_at: stamp } })
    .mockResolvedValueOnce({ data: { updated_at: next } });
  const current = await client.fetchCloudState('owner');
  api.eq.mockClear();
  expect(
    await client.saveCloudState('owner', data, current!.updatedAt),
  ).toEqual({ updatedAt: next });
  expect(api.eq.mock.calls).toEqual([
    ['user_id', 'owner'],
    ['updated_at', stamp],
  ]);
  expect(api.update).toHaveBeenCalledWith(
    expect.objectContaining({ schema_version: 1, user_id: 'owner', data }),
  );
});
it('reports conflicts for concurrent initial inserts and stale updates', async () => {
  const client = new SupabaseRepository();
  api.maybeSingle
    .mockResolvedValueOnce({ error: { code: '23505' } })
    .mockResolvedValueOnce({ data: null, error: null });
  for (const version of [null, '2026-12-25T12:00:00.123456Z']) {
    await expect(
      client.saveCloudState('owner', createSeedData(), version),
    ).rejects.toBeInstanceOf(CloudConflictError);
  }
  expect(api.insert).toHaveBeenCalledTimes(1);
});
