// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useStudySync } from '../src/store/useStudySync';
import { createSeedData } from '../src/lib/seed';
import { cloudRepository, CloudConflictError } from '../src/lib/repository';

const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(() => ({
    data: { subscription: { unsubscribe() {} } },
  })),
  signOut: vi.fn(),
}));
vi.mock('../src/lib/supabase', () => ({
  supabase: { auth },
  isSupabaseConfigured: true,
}));
it('isolates accounts, detects cloud conflicts and preserves edits during pulls', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const root = createRoot(document.createElement('div'));
  let app: ReturnType<typeof useStudySync>;
  const toast = vi.fn(),
    confirm = async () => true;
  function Harness() {
    app = useStudySync(toast, confirm);
    return null;
  }
  const fetch = vi
    .spyOn(cloudRepository, 'fetchCloudState')
    .mockImplementation(async (id) => {
      const data = createSeedData();
      data.profile.name = id;
      return { data, updatedAt: 'v1' };
    });
  const save = vi
    .spyOn(cloudRepository, 'saveCloudState')
    .mockRejectedValue(new CloudConflictError());
  await act(async () => root.render(<Harness />));
  const change = auth.onAuthStateChange.mock.calls[0][0] as unknown as (
    s: string,
    u: unknown
  ) => void;
  const login = (id: string) =>
    act(async () => change('SIGNED_IN', { user: { id } }));
  await login('alice');
  expect(app!.data.profile.name).toBe('alice');
  await act(async () =>
    app.setData((d) => ({ ...d, profile: { ...d.profile, name: 'mine' } }))
  );
  fetch.mockResolvedValueOnce({ data: createSeedData(), updatedAt: 'v2' });
  await act(async () => app.syncNow());
  expect(app!.syncError).toContain('v2');
  expect(save).toHaveBeenCalledTimes(1);
  let pending: Promise<void>;
  await act(async () => {
    pending = app.pullFromCloud();
    app.setData((d) => ({ ...d, profile: { ...d.profile, name: 'new' } }));
    await pending;
  });
  expect(app!.data.profile.name).toBe('new');
  await login('bob');
  expect(app!.data.profile.name).toBe('bob');
  await act(async () => change('SIGNED_OUT', null));
  expect(app!.data.profile.name).not.toBe('bob');
  expect(app!.canUndo).toBe(false);
  await act(async () => root.unmount());
});
