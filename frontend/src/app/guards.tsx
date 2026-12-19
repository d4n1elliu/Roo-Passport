import { Navigate, Outlet } from 'react-router';
import type { Role } from '../api/schemas/session';
import { SignInPage, UserContext, useSession, useUser } from '../features/auth';
import { Landing } from '../pages/Landing';
import { PageLoading } from './PageLoading';
import { HOME, PATHS } from './paths';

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

/** The site's own address: the landing page for a visitor, or the workspace for someone already signed in. */
export function HomeRoute() {
  const { data: user, isPending } = useSession();
  if (isPending) return <PageLoading />;
  return user ? <Navigate to={HOME[user.role]} replace /> : <Landing />;
}

/** Shows the sign-in screen, or moves on to the workspace once someone is signed in. */
export function SignInRoute() {
  const { data: user, isPending } = useSession();
  if (isPending) return <PageLoading />;
  return user ? <Navigate to={HOME[user.role]} replace /> : <SignInPage />;
}
