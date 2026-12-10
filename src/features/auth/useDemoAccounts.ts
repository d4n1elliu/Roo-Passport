import { useQuery } from '@tanstack/react-query';
import { listDemoAccounts } from '../../api/session';

/** An API with no demo accounts simply fails this request, and the sign-in screen then shows only the form. */
export const useDemoAccounts = () =>
  useQuery({ queryKey: ['demo-accounts'], queryFn: listDemoAccounts, retry: false, staleTime: Infinity });
