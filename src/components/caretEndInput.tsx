import { useRef, type ComponentProps, type RefObject } from 'react';
import { TextInput, type TextInputInstance } from 'react-native';
import { useCaretAtEnd } from '../hooks/useCaretAtEnd';

type CaretEndInputProps = Omit<ComponentProps<typeof TextInput>, 'ref' | 'value'> & {
  value: string;
  inputRef?: RefObject<TextInputInstance | null>;
};

export function CaretEndInput({ inputRef, value, onChangeText, ...props }: CaretEndInputProps) {
  const ownRef = useRef<TextInputInstance>(null);
  const ref = inputRef ?? ownRef;
  const caret = useCaretAtEnd(ref, value);
  return (
    <TextInput
      {...props}
      ref={ref}
      value={value}
      onChangeText={(text) => {
        caret.track(text);
        onChangeText?.(text);
      }}
      onSelectionChange={caret.onSelectionChange}
    />
  );
}
