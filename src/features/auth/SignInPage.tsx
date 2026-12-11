import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CredentialsSchema, type Credentials, type Role } from '../../api/schemas/session';
import { Brand } from '../../components/Brand';
import { Button, Card, Pill, TextField } from '../../components/ui';
import { useDemoAccounts } from './useDemoAccounts';
import { useSignIn } from './useSession';
import { PageMeta } from '../../shared/PageMeta';

const ROLE_LABEL: Record<Role, string> = { volunteer: 'Volunteer', organiser: 'Organiser' };

export function SignInPage() {
  const signIn = useSignIn();
  const { data: demoAccounts = [] } = useDemoAccounts();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Credentials>({ resolver: zodResolver(CredentialsSchema) });

  const submit = handleSubmit((credentials) => {
    signIn.mutate(credentials);
  });

  return (
    // Starts from the top, not centred, so the form does not jump when the demo accounts arrive below it.
    <main className="mx-auto grid max-w-md content-start gap-5 px-4 pt-[8vh] pb-8">
      <PageMeta title="Sign in" description="Sign in to Volunteer Passport as a volunteer or an organiser." />
      <Brand stacked />

      <Card>
        <h1 className="mb-4 text-xl leading-tight font-bold tracking-[-0.033em]">Sign in</h1>
        <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <div role="alert">
            {signIn.isError && (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{signIn.error.message}</p>
            )}
          </div>
          <Button type="submit" variant="primary" disabled={signIn.isPending}>
            {signIn.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </Card>

      {demoAccounts.length > 0 && (
        <Card title="Demo accounts">
          <p className="-mt-2 mb-4 text-sm text-muted">
            These people are fictional. Choose one to sign in without typing anything.
          </p>
          <ul className="grid gap-3">
            {demoAccounts.map(({ name, role, description, email, password }) => (
              <li
                key={email}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-3"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {name} <Pill tone="accent">{ROLE_LABEL[role]}</Pill>
                  </p>
                  <p className="text-sm text-muted">{description}</p>
                </div>
                <Button
                  disabled={signIn.isPending}
                  onClick={() => {
                    signIn.mutate({ email, password });
                  }}
                >
                  Sign in as {name}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}
