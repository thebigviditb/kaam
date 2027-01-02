import { useNavigation } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether this screen is the one on display. Tab screens (including the hidden chat and
 * profile routes) stay mounted after you leave them, so anything that polls or marks things
 * read must stop when the screen is blurred. Subscribes to the navigator's focus/blur events
 * (the same approach as React Navigation's own useIsFocused).
 */
export function useScreenFocused(): boolean {
  const navigation = useNavigation();
  const subscribe = useCallback(
    (onChange: () => void) => {
      const offFocus = navigation.addListener('focus', onChange);
      const offBlur = navigation.addListener('blur', onChange);
      return () => {
        offFocus();
        offBlur();
      };
    },
    [navigation],
  );
  return useSyncExternalStore(
    subscribe,
    () => navigation.isFocused(),
    () => true,
  );
}
