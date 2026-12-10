import { Navigate, Outlet } from 'react-router';
import type { Role } from '../api/schemas/session';
import { SignInPage, UserContext, useSession, useUser } from '../features/auth';
import { PageLoading } from './PageLoading';
import { HOME, PATHS } from './paths';

/** Lets signed-in visitors through and sends everyone else to the sign-in screen. */
export function RequireSession() {
  const { data: user, isPending, error } = useSession();
  if (isPending) return <PageLoading />;
  if (error) throw error;
  if (!user) return <Navigate to={PATHS.signIn} replace />;
  return (
    <UserContext value={user}>
      <Outlet />
    </UserContext>
  );
}

/** Sits under RequireSession, so there is always a user to check. */
export function RequireRole({ role }: { role: Role }) {
  const user = useUser();
  return user.role === role ? <Outlet /> : <Navigate to={PATHS.notAuthorised} replace />;
}

export function RoleHome() {
  const user = useUser();
  return <Navigate to={HOME[user.role]} replace />;
}

/** Shows the sign-in screen, or moves on to the workspace once someone is signed in. */
export function SignInRoute() {
  const { data: user, isPending } = useSession();
  if (isPending) return <PageLoading />;
  return user ? <Navigate to={HOME[user.role]} replace /> : <SignInPage />;
}
