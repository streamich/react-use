# `useStateWithHistory`

Stores defined amount of previous state values and provides handles to travel through them.

## Usage

## Reference

```typescript
const [state, setState, stateHistory] = useStateWithHistory<S = undefined>(
  initialState?: S | (()=>S),
  capacity?: number = 10,
  initialHistory?: S[]
);
```

- **`state`**, **`setState`** and **`initialState`** are exactly the same with native React's `useState` hook;
- **`capacity`** - amount of history entries held by storage;
- **`initialHistory`** - the hook makes a shallow copy of the array on mount. It leaves the original array unchanged but shares references to its objects.
  The hook appends `initialState` if needed and keeps the last `capacity` entries. Without an initial history, it starts with `[initialState]`;
- **`stateHistory`** - an object containing history state:
    - **`history`**_`: S[]`_ - an array of history entries. The hook may replace the array when it trims older entries or discards forward history after a new update;
    - **`position`**_`: number`_ - current position _index_ in history;
    - **`capacity`**_`: number = 10`_ - maximum amount of history entries;
    - **`back`**_`: (amount?: number) => void`_ - go back in state history, it will cause `setState` to be invoked and component re-render.
    If first element of history reached, the call will have no effect;
    - **`forward`**_`: (amount?: number) => void`_ - go forward in state history, it will cause `setState` to be invoked and component re-render.  
    If last element of history is reached, the call will have no effect;
    - **`go`**_`: (position: number) => void`_ - go to arbitrary position in history.  
    In case `position` is non-negative it will count elements from beginning.
    Negative `position` will cause elements counting from the end, so `go(-1)` selects the last entry and `go(-2)` selects the second-to-last entry when available;
    
