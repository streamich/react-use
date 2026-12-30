# `useMouseWheel` 
Returns the sum of the `deltaY` values from wheel events on the window since the hook mounted.

## Usage

```jsx
import { useMouseWheel } from 'react-use';

const Demo = () => {
  const mouseWheel = useMouseWheel()
  return (
    <>
      <h3>delta Y Scrolled: {mouseWheel}</h3>
    </>
  );
};
```
