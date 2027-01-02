import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { WorkerDetail } from '@/screens/DetailScreens';

/** Keyed by person so each profile opens at the top, with nothing left over from the last one. */
export default function Worker() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkerDetail key={id} />;
}
