import { CONTACT_URL, LegalPage, LegalSection } from '../features/legal';

export function Accessibility() {
  return (
    <LegalPage
      title="Accessibility"
      description="How Roo Passport is built to be usable by everyone, and where it falls short."
    >
      <LegalSection title="Our commitment">
        <p>
          We want everyone to be able to use Roo Passport, including people who use a keyboard, a screen reader or other
          assistive technology. We build towards the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. The
          site has not been independently audited, so we do not claim that it conforms.
        </p>
      </LegalSection>

      <LegalSection title="What we have done">
        <ul>
          <li>
            Every page can be used from the keyboard, with a visible focus ring and a link to skip to the content.
          </li>
          <li>Pages use headings and landmarks, and each has its own title.</li>
          <li>The result of every action is announced to screen readers.</li>
          <li>Form fields are labelled, and errors are described next to the field they belong to.</li>
          <li>Animation is switched off for people who ask their device for reduced motion.</li>
          <li>The layout works on a phone and when text is enlarged.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Known limitations">
        <ul>
          <li>
            The practice game and the Skills Relay are built around dragging cards, which may be hard to use with some
            assistive technology.
          </li>
          <li>Scanning a pass needs a camera. A code can be typed instead.</li>
          <li>
            Event cover images come from the organisers and may contain text. The event name is always given as text
            beside them.
          </li>
          <li>The site has been checked in current versions of Chrome and Safari, and not with every screen reader.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Tell us about a problem">
        <p>
          If something on the site is hard or impossible for you to use, please describe it on the{' '}
          <a href={CONTACT_URL}>project&apos;s issue tracker</a>, with the page and what you were trying to do.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
