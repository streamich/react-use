# `useStartTyping`

React sensor hook that fires a callback when user starts typing. Can be used
to focus default input field on the page.
The callback is skipped while an input, textarea, or editable HTML region has focus.

## Usage

```jsx
import {useStartTyping} from 'react-use';

const Demo = () => {
  useStartTyping(() => alert('Started typing...'));

  return null;
};
```
