import { useRef, useState } from 'react';

export interface QueueMethods<T> {
  add: (item: T) => void;
  remove: () => T;
  first: T;
  last: T;
  size: number;
}

const useQueue = <T>(initialValue: T[] = []): QueueMethods<T> => {
  const [state, set] = useState(initialValue);
  // The queue after the latest call. `state` only changes with the next render,
  // and React usually runs a state updater after `remove()` has returned.
  const latest = useRef(state);

  const update = (change: (queue: T[]) => T[]) => {
    latest.current = change(latest.current);
    // `set(latest.current)` would show the changes of a pending transition too early.
    set(change);
  };

  return {
    add: (value) => {
      update((queue) => [...queue, value]);
    },
    remove: () => {
      const removed = latest.current[0];
      update((queue) => queue.slice(1));
      return removed;
    },
    get first() {
      return state[0];
    },
    get last() {
      return state[state.length - 1];
    },
    get size() {
      return state.length;
    },
  };
};

export default useQueue;
