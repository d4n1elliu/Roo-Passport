import { Link } from 'react-router';
import { Card, PageHeader } from '../components/ui';
import { PATHS } from './paths';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" lead="There is nothing at this address. The link may be old or mistyped." />
      <Card>
        <Link className="font-medium text-accent underline" to={PATHS.volunteer}>
          Go to the Volunteer page
        </Link>
      </Card>
    </>
  );
}
