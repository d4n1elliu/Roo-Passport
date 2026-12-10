import type { RoleId } from './postings';

interface Scenario {
  prompt: string;
  options: [string, string, string];
  answer: 0 | 1 | 2;
  /** Shown after a wrong answer (as a nudge) and after the right one (as the takeaway). */
  coaching: string;
}

export const SCENARIOS: Record<RoleId, [Scenario, Scenario, Scenario]> = {
  lead: [
    {
      prompt: 'Ten minutes before doors, the guest list will not load on the check-in tablet. What do you do first?',
      options: [
        'Hold the doors until the tablet is fixed.',
        'Switch to the printed backup list and tell the organiser.',
        'Let everyone in without checking names.',
      ],
      answer: 1,
      coaching:
        'Keep the queue moving with the backup list, and make sure the organiser knows so the count stays accurate.',
    },
    {
      prompt: 'Your check-in buddy is on their first shift and has gone quiet as the queue grows. What helps most?',
      options: [
        'Take over the desk and ask them to watch.',
        'Give them one clear job, such as name tags, and check in with them every few minutes.',
        'Leave them to find their feet.',
      ],
      answer: 1,
      coaching: 'One clear job plus regular check-ins builds confidence. A buddy shift is meant to be supported.',
    },
    {
      prompt: 'A guest says they need step-free access to the main room. What is your move?',
      options: [
        'Point towards the stairs and say there may be a lift somewhere.',
        'Ask them to wait until the queue is clear.',
        'Walk them to the accessible route, or hand over to the organiser if you cannot leave the desk.',
      ],
      answer: 2,
      coaching: 'Access needs are handled straight away and in person. Escalate to the organiser rather than guessing.',
    },
  ],
  buddy: [
    {
      prompt: 'A guest gives a name you cannot find on the list. What do you do?',
      options: [
        'Tell them they cannot come in.',
        'Ask the check-in lead to help while you greet the next guest.',
        'Wave them through so the queue keeps moving.',
      ],
      answer: 1,
      coaching: 'You never have to decide alone. The lead handles list problems so you can keep welcoming people.',
    },
    {
      prompt: 'You are running ten minutes behind on the way to your shift. What is the right call?',
      options: [
        'Flag "running late" in the app so the lead can cover the desk.',
        'Say nothing and hurry.',
        'Release your spot straight away.',
      ],
      answer: 0,
      coaching: 'A quick heads-up lets the team plan. Releasing is for when you cannot make it at all.',
    },
    {
      prompt: 'A guest asks where the bathrooms are and you are not sure. What do you say?',
      options: [
        'Guess and point down the corridor.',
        'Say you are new and cannot help.',
        '"Let me find out for you", then ask the lead or check the venue map.',
      ],
      answer: 2,
      coaching: 'Not knowing is fine. Finding out is the job, and a wrong guess sends someone the wrong way.',
    },
  ],
  floor: [
    {
      prompt: 'During Q&A, three hands go up at once. How do you run the roaming microphone?',
      options: [
        'Hand it to the nearest person and let the room pass it around.',
        "Follow the MC's order and carry the microphone to each speaker yourself.",
        'Hold on to it until the MC comes to collect it.',
      ],
      answer: 1,
      coaching: 'The MC sets the order and you keep hold of the microphone, so questions stay short and audible.',
    },
    {
      prompt: 'Someone spills a drink in the main walkway mid-talk. What do you do first?',
      options: [
        'Wait for the break so you do not interrupt.',
        'Go and find the venue cleaner.',
        'Stand by the spill or mark it, then get it cleaned up.',
      ],
      answer: 2,
      coaching: 'Stop anyone slipping first, then deal with the clean-up. Safety comes before a quiet room.',
    },
    {
      prompt: 'The room is at capacity and more guests are arriving. What is your move?',
      options: [
        'Tell the organiser and guide guests to the overflow area.',
        'Squeeze extra chairs into the aisles.',
        'Turn people away at the door.',
      ],
      answer: 0,
      coaching:
        'Aisles stay clear for safety. Capacity calls belong to the organiser, and overflow keeps people included.',
    },
  ],
};
