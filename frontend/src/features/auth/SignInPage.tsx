import { zodResolver } from '@hookform/resolvers/zod';
import { motion, type Variants } from 'motion/react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { CredentialsSchema, type Credentials, type Role } from '../../api/schemas/session';
import { Brand } from '../../components/Brand';
import { DROP_IN, FLAT_SHADOW, HOVER_LIFT, MINT, PRESS, STACK } from '../../components/motion';
import { Button, Card, Tag, TextField } from '../../components/ui';
import { LegalLinks } from '../legal';
import { useDemoAccounts } from './useDemoAccounts';
import { useSignIn } from './useSession';
import { PageMeta } from '../../shared/PageMeta';

const ROLE_LABEL: Record<Role, string> = { volunteer: 'Volunteer', organiser: 'Organiser' };

/** While a demo person is being signed in, their row stays lifted in mint and the others step back. */
const ACCOUNT: Variants = {
  ...DROP_IN,
  chosen: { ...PRESS.whileHover, backgroundColor: MINT },
  passedOver: { opacity: 0.45 },
};

export function SignInPage() {
  const signIn = useSignIn();
  const { data: demoAccounts = [] } = useDemoAccounts();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Credentials>({ resolver: zodResolver(CredentialsSchema) });

  const chosenEmail = signIn.isPending ? signIn.variables.email : null;

  const submit = handleSubmit((credentials) => {
    signIn.mutate(credentials);
  });

  return (
    // Starts from the top, not centred, so the form does not jump when the demo accounts arrive below it.
    <main className="mx-auto grid max-w-md content-start gap-5 px-4 pt-[8vh] pb-8">
      <PageMeta title="Sign in" description="Sign in to Roo Passport as a volunteer or an organiser." />
      <Brand stacked />
      <p className="text-center text-sm">
        <Link className="font-medium text-accent underline" to="/">
          What is Roo Passport?
        </Link>
      </p>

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
          <motion.ul className="grid gap-3" variants={STACK} initial="hidden" animate="shown">
            {demoAccounts.map(({ name, role, description, email, password }) => (
              <motion.li
                key={email}
                className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white p-3"
                style={{ boxShadow: FLAT_SHADOW }}
                variants={ACCOUNT}
                // With no choice made, the row follows the list, which deals the rows in one after another.
                animate={chosenEmail ? (chosenEmail === email ? 'chosen' : 'passedOver') : undefined}
                {...HOVER_LIFT}
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {name} <Tag tone="accent">{ROLE_LABEL[role]}</Tag>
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
              </motion.li>
            ))}
          </motion.ul>
        </Card>
      )}
      <LegalLinks />
    </main>
  );
}
