import { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform } from 'react-native';

const ANDROID_DURATION = 180;

export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const animate = (duration: number) => {
      if (duration <= 0) return;
      LayoutAnimation.configureNext(
        LayoutAnimation.create(duration, ios ? 'keyboard' : 'easeInEaseOut'),
      );
    };
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) => {
      animate(ios ? event.duration : ANDROID_DURATION);
      setHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (event) => {
      animate(ios ? event.duration : ANDROID_DURATION);
      setHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}
