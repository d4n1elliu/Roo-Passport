import { useState } from 'react';
import { PATHS, certificatePath, shiftCertificatePath } from '../app/paths';
import type { Passport as PassportData } from '../api/schemas/passport';
import { Button, ButtonLink, Card, Columns, ErrorMessage, Metric, PageHeader } from '../components/ui';
import {
  BriefingHistory,
  EditProfile,
  HistoryCard,
  PassportArcade,
  PassportCard,
  PracticeCard,
  ReliabilityCard,
  ShareCard,
  SkillsCard,
  encodeCertificate,
  encodeSnapshot,
  toCertificate,
  toSnapshot,
  usePassport,
} from '../features/passport';
import { EventPass, PassportQr } from '../features/eventPass';
import { useParticipation, usePosting, useSelectedPostingId } from '../features/postings';
import { Loadable } from '../shared/Loadable';
import { PageMeta } from '../shared/PageMeta';

export function Passport() {
  const passport = usePassport();

  return (
    <>
      <PageMeta title="Passport" description="Your portable record of verified shifts, points, badges and skills." />
      <PageHeader
        title="Passport"
        lead="One portable record of verified shifts, points, badges and skills that travels with you from event to event."
      />
      <Loadable query={passport} loading="Loading your Passport…" failure="Could not load your Passport.">
        {(loaded) => <PassportDetails passport={loaded} />}
      </Loadable>
    </>
  );
}

function PassportDetails({ passport }: { passport: PassportData }) {
  const issued = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const sharePath = certificatePath(encodeSnapshot(toSnapshot(passport, issued)));
  const [editing, setEditing] = useState(false);

  return (
    <div className="grid gap-4">
      <PassportArcade
        name={passport.name}
        avatar={passport.avatar}
        shiftsDone={passport.records.length}
        action={
          <Button
            aria-expanded={editing}
            onClick={() => {
              setEditing(!editing);
            }}
          >
            Edit Passport
          </Button>
        }
      />
      {editing && (
        <EditProfile
          name={passport.name}
          avatar={passport.avatar}
          onClose={() => {
            setEditing(false);
          }}
        />
      )}
      <Columns>
        <PassportCard name={passport.name} tier={passport.tier} points={passport.points} />
        <ShareCard
          link={`${window.location.origin}${sharePath}`}
          openLink={
            <ButtonLink to={sharePath} target="_blank" rel="noreferrer">
              Open snapshot (new tab)
            </ButtonLink>
          }
        />
      </Columns>

      <MyEventPass volunteerName={passport.name} />

      <PassportQr name={passport.name} code={passport.passportCode} />

      <Card>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric label="Tier" value={passport.tier ?? '–'} />
          <Metric label="Points" value={passport.points} />
          <Metric label="Verified shifts" value={passport.records.length} />
          <Metric label="Hours" value={passport.hours} />
        </div>
      </Card>

      <ReliabilityCard passport={passport} />

      <PracticeCard
        practice={passport.practice}
        links={
          <>
            <ButtonLink to={PATHS.missions}>Open briefing game</ButtonLink>
            <ButtonLink to={PATHS.awards}>See awards and badges</ButtonLink>
          </>
        }
      />

      <HistoryCard
        records={passport.records}
        certificateLink={(recordIndex) => {
          const certificate = toCertificate(passport, recordIndex);
          const record = passport.records[recordIndex];
          return (
            certificate &&
            record && (
              <a
                className="font-medium text-accent underline"
                href={shiftCertificatePath(encodeCertificate(certificate))}
                target="_blank"
                rel="noreferrer"
              >
                View<span className="sr-only">{` certificate for ${record.eventName} (opens in a new tab)`}</span>
              </a>
            )
          );
        }}
      />

      <Columns>
        <SkillsCard skills={passport.skills} badges={passport.badges} />
        <Card title="Briefing quiz history">
          {passport.briefings.length === 0 ? (
            <p className="text-muted">No briefing quizzes done yet.</p>
          ) : (
            <BriefingHistory briefings={passport.briefings} />
          )}
        </Card>
      </Columns>
    </div>
  );
}

/** The pass for the selected event, once the volunteer's briefing is done. Nothing is shown before that. */
function MyEventPass({ volunteerName }: { volunteerName: string }) {
  const postingId = useSelectedPostingId();
  const posting = usePosting(postingId);
  const participation = useParticipation(postingId);
  const shift = participation.data?.shift;
  const task = posting.data?.tasks.find((t) => t.id === shift?.taskId);

  if (participation.isError || posting.isError) {
    return (
      <Card title="Event pass">
        <ErrorMessage
          message="Could not load your event pass."
          onRetry={() => {
            void posting.refetch();
            void participation.refetch();
          }}
        />
      </Card>
    );
  }
  if (!shift?.passCode || !posting.data || !task) return null;

  return (
    <EventPass
      volunteerName={volunteerName}
      taskTitle={task.title}
      eventName={posting.data.eventName}
      code={shift.passCode}
      checkedIn={shift.status === 'checked-in' || shift.status === 'verified'}
    />
  );
}
