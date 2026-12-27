import { MutableRefObject, useCallback, useRef, useState } from 'react';
import useUpdateEffect from '../useUpdateEffect';

export type Dispatch<Action = any> = (action: Action) => any;

export interface Store<Action, State> {
  getState: () => State;
  dispatch: Dispatch<Action>;
}

export type Middleware<Action = any, State = any> = (
  store: Store<Action, State>
) => (next: Dispatch<Action>) => (action: Action) => any;

function composeMiddleware<Action, State>(chain: Middleware<Action, State>[]) {
  return (context: Store<Action, State>, dispatch: Dispatch<Action>) => {
    return chain.reduceRight((res, middleware) => {
      return middleware(context)(res);
    }, dispatch);
  };
}

function createReducer(
  ...middlewares: Middleware<any, any>[]
): <Action = any, State = any>(
  reducer: (state: State, action: Action) => State,
  initialState: State,
  initializer?: (value: State) => State
) => [State, Dispatch<Action>];
function createReducer<Action = any, State = any>(
  ...middlewares: Middleware<any, any>[]
): (
  reducer: (state: State, action: Action) => State,
  initialState: State,
  initializer?: (value: State) => State
) => [State, Dispatch<Action>];
function createReducer<Action = any, State = any>(...middlewares: Middleware<any, any>[]) {
  const composedMiddleware = composeMiddleware<any, any>(middlewares);

  return <A = Action, S = State>(
    reducer: (state: S, action: A) => S,
    initialState: S,
    initializer = (value: S) => value
  ): [S, Dispatch<A>] => {
    const ref = useRef(initializer(initialState));
    const [, setState] = useState(ref.current);

    const dispatch = useCallback(
      (action: A) => {
        ref.current = reducer(ref.current, action);
        setState(ref.current);
        return action;
      },
      [reducer]
    );

    const dispatchRef: MutableRefObject<Dispatch<A>> = useRef(
      composedMiddleware(
        {
          getState: () => ref.current,
          dispatch: (...args: [A]) => dispatchRef.current(...args),
        },
        dispatch
      )
    );

    useUpdateEffect(() => {
      dispatchRef.current = composedMiddleware(
        {
          getState: () => ref.current,
          dispatch: (...args: [A]) => dispatchRef.current(...args),
        },
        dispatch
      );
    }, [dispatch]);

    return [ref.current, dispatchRef.current];
  };
}

export default createReducer;
