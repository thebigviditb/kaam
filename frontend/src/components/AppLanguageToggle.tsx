import React from 'react';

import { useMe, useUpdateMe } from '@/api/hooks';

import { LanguageToggle } from './LanguageToggle';

/**
 * The English | हिंदी switch for any screen's header. Once there is an account, the choice is
 * saved to it too (preferred_language), so it follows the person to other devices and texts.
 */
export function AppLanguageToggle({ compact }: { compact?: boolean }) {
  const me = useMe();
  const updateMe = useUpdateMe();
  return (
    <LanguageToggle
      compact={compact}
      onChange={(l) => {
        if (me.data) updateMe.mutate({ preferred_language: l });
      }}
    />
  );
}
