import { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform } from 'react-native';

export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const animate = (duration: number) => {
      if (duration > 0) LayoutAnimation.configureNext(LayoutAnimation.create(duration, 'keyboard'));
    };
    const show = Keyboard.addListener('keyboardWillShow', (event) => {
      animate(event.duration);
      setHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardWillHide', (event) => {
      animate(event.duration);
      setHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}
