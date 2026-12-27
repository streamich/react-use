import { act, renderHook } from '@testing-library/react-hooks';
import logger from 'redux-logger';
import thunk from 'redux-thunk';
import createReducer, { Middleware } from '../src/factory/createReducer';

it('should init reducer hook function', () => {
  const useSomeReducer = createReducer();
  expect(useSomeReducer).toBeInstanceOf(Function);
});

/**
 * This test suite implements the special demo in storybook that creates a
 * reducer with thunk and logger for using a simple counter
 */
describe('when using created reducer hook', () => {
  const initialCount = 1;
  let originalLog;
  let originalGroup;
  const mockLog = jest.fn();
  const mockGroup = jest.fn();

  function reducer(state, action) {
    switch (action.type) {
      case 'increment':
        return { count: state.count + 1 };
      case 'decrement':
        return { count: state.count - 1 };
      case 'reset':
        return { count: action.payload };
      default:
        throw new Error();
    }
  }

  // Action creator to increment count, wait a second and then reset
  const addAndReset = () => {
    return (dispatch) => {
      dispatch({ type: 'increment' });

      setTimeout(() => {
        dispatch({ type: 'reset', payload: initialCount });
      }, 1000);
    };
  };

  const setUp = () => {
    const useThunkReducer = createReducer(thunk, logger);
    return renderHook(() => useThunkReducer(reducer, { count: initialCount }));
  };

  beforeAll(() => {
    originalLog = console.log;
    originalGroup = console.group;
    console.log = mockLog;
    console.group = mockGroup;
  });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    console.log = originalLog;
    console.group = originalGroup;
  });

  it('should init state and dispatcher', () => {
    const { result } = setUp();
    const [state, dispatch] = result.current;

    expect(state).toEqual({ count: 1 });
    expect(dispatch).toBeInstanceOf(Function);
  });

  it.each`
    actionType     | expectedCount | payload
    ${'increment'} | ${2}          | ${undefined}
    ${'decrement'} | ${0}          | ${undefined}
    ${'reset'}     | ${1}          | ${1}
  `('should handle "$actionType" action', ({ actionType, expectedCount, payload }) => {
    const { result } = setUp();
    const [, dispatch] = result.current;
    expect(mockLog).not.toHaveBeenCalled();

    act(() => {
      dispatch({ type: actionType, payload });
    });

    expect(result.current[0]).toEqual({ count: expectedCount });
    expect(mockLog).toHaveBeenCalled();
  });

  it('should handle async action with several middlewares', () => {
    const { result } = setUp();
    const [, dispatch] = result.current;
    expect(mockLog).not.toHaveBeenCalled();

    act(() => {
      dispatch(addAndReset());
    });

    expect(result.current[0]).toEqual({ count: 2 });
    expect(mockLog).toHaveBeenCalled();

    // fast-forward until all timers have been executed
    act(() => {
      jest.runAllTimers();
    });

    expect(result.current[0]).toEqual({ count: 1 });
  });

  it('should support typed Redux-style middleware and return dispatched action', () => {
    type CounterState = { count: number };
    type CounterAction = { type: 'increment' } | { type: 'add'; amount: number };

    interface ReduxLikeDispatch<A = { type: string }> {
      <T extends A>(action: T): T;
    }

    const passthroughMiddleware =
      (api: { dispatch: ReduxLikeDispatch<CounterAction>; getState: () => CounterState }) =>
      (next: ReduxLikeDispatch<CounterAction>) =>
      (action: CounterAction) => {
        expect(typeof api.getState().count).toBe('number');
        return next(action);
      };

    const customTypedMiddleware: Middleware<CounterAction, CounterState> =
      () => (next) => (action) =>
        next(action);

    const typedReducer = (state: CounterState, action: CounterAction): CounterState => {
      switch (action.type) {
        case 'increment':
          return { count: state.count + 1 };
        case 'add':
          return { count: state.count + action.amount };
      }
    };

    const useTypedReducer = createReducer<CounterAction, CounterState>(
      passthroughMiddleware,
      customTypedMiddleware
    );
    const { result } = renderHook(() => useTypedReducer(typedReducer, { count: 0 }));

    let returnedAction: CounterAction | undefined;
    act(() => {
      returnedAction = result.current[1]({ type: 'add', amount: 3 });
    });

    expect(returnedAction).toEqual({ type: 'add', amount: 3 });
    expect(result.current[0]).toEqual({ count: 3 });
  });

  it('should enforce explicit Action and State types on the returned hook', () => {
    type CounterAction = { type: 'inc' };
    const numberMiddleware: Middleware<CounterAction, number> = () => (next) => (action) =>
      next(action);
    const useCounter = createReducer<CounterAction, number>(numberMiddleware);

    const { result } = renderHook(() =>
      // @ts-expect-error reducer state and action types must match <CounterAction, number>
      useCounter((state: string, action: { type: 'reset' }) => state + action.type, '')
    );

    expect(result.current[0]).toBe('');
  });
});
