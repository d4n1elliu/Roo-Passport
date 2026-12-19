import { CONTACT_URL, LegalPage, LegalSection } from '../features/legal';

export function Privacy() {
  return (
    <LegalPage
      title="Privacy notice"
      description="What the Roo Passport demo stores, where it goes and what you can do about it."
    >
      <LegalSection title="In short">
        <p>
          Roo Passport is a hackathon demonstration. You cannot create an account, and the people in it are fictional.
          The site does not ask for personal information, has no advertising and no analytics, and sets no cookies of
          its own.
        </p>
      </LegalSection>

      <LegalSection title="What is stored when you use the demo">
        <ul>
          <li>
            <strong>What you do as a demo person.</strong> Applications, shifts, quiz results, a changed display name or
            avatar, and events you open are saved on our server, where other visitors using the same demo account can
            see them. All of it is removed whenever the demo is reset.
          </li>
          <li>
            <strong>A sign-in token.</strong> After you sign in, your browser keeps a random token in its local storage
            so that a refresh does not sign you out. It is removed when you sign out. The server keeps a matching record
            for up to seven days.
          </li>
          <li>
            <strong>Technical records.</strong> The server and network that deliver the site handle your IP address and
            browser details, as any website does, and may keep short-lived logs for security and fault-finding.
          </li>
        </ul>
        <p>Please do not type real personal information into the demo.</p>
      </LegalSection>

      <LegalSection title="Your camera">
        <p>
          The organiser&apos;s pass scanner asks to use your camera. The picture is read in your browser to find a code.
          It is not recorded and is not sent to our server. You can type a code instead.
        </p>
      </LegalSection>

      <LegalSection title="Share links">
        <p>
          A Passport or certificate link carries its details inside the link itself. Anyone who has the link can read
          them, and we cannot withdraw a link once it has been shared.
        </p>
      </LegalSection>

      <LegalSection title="Other organisations involved">
        <ul>
          <li>
            <strong>Cloudflare</strong> sits in front of the site to provide HTTPS and protect it. It processes
            requests, including IP addresses, and may set a cookie that is strictly needed for security.
          </li>
          <li>
            <strong>Ollama.</strong> Where the Ask Roo assistant is switched on, your question and the demo
            person&apos;s shifts and points are sent to Ollama&apos;s hosted AI models to write the answer.
            Ollama&apos;s privacy policy says this content is not kept beyond the request and is not used to train
            models. Do not put personal information in a question.
          </li>
          <li>
            <strong>Event organisers.</strong> Event cover images are loaded from the organisers&apos; own sites, so
            those sites receive your IP address when a cover is shown.
          </li>
        </ul>
        <p>
          These organisations may process data outside Australia. We do not sell information or share it with anyone
          else.
        </p>
      </LegalSection>

      <LegalSection title="Your choices">
        <ul>
          <li>Sign out to remove the token from your browser.</li>
          <li>Use Reset demo in the sidebar to remove everything entered as a demo person.</li>
          <li>
            If you believe the site holds information about you and want it removed or corrected, tell us through the{' '}
            <a href={CONTACT_URL}>project&apos;s issue tracker</a>. It is public, so describe the problem without
            including the information itself. If you are not satisfied with our answer, you can contact the Office of
            the Australian Information Commissioner.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Changes">
        <p>If this notice changes, the date at the top of the page changes with it.</p>
      </LegalSection>
    </LegalPage>
  );
}
