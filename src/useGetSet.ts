import { Dispatch, useMemo, useRef } from 'react';
import useUpdate from './useUpdate';
import { IHookStateInitAction, IHookStateSetAction, resolveHookState } from './misc/hookState';

export default function useGetSet<S>(
  initialState: IHookStateInitAction<S>
): [get: () => S, set: Dispatch<IHookStateSetAction<S>>] {
  const ref = useRef<{ value: S }>();
  if (ref.current === undefined) {
    ref.current = { value: resolveHookState(initialState) };
  }
  const state = ref.current;
  const update = useUpdate();

  return useMemo(
    () => [
      () => state.value,
      (newState: IHookStateSetAction<S>) => {
        state.value = resolveHookState(newState, state.value);
        update();
      },
    ],
    [state, update]
  );
}
