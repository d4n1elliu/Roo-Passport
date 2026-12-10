import { Link } from 'react-router';
import { Card, PageHeader } from '../components/ui';
import { PATHS } from './paths';
import { PageMeta } from '../shared/PageMeta';

export function NotFoundPage() {
  return (
    <>
      <PageMeta title="Page not found" description="This address does not match a page in Volunteer Passport." />
      <PageHeader title="Page not found" lead="There is nothing at this address. The link may be old or mistyped." />
      <Card>
        <Link className="font-medium text-accent underline" to={PATHS.volunteer}>
          Go to the Volunteer page
        </Link>
      </Card>
    </>
  );
}
