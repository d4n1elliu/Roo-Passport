import { Link } from 'react-router';
import { CONTACT_URL, LEGAL_PATHS, LegalPage, LegalSection } from '../features/legal';

export function Terms() {
  return (
    <LegalPage title="Terms of use" description="The terms for using the Roo Passport demo.">
      <LegalSection title="What this site is">
        <p>
          Roo Passport is a demonstration built for the Hacks of Kindness hackathon. It shows how a community could
          share out volunteer shifts fairly, brief volunteers and recognise their work. It is not a live service, and no
          real event is staffed through it.
        </p>
        <p>By using the site you agree to these terms. If you do not agree, please do not use it.</p>
      </LegalSection>

      <LegalSection title="Demo accounts and data">
        <ul>
          <li>
            The demo accounts, volunteers and organiser are fictional. Any likeness to a real person is accidental.
          </li>
          <li>Everyone who visits shares the same demo accounts, so other visitors can see and change what you do.</li>
          <li>The data can be reset at any time, by any visitor or by us, without notice.</li>
          <li>Do not enter real personal information, such as your own name, contact details or anything private.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Certificates, points and badges">
        <p>
          The certificates, Passports, points, tiers and badges shown here are examples. They are not real credentials,
          and they are not evidence that anyone volunteered at an event.
        </p>
      </LegalSection>

      <LegalSection title="The assistant">
        <p>
          Where the Ask Roo assistant is switched on, its answers are written by an AI model and can be wrong. Check the
          page itself before relying on an answer. How your questions are handled is set out in the{' '}
          <Link to={LEGAL_PATHS.privacy}>privacy notice</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <p>Please do not:</p>
        <ul>
          <li>try to break, overload or gain access to the site or its server beyond what the pages offer;</li>
          <li>enter anything unlawful, abusive or misleading, or anything that names a real person;</li>
          <li>present a certificate or Passport from this demo as a real record.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Events and other organisations">
        <p>
          Some events listed are real Sydney events, shown with a link to the organiser&apos;s own page. This project is
          not affiliated with or endorsed by those organisers, and the shift times, places and roles shown for their
          events are invented. Links to other sites are provided for convenience, and we are not responsible for what
          those sites contain.
        </p>
      </LegalSection>

      <LegalSection title="Ownership">
        <ul>
          <li>
            The code is open source under the MIT licence. It is available from the{' '}
            <a href="https://github.com/d4n1elliu/Roo-Passport">project repository</a>.
          </li>
          <li>The MLAI mascot belongs to MLAI.</li>
          <li>Event names, logos and cover images belong to their organisers and are loaded from their own sites.</li>
        </ul>
      </LegalSection>

      <LegalSection title="No warranty and liability">
        <p>
          The site is provided as it is, free of charge, for demonstration. It may be changed, be unavailable or be
          taken down at any time. To the extent the law allows, we give no warranty about it and are not liable for loss
          arising from its use.
        </p>
        <p>
          Nothing in these terms removes rights you have under the Australian Consumer Law or any other law that cannot
          be excluded.
        </p>
      </LegalSection>

      <LegalSection title="Changes and governing law">
        <p>
          We may update these terms, and the date at the top shows when they last changed. They are governed by the law
          of New South Wales, Australia.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms can be raised on the <a href={CONTACT_URL}>project&apos;s issue tracker</a>. It is
          public, so do not include private details.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
