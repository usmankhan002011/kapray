import { useCallback } from "react";
import { type TextInputInstance } from "react-native";
import { useFocusEffect } from "expo-router";

/**
 * Automatically focuses a TextInput
 * when the screen becomes active.
 *
 * Usage:
 * const inputRef = useRef<TextInputInstance>(null);
 * useAutoFocus(inputRef);
 */
export function useAutoFocus(
  ref: React.RefObject<TextInputInstance | null>,
  delay: number = 80
) {
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        ref.current?.focus();
      }, delay);

      return () => clearTimeout(timer);
    }, [ref, delay])
  );
}