import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getMyPassport } from '../../api/volunteers';

/** The signed-in volunteer's verified shifts, points, tier, badges, skills and briefing results. */
export const usePassport = () => useQuery({ queryKey: queryKeys.myPassport, queryFn: getMyPassport });
