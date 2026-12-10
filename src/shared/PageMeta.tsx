import { useEffect } from 'react';

const APP_NAME = 'Volunteer Passport';

/** Sets the browser tab's title and the page description while a page is on screen. Renders nothing. */
export function PageMeta({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);

  return null;
}
