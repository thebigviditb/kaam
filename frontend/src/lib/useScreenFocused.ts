import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Whether this screen is the one on display. Tab screens (including the hidden chat and
 * profile routes) stay mounted after you leave them, so anything that polls or marks things
 * read must stop when the screen is blurred.
 */
export function useScreenFocused(): boolean {
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  return focused;
}
