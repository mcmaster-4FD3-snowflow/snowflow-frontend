import { useEffect } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { registerManagerWebPush } from '@/features/push/managerWebPush';

export function useManagerWebPush(): void {
  const { profile } = useAuth();

  useEffect(() => {
    if (!profile || profile.role !== 'manager') {
      return;
    }
    void registerManagerWebPush(profile);
  }, [profile]);
}
