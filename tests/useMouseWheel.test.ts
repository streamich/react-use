/** @jest-environment jsdom */
import { act, renderHook } from '@testing-library/react-hooks';
import useMouseWheel from '../src/useMouseWheel';

it('accumulates wheel deltas received before the next render', () => {
  const { result } = renderHook(() => useMouseWheel());
  expect(result.current).toBe(0);

  act(() => {
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 10 }));
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: -3 }));
  });
  expect(result.current).toBe(7);

  act(() => {
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 5 }));
  });
  expect(result.current).toBe(12);
});
