import { Link } from 'react-router';
import { Card, PageHeader } from '../components/ui';
import { useUser } from '../features/auth';
import { HOME } from './paths';
import { PageMeta } from '../shared/PageMeta';

const ROLE_NAME = { volunteer: 'a volunteer', organiser: 'an organiser' } as const;

export function NotAuthorisedPage() {
  const user = useUser();

  return (
    <>
      <PageMeta title="Not authorised" description="Your account cannot open this page." />
      <PageHeader
        title="Not authorised"
        lead={`You are signed in as ${ROLE_NAME[user.role]}, and that page is for a different role. Sign out and use another account to open it.`}
      />
      <Card>
        <Link className="font-medium text-accent underline" to={HOME[user.role]}>
          Go to your home page
        </Link>
      </Card>
    </>
  );
}
