import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { ChatScreen } from '@/screens/ChatScreen';

/** Keyed by connection so a draft, scroll position or open menu never carries into another chat. */
export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChatScreen key={id} />;
}
