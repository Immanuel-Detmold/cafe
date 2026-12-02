import { useUpdateAppData } from '@/data/useAppData'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Run the hook's mutationFn directly: useMutation returns its options here.
vi.mock('@tanstack/react-query', () => ({
  useMutation: (options: unknown) => options,
  useQuery: (options: unknown) => options,
}))
vi.mock('@/App', () => ({ queryClient: { invalidateQueries: vi.fn() } }))

const result = vi.hoisted(() => ({
  value: { data: null as unknown, error: null as unknown },
}))
const calls = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn() }))

vi.mock('@/services/supabase', () => ({
  supabase: {
    from: () => ({
      update: (values: unknown) => {
        calls.update(values)
        return {
          eq: (column: string, value: string) => {
            calls.eq(column, value)
            return { select: () => Promise.resolve(result.value) }
          },
        }
      },
    }),
  },
}))

type Options = {
  mutationFn: (vars: { key: string; value: string }) => Promise<unknown>
}
// Not rendered in a component: the mocked useMutation is a plain function.
const getMutationOptions = useUpdateAppData
const mutationFn = (getMutationOptions() as unknown as Options).mutationFn

describe('useUpdateAppData', () => {
  beforeEach(() => {
    calls.update.mockClear()
    calls.eq.mockClear()
  })

  it('updates the row matching the key and returns it', async () => {
    const row = { key: 'table_count', value: '12' }
    result.value = { data: [row], error: null }
    await expect(
      mutationFn({ key: 'table_count', value: '12' }),
    ).resolves.toEqual([row])
    expect(calls.update).toHaveBeenCalledWith(
      expect.objectContaining({ value: '12' }),
    )
    expect(calls.eq).toHaveBeenCalledWith('key', 'table_count')
  })

  it('throws when no row was updated (missing key or RLS)', async () => {
    result.value = { data: [], error: null }
    await expect(
      mutationFn({ key: 'does_not_exist', value: '1' }),
    ).rejects.toThrow(/does_not_exist.*nicht gespeichert/)
  })

  it('rethrows Supabase errors', async () => {
    const error = new Error('permission denied')
    result.value = { data: null, error }
    await expect(mutationFn({ key: 'x', value: '1' })).rejects.toBe(error)
  })
})
