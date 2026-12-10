import { useNavigate } from 'react-router';
import { PATHS } from '../app/paths';
import { PageHeader } from '../components/ui';
import { PostingForm } from '../features/hiring';
import { useSelectPosting } from '../features/postings';
import { useAnnounce } from '../shared/announcer';

export function Hiring() {
  const navigate = useNavigate();
  const selectPosting = useSelectPosting();
  const announce = useAnnounce();

  return (
    <>
      <PageHeader
        title="Hiring"
        lead="Open an event for volunteers. Say what needs doing, how many people each task needs, and how applicants should be ranked."
      />
      <PostingForm
        onCreated={(posting) => {
          selectPosting(posting.id);
          announce(`${posting.eventName} is open for volunteers. This is its roster.`, { onNextPage: true });
          void navigate(PATHS.organiser);
        }}
      />
    </>
  );
}
