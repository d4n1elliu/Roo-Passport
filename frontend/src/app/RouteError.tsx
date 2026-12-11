import { Link, useNavigate } from 'react-router';
import { Button, Card, Toolbar } from '../components/ui';
import { PATHS } from './paths';

/** Replaces a page that failed to load or crashed while rendering, leaving the rest of the app usable. */
export function RouteError() {
  const navigate = useNavigate();

  // Navigating to the current location again clears the error and renders the page afresh.
  const retry = () => void navigate('.', { replace: true });

  return (
    <div className="p-4 md:p-8">
      <Card title="This page could not be shown">
        <p role="alert" className="text-muted">
          Something went wrong while loading it. Your saved data has not been changed.
        </p>
        <Toolbar className="mt-4">
          <Button variant="primary" onClick={retry}>
            Try again
          </Button>
          <Link className="font-medium text-accent underline" to={PATHS.volunteer}>
            Go to the Volunteer page
          </Link>
        </Toolbar>
      </Card>
    </div>
  );
}
