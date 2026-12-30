import { useEffect, useState } from 'react';
import { off, on } from './misc/util';

export default () => {
  const [mouseWheelScrolled, setMouseWheelScrolled] = useState(0);
  useEffect(() => {
    const updateScroll = ({ deltaY }: WheelEvent) => {
      setMouseWheelScrolled((total) => total + deltaY);
    };
    on(window, 'wheel', updateScroll, false);
    return () => off(window, 'wheel', updateScroll);
  }, []);
  return mouseWheelScrolled;
};
