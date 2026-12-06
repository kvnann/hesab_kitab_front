import { useEffect, useRef, type RefObject } from 'react';
import type { TextInputInstance, TextInputSelectionChangeEvent } from 'react-native';

export function useCaretAtEnd(input: RefObject<TextInputInstance | null>, value: string) {
  const latest = useRef(value);
  const selection = useRef({ start: value.length, end: value.length });

  useEffect(() => {
    latest.current = value;
  }, [value]);

  function onSelectionChange(event: TextInputSelectionChangeEvent) {
    selection.current = event.nativeEvent.selection;
    requestAnimationFrame(() => {
      const length = latest.current.length;
      const { start, end } = selection.current;
      if (start === length && end === length) return;
      selection.current = { start: length, end: length };
      input.current?.setSelection(length, length);
    });
  }

  function track(text: string) {
    latest.current = text;
  }

  return { onSelectionChange, track };
}
