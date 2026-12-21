import { StrictMode } from 'react';
import { act as domAct, renderHook as renderDOMHook } from '@testing-library/react-hooks/dom';
import { act, renderHook } from '@testing-library/react-hooks';
import { isBrowser } from '../src/misc/util';
import useGetSet from '../src/useGetSet';

const setUp = (initialValue: any) => renderHook(() => useGetSet(initialValue));

beforeEach(() => {
  jest.useFakeTimers();
});

it('should init getter and setter', () => {
  const { result } = setUp('foo');
  const [get, set] = result.current;

  expect(get).toBeInstanceOf(Function);
  expect(set).toBeInstanceOf(Function);
});

it('should get current value', () => {
  const { result } = setUp('foo');
  const [get] = result.current;

  const currentValue = get();

  expect(currentValue).toBe('foo');
});

it('should set new value', () => {
  const { result } = setUp('foo');
  const [get, set] = result.current;

  act(() => set('bar'));

  const currentValue = get();
  expect(currentValue).toBe('bar');
});

/**
 * This test implements the special demo in storybook that increments a number
 * after 1 second on each click.
 */
it('should get and set expected values when used in nested functions', () => {
  const onClick = jest.fn(() => {
    setTimeout(() => {
      set(get() + 1);
    }, 1000);
  });

  const { result } = setUp(0);
  const [get, set] = result.current;

  // simulate 3 clicks
  onClick();
  onClick();
  onClick();

  // fast-forward until all timers have been executed
  act(() => {
    jest.runAllTimers();
  });

  const currentValue = get();
  expect(currentValue).toBe(3);
  expect(onClick).toHaveBeenCalledTimes(3);
});

it.each([undefined, null, false, 0, { count: 1 }])(
  'should initialize %p only once across five renders',
  (value) => {
    const init = jest.fn(() => value);
    const { result, rerender } = renderHook(() => useGetSet(init));

    for (let i = 0; i < 4; i++) rerender();

    expect(result.current[0]()).toBe(value);
    expect(init).toHaveBeenCalledTimes(1);
  }
);

it('should ignore a replacement initializer until remount', () => {
  const first = jest.fn(() => 1);
  const next = jest.fn(() => 2);
  const { result, rerender, unmount } = renderHook((init) => useGetSet(init), {
    initialProps: first,
  });

  rerender(next);
  expect(result.current[0]()).toBe(1);
  expect(next).not.toHaveBeenCalled();
  unmount();

  const remounted = renderHook(() => useGetSet(next));
  expect(remounted.result.current[0]()).toBe(2);
  expect(next).toHaveBeenCalledTimes(1);
});

it('should keep stable accessors and update from undefined without reinitializing', () => {
  const init = jest.fn(() => 1);
  const { result, rerender } = renderHook(() => useGetSet<number | undefined>(init));
  const [get, set] = result.current;

  act(() => set(undefined));
  rerender();
  expect(get()).toBeUndefined();
  act(() => set((prev) => (prev === undefined ? 3 : prev + 1)));
  act(() => set((prev) => (prev || 0) + 1));
  expect(get()).toBe(4);
  expect(result.current[0]).toBe(get);
  expect(result.current[1]).toBe(set);
  expect(init).toHaveBeenCalledTimes(1);
});

it('should only initialize on mount and remount in StrictMode', () => {
  const render = isBrowser ? renderDOMHook : renderHook;
  const strictAct = isBrowser ? domAct : act;
  const init = jest.fn(() => 1);
  const mount = () => render(() => useGetSet<number | undefined>(init), { wrapper: StrictMode });
  const { result, rerender, unmount } = mount();
  const mountCalls = init.mock.calls.length;
  expect(mountCalls).toBeGreaterThan(0);

  rerender();
  expect(init).toHaveBeenCalledTimes(mountCalls);
  strictAct(() => result.current[1](undefined));
  rerender();
  expect(result.current[0]()).toBeUndefined();
  expect(init).toHaveBeenCalledTimes(mountCalls);

  unmount();
  const remounted = mount();
  expect(remounted.result.current[0]()).toBe(1);
  expect(init.mock.calls.length).toBeGreaterThan(mountCalls);
});
