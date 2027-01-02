import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { CustomerDetail } from '@/screens/DetailScreens';

/** Keyed by person so each profile opens at the top, with nothing left over from the last one. */
export default function Customer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CustomerDetail key={id} />;
}
