import { act, renderHook } from '@testing-library/react-hooks';
import useIdle from '../src/useIdle';

describe('useIdle cleanup', () => {
  beforeEach(() => {
    jest.useFakeTimers('modern');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('cancels the pending idle timeout and trailing activity on unmount', () => {
    const { unmount } = renderHook(() => useIdle(1000));

    act(() => {
      window.dispatchEvent(new Event('mousemove'));
      window.dispatchEvent(new Event('mousemove'));
    });
    jest.advanceTimersByTime(0);
    expect(jest.getTimerCount()).toBe(2);

    unmount();
    jest.advanceTimersByTime(0);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('returns to active on visibility changes and restarts the idle timer', () => {
    const { result } = renderHook(() => useIdle(1000, true));

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(false);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(true);
  });

  it('keeps only the new timeout when the delay changes', () => {
    const { result, rerender } = renderHook((ms) => useIdle(ms), { initialProps: 100 });

    rerender(500);
    expect(jest.getTimerCount()).toBe(1);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(result.current).toBe(false);
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(result.current).toBe(true);
  });
});
