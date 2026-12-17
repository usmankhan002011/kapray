import React, {
  forwardRef,
  type MutableRefObject,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import {
  TextInput,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";

import { appInputTextStyle, typography } from "@/constants/typography";

// Preserve existing imports while keeping all font settings in one place.
export { appInputFontFamily, appInputTextStyle } from "@/constants/typography";

type CommitMode = "change" | "debounce" | "blur";

export type AppTextInputProps = Omit<TextInputProps, "onChangeText"> & {
  commitDelayMs?: number;
  commitMode?: CommitMode;
  onChangeText?: (text: string) => void;
  sanitizeText?: (text: string) => string;
  textValueRef?: MutableRefObject<string>;
};

function cleanText(text: string, sanitizeText?: (text: string) => string) {
  return sanitizeText ? sanitizeText(text) : text;
}

function syncText(input: TextInputInstance | null, text: string) {
  if (!input) return;
  if (!text) input.clear();
  else if ("value" in input) input.value = text; // React Native Web exposes the input element.
  else input.setNativeProps({ text });
}

export const AppTextInput = forwardRef<TextInputInstance, AppTextInputProps>(
  function AppTextInput(
    {
      commitDelayMs = 90,
      commitMode = "change",
      defaultValue,
      onBlur,
      onChangeText,
      onSubmitEditing,
      sanitizeText,
      style,
      textValueRef,
      value,
      ...props
    },
    ref,
  ) {
    const inputRef = useRef<TextInputInstance>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hasUncommittedTextRef = useRef(false);
    const initialText = cleanText(
      String(value ?? defaultValue ?? ""),
      sanitizeText,
    );
    const textRef = useRef(initialText);

    useImperativeHandle(ref, () => inputRef.current as TextInputInstance);

    useEffect(() => {
      if (value === undefined || hasUncommittedTextRef.current) return;

      const next = cleanText(String(value ?? ""), sanitizeText);
      if (textRef.current === next) return;

      textRef.current = next;
      if (textValueRef) textValueRef.current = next;
      syncText(inputRef.current, next);
    }, [sanitizeText, textValueRef, value]);

    useEffect(() => {
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }, []);

    function emit(next: string) {
      onChangeText?.(next);
    }

    function scheduleEmit(next: string) {
      if (timerRef.current) clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        hasUncommittedTextRef.current = false;
        emit(next);
        timerRef.current = null;
      }, commitDelayMs);
    }

    function flush() {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      hasUncommittedTextRef.current = false;
      emit(textRef.current);
    }

    function handleChangeText(raw: string) {
      const next = cleanText(raw, sanitizeText);

      if (next !== raw) {
        syncText(inputRef.current, next);
      }

      textRef.current = next;
      if (textValueRef) textValueRef.current = next;

      if (commitMode === "change") {
        hasUncommittedTextRef.current = false;
        emit(next);
      } else if (commitMode === "debounce") {
        hasUncommittedTextRef.current = true;
        scheduleEmit(next);
      } else {
        hasUncommittedTextRef.current = true;
      }
    }

    return (
      <TextInput
        {...props}
        ref={inputRef}
        defaultValue={initialText}
        onBlur={(event) => {
          if (commitMode !== "change") flush();
          onBlur?.(event);
        }}
        onChangeText={handleChangeText}
        onSubmitEditing={(event) => {
          if (commitMode !== "change") flush();
          onSubmitEditing?.(event);
        }}
        style={[
          { textAlignVertical: "center", fontSize: typography.body.fontSize },
          style,
          appInputTextStyle,
        ]}
        underlineColorAndroid="transparent"
      />
    );
  },
);
