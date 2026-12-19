import { Link, useParams } from 'react-router';
import { Card, PAGE_TITLE, Tag } from '../components/ui';
import { LinkedInCard, decodeCertificate } from '../features/passport';
import { formatEventDate } from '../shared/lib/formatDate';
import { LegalLinks } from '../features/legal';
import { PageMeta } from '../shared/PageMeta';

const ISSUER = 'Roo Passport';

/** Read-only certificate for one verified shift, carried in the link. It never touches saved state. */
export function Certificate() {
  const { code = '' } = useParams();
  const certificate = decodeCertificate(code);

  return (
    <main className="mx-auto grid min-h-screen max-w-2xl content-start gap-4 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <PageMeta
          title="Volunteer certificate"
          description="A certificate for a volunteer shift verified by the event organiser."
        />
        <h1 className={PAGE_TITLE}>Volunteer certificate</h1>
        <Tag tone="accent">Read-only</Tag>
      </header>

      {certificate ? (
        <>
          <section
            aria-label="Certificate"
            className="border-2 border-ink bg-white p-6 text-center shadow-block sm:p-10"
          >
            <p className="text-sm tracking-widest text-muted uppercase">Certificate of volunteering</p>
            <p className="mt-6 text-sm text-muted">This certifies that</p>
            <h2 className="mt-1 font-display text-4xl leading-tight font-bold wrap-anywhere uppercase">
              {certificate.name}
            </h2>
            <p className="mt-4">
              completed a verified shift as <strong>{certificate.taskTitle}</strong> at{' '}
              <strong>{certificate.eventName}</strong>
            </p>
            <p className="mt-1 text-muted">
              {formatEventDate(certificate.date)} · {certificate.hours} volunteer{' '}
              {certificate.hours === 1 ? 'hour' : 'hours'}
            </p>
            <p className="mt-6 text-sm">
              <span className="block text-xs text-muted">Certificate ID</span>
              <code className="font-semibold tracking-wide">{certificate.id}</code>
            </p>
            <p className="mt-4 text-xs text-muted">
              Issued by {ISSUER} after an organiser verified the shift. Demo data: the volunteers are fictional, and
              certificates are not yet checked by a server.
            </p>
          </section>

          <LinkedInCard
            details={[
              ['Name', `${certificate.taskTitle} volunteer, ${certificate.eventName}`],
              ['Issuing organisation', ISSUER],
              ['Issue date', formatEventDate(certificate.date)],
              ['Credential ID', certificate.id],
              ['Credential URL', window.location.href],
            ]}
          />
        </>
      ) : (
        <Card title="This link does not work">
          <p className="text-muted">The certificate link is incomplete or has been altered. Ask for a fresh one.</p>
        </Card>
      )}

      <p>
        <Link className="font-medium text-accent underline" to="/">
          Open the Roo Passport workspace
        </Link>
      </p>
      <LegalLinks />
    </main>
  );
}
