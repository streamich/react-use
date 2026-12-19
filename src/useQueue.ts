import { useRef, useState } from 'react';

export interface QueueMethods<T> {
  add: (item: T) => void;
  remove: () => T;
  first: T;
  last: T;
  size: number;
}

type Entry<T> = { value: T; next: Entry<T> | null };
type Queue<T> = {
  front: T[];
  offset: number;
  back: Entry<T> | null;
  size: number;
  borrowed?: boolean;
};

// Keep mounting constant-time. Detach from the caller on the first write.
const fromArray = <T>(front: T[], borrowed = false): Queue<T> => ({
  front,
  offset: 0,
  back: null,
  size: front.length,
  borrowed,
});

// New entries are linked newest first. Rebuild in FIFO order only when
// the back reaches a quarter of the remaining front or half the front is spent.
const balance = <T>(front: T[], offset: number, back: Entry<T> | null, size: number): Queue<T> => {
  const remaining = front.length - offset;
  const added = size - remaining;
  if (added * 4 < remaining && offset * 2 < front.length) {
    return { front, offset, back, size };
  }
  const items = new Array<T>(size);
  for (let i = 0; i < remaining; i++) items[i] = front[offset + i];
  let end = size;
  for (let node = back; node; node = node.next) items[--end] = node.value;
  return fromArray(items);
};

const append = <T>({ front, borrowed, offset, back, size }: Queue<T>, value: T) => {
  if (!size) return fromArray([value]);
  return balance(borrowed ? front.slice() : front, offset, { value, next: back }, size + 1);
};

const drop = <T>({ front, borrowed, offset, back, size }: Queue<T>) => {
  if (size <= 1) return fromArray<T>([]);
  if (borrowed) return fromArray(front.slice(1));
  return balance(front, offset + 1, back, size - 1);
};

const useQueue = <T>(initialValue: T[] = []): QueueMethods<T> => {
  const [state, set] = useState(() => fromArray(initialValue, true));
  const pending = useRef(state);

  // Return values follow call order. React can replay the same operation
  // against a different queue when a transition is still pending.
  const update = (change: (queue: Queue<T>) => Queue<T>) => {
    const before = pending.current;
    const after = change(before);
    pending.current = after;
    set((current) => (current === before ? after : change(current)));
    return before;
  };

  return {
    add: (value) => {
      update((queue) => append(queue, value));
    },
    remove: () => {
      const { front, offset } = update(drop);
      return front[offset];
    },
    get first() {
      return state.front[state.offset];
    },
    get last() {
      return state.back ? state.back.value : state.front[state.front.length - 1];
    },
    get size() {
      return state.size;
    },
  };
};

export default useQueue;
