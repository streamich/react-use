# `useQueue`

React state hook that manages a first-in, first-out (FIFO) queue.

`remove()` returns the oldest item, or `undefined` when the queue is empty.
Calls to `add()` and `remove()` take effect in call order, even when React
batches the updates. The `first`, `last`, and `size` values reflect the
current render. They change when React commits the corresponding updates.

For example, given `const { remove } = useQueue(['a', 'b'])`, calling
`remove()` twice in the same event handler returns `'a'` and then `'b'`.

## Usage

```jsx
import { useQueue } from 'react-use';

const Demo = () => {
  const { add, remove, first, last, size } = useQueue();

  return (
    <div>
      <ul>
        <li>first: {first}</li>
        <li>last: {last}</li>
        <li>size: {size}</li>
      </ul>
      <button onClick={() => add((last || 0) + 1)}>Add</button>
      <button onClick={() => remove()}>Remove</button>
    </div>
  );
};
```
