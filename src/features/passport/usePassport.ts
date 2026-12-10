import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getMyPassport } from '../../api/volunteers';

export const usePassport = () => useQuery({ queryKey: queryKeys.myPassport, queryFn: getMyPassport });
