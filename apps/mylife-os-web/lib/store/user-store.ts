import { create, type StateCreator, type StoreApi, type UseBoundStore } from "zustand"

const resets = new Set<() => void>()

/**
 * A Zustand store with something of the signed-in user in it. It goes back to its first state when
 * someone signs in, so the next person in the same tab never sees what the one before left there.
 *
 * Never change it while rendering on the server: there one store serves every visitor.
 */
export function createUserStore<T>(initializer: StateCreator<T>): UseBoundStore<StoreApi<T>> {
  const store = create<T>()(initializer)
  resets.add(() => store.setState(store.getInitialState(), true))
  return store
}

/** Called by `forgetEarlierUser`, at every sign-in. */
export const resetUserStores = (): void => resets.forEach((reset) => reset())
