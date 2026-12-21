# `useGetSet`

React state hook that returns state getter function instead of
raw state itself, this prevents subtle bugs when state is used
in nested functions.

You can pass a function to compute the initial value, for example `useGetSet(() => buildIndex(items))`.
The hook evaluates it on mount and ignores it on subsequent renders, even when the stored value is `undefined`.
Keep the initializer pure because Strict Mode can call it more than once during development.

## Usage

Below example uses `useGetSet` to increment a number after 1 second
on each click.

```jsx
import {useGetSet} from 'react-use';

const Demo = () => {
  const [get, set] = useGetSet(0);
  const onClick = () => {
    setTimeout(() => {
      set(get() + 1)
    }, 1_000);
  };

  return (
    <button onClick={onClick}>Clicked: {get()}</button>
  );
};
```

If you would do this example in a naive way using regular `useState`
hook, the counter would not increment correctly if you click fast multiple times.

```jsx
const DemoWrong = () => {
  const [cnt, set] = useState(0);
  const onClick = () => {
    setTimeout(() => {
      set(cnt + 1)
    }, 1_000);
  };

  return (
    <button onClick={onClick}>Clicked: {cnt}</button>
  );
};
```
