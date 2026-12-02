import { AUTH_STATUS } from '@/constants/auth.constant';
import { useAuthContext } from '@/context/auth.context';

export function useAuthGuards() {
  const { status } = useAuthContext();
  return {
    requireAuth: status === AUTH_STATUS.AUTHENTICATED,
    restoring: status === AUTH_STATUS.UNKNOWN,
  };
}
