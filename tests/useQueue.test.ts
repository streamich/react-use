import { act, renderHook } from '@testing-library/react-hooks';
import useQueue from '../src/useQueue';

const setUp = (initialQueue?: any[]) => renderHook(() => useQueue(initialQueue));

it('takes initial state', () => {
  const { result } = setUp([1, 2, 3]);
  const { first, last, size } = result.current;
  expect(first).toEqual(1);
  expect(last).toEqual(3);
  expect(size).toEqual(3);
});

it('appends new member', () => {
  const { result } = setUp([1, 2]);
  act(() => {
    result.current.add(3);
  });
  const { first, last, size } = result.current;
  expect(first).toEqual(1);
  expect(last).toEqual(3);
  expect(size).toEqual(3);
});

it('pops oldest member', () => {
  const { result } = setUp([1, 2]);
  act(() => {
    result.current.remove();
  });
  const { first, size } = result.current;
  expect(first).toEqual(2);
  expect(size).toEqual(1);
});

it('returns removed items in order within a single batch', () => {
  const { result } = setUp(['a', 'b', 'c']);
  const removed: string[] = [];
  act(() => {
    removed.push(result.current.remove(), result.current.remove());
  });
  expect(removed).toEqual(['a', 'b']);
  expect(result.current.first).toBe('c');
  expect(result.current.size).toBe(1);
});

it('returns the removed item for each separate update', () => {
  const { result } = renderHook(() => useQueue(['a', 'b', 'c']));
  const removed: string[] = [];

  for (let i = 0; i < 3; i++) {
    act(() => {
      removed.push(result.current.remove());
    });
  }

  expect(removed).toEqual(['a', 'b', 'c']);
  expect(result.current.size).toBe(0);
});

it('uses the current queue in retained methods without mutating the initial list', () => {
  const initial = [1];
  const { result } = setUp(initial);
  const { add, remove } = result.current;
  const removed: number[] = [];
  act(() => {
    add(2);
    removed.push(remove());
  });
  act(() => {
    removed.push(remove());
    add(3);
  });
  expect(removed).toEqual([1, 2]);
  expect(initial).toEqual([1]);
  expect(result.current.first).toBe(3);
  expect(result.current.last).toBe(3);
});

it('handles an empty queue, falsy values and object identity', () => {
  const { result } = setUp();
  const item = {};
  const removed: any[] = [];
  act(() => {
    removed.push(result.current.remove());
    [0, false, '', item].forEach(result.current.add);
    for (let i = 0; i < 4; i++) {
      removed.push(result.current.remove());
    }
  });
  expect(removed).toEqual([undefined, 0, false, '', item]);
  expect(removed[4]).toBe(item);
  expect(result.current.size).toBe(0);
});

it('keeps the rendered snapshot until the batch commits', () => {
  const initial = Object.freeze(['a', 'b']);
  const { result, rerender } = renderHook((items: string[]) => useQueue(items), {
    initialProps: initial as string[],
  });
  const snapshot = result.current;
  const removed: string[] = [];
  rerender(['ignored']);
  act(() => {
    removed.push(snapshot.remove());
    result.current.add('c');
    removed.push(result.current.remove());
  });
  expect(removed).toEqual(['a', 'b']);
  expect([snapshot.first, snapshot.last, snapshot.size]).toEqual(['a', 'b', 2]);
  expect([result.current.first, result.current.last, result.current.size]).toEqual(['c', 'c', 1]);
});

it('preserves FIFO order across a long drain and a refill', () => {
  const initial = Array.from({ length: 129 }, (_, index) => index);
  const { result } = setUp(initial);
  const { add, remove } = result.current;
  const removed: number[] = [];

  act(() => {
    for (let i = 129; i < 260; i++) add(i);
    for (let i = 0; i < 65; i++) removed.push(remove());
  });
  expect([result.current.first, result.current.last, result.current.size]).toEqual([65, 259, 195]);
  act(() => {
    for (let i = 65; i < 129; i++) removed.push(remove());
  });
  expect([result.current.first, result.current.last, result.current.size]).toEqual([129, 259, 131]);
  act(() => {
    for (let i = 129; i < 260; i++) removed.push(remove());
    add(260);
  });
  expect(removed).toEqual(Array.from({ length: 260 }, (_, index) => index));
  expect([result.current.first, result.current.last, result.current.size]).toEqual([260, 260, 1]);
});

it('keeps the last item when a falsy value or callback is enqueued', () => {
  const callback = jest.fn();
  const { result } = setUp([1]);
  act(() => result.current.add(undefined));
  expect(result.current.last).toBeUndefined();
  act(() => result.current.add(callback));
  expect(result.current.last).toBe(callback);
  act(() => {
    result.current.remove();
    result.current.remove();
  });
  expect(result.current.first).toBe(callback);
  expect(callback).not.toHaveBeenCalled();
});

it('does not reuse a caller-owned array after the first update', () => {
  const initial = [1, 2];
  const { result } = setUp(initial);
  act(() => result.current.add(3));
  initial[0] = 99;
  expect(result.current.first).toBe(1);
  act(() => {
    expect(result.current.remove()).toBe(1);
    expect(result.current.remove()).toBe(2);
  });
  expect(result.current.first).toBe(3);
});

it('keeps snapshots stable while appending and consuming multiple batches', () => {
  const { result } = setUp([0]);
  act(() => {
    for (let i = 1; i <= 32; i++) result.current.add(i);
  });
  const snapshot = result.current;
  const removed: number[] = [];
  act(() => {
    for (let i = 33; i <= 65; i++) snapshot.add(i);
    for (let i = 0; i < 65; i++) removed.push(snapshot.remove());
  });
  expect(removed).toEqual(Array.from({ length: 65 }, (_, index) => index));
  expect([snapshot.first, snapshot.last, snapshot.size]).toEqual([0, 32, 33]);
  expect([result.current.first, result.current.last, result.current.size]).toEqual([65, 65, 1]);
});

it('picks up changes made to the initial array before the first update', () => {
  const initial = ['a', 'b'];
  const { result } = setUp(initial);
  initial.pop();
  act(() => result.current.add('c'));
  expect([result.current.first, result.current.last, result.current.size]).toEqual(['a', 'c', 2]);
  act(() => {
    expect([result.current.remove(), result.current.remove()]).toEqual(['a', 'c']);
  });
});

it('detaches the remaining items after removing from the initial queue', () => {
  const initial = [0, 1, 2, 3, 4, 5];
  const { result } = setUp(initial);
  act(() => {
    expect(result.current.remove()).toBe(0);
  });
  initial[1] = 100;
  expect(result.current.first).toBe(1);
  expect(result.current.size).toBe(5);
});

it('preserves item identity and old snapshots during repeated partial drains', () => {
  const initial = Array.from({ length: 17 }, (_, id) => ({ id }));
  const expected = initial.slice();
  const { result } = setUp(initial);
  const snapshot = result.current;
  for (let round = 0; round < 12; round++) {
    act(() => {
      for (let i = 0; i < 5; i++) {
        const item = { id: 17 + round * 5 + i };
        snapshot.add(item);
        expected.push(item);
      }
      for (let i = 0; i < 5; i++) expect(snapshot.remove()).toBe(expected.shift());
    });
    expect(result.current.first).toBe(expected[0]);
    expect(result.current.last).toBe(expected[16]);
    expect(result.current.size).toBe(17);
  }
  expect(snapshot.first).toBe(initial[0]);
  expect(snapshot.last).toBe(initial[16]);
  act(() => {
    for (const item of expected) expect(snapshot.remove()).toBe(item);
  });
  expect(result.current.size).toBe(0);
});
