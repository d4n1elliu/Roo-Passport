using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>
/// The briefing quiz for each of the three demo tasks. Each call writes the questions afresh, because a stored
/// question belongs to one task and cannot be shared between postings.
/// </summary>
internal static class DemoScenarios
{
    public static IList<Scenario> Lead() =>
    [
        new()
        {
            Prompt = "Ten minutes before doors, the guest list will not load on the check-in tablet. What do you do first?",
            Options =
            [
                "Hold the doors until the tablet is fixed.",
                "Switch to the printed backup list and tell the organiser.",
                "Let everyone in without checking names.",
            ],
            Answer = 1,
            Coaching = "Keep the queue moving with the backup list, and make sure the organiser knows so the count stays accurate.",
        },
        new()
        {
            Prompt = "Your check-in buddy is on their first shift and has gone quiet as the queue grows. What helps most?",
            Options =
            [
                "Take over the desk and ask them to watch.",
                "Give them one clear job, such as name tags, and check in with them every few minutes.",
                "Leave them to find their feet.",
            ],
            Answer = 1,
            Coaching = "One clear job plus regular check-ins builds confidence. A buddy shift is meant to be supported.",
        },
        new()
        {
            Prompt = "A guest says they need step-free access to the main room. What is your move?",
            Options =
            [
                "Point towards the stairs and say there may be a lift somewhere.",
                "Ask them to wait until the queue is clear.",
                "Walk them to the accessible route, or hand over to the organiser if you cannot leave the desk.",
            ],
            Answer = 2,
            Coaching = "Access needs are handled straight away and in person. Escalate to the organiser rather than guessing.",
        },
    ];

    public static IList<Scenario> Buddy() =>
    [
        new()
        {
            Prompt = "A guest gives a name you cannot find on the list. What do you do?",
            Options =
            [
                "Tell them they cannot come in.",
                "Ask the check-in lead to help while you greet the next guest.",
                "Wave them through so the queue keeps moving.",
            ],
            Answer = 1,
            Coaching = "You never have to decide alone. The lead handles list problems so you can keep welcoming people.",
        },
        new()
        {
            Prompt = "You are running ten minutes behind on the way to your shift. What is the right call?",
            Options =
            [
                "Flag \"running late\" in the app so the lead can cover the desk.",
                "Say nothing and hurry.",
                "Release your spot straight away.",
            ],
            Answer = 0,
            Coaching = "A quick heads-up lets the team plan. Releasing is for when you cannot make it at all.",
        },
        new()
        {
            Prompt = "A guest asks where the bathrooms are and you are not sure. What do you say?",
            Options =
            [
                "Guess and point down the corridor.",
                "Say you are new and cannot help.",
                "\"Let me find out for you\", then ask the lead or check the venue map.",
            ],
            Answer = 2,
            Coaching = "Not knowing is fine. Finding out is the job, and a wrong guess sends someone the wrong way.",
        },
    ];

    public static IList<Scenario> Floor() =>
    [
        new()
        {
            Prompt = "During Q&A, three hands go up at once. How do you run the roaming microphone?",
            Options =
            [
                "Hand it to the nearest person and let the room pass it around.",
                "Follow the MC's order and carry the microphone to each speaker yourself.",
                "Hold on to it until the MC comes to collect it.",
            ],
            Answer = 1,
            Coaching = "The MC sets the order and you keep hold of the microphone, so questions stay short and audible.",
        },
        new()
        {
            Prompt = "Someone spills a drink in the main walkway mid-talk. What do you do first?",
            Options =
            [
                "Wait for the break so you do not interrupt.",
                "Go and find the venue cleaner.",
                "Stand by the spill or mark it, then get it cleaned up.",
            ],
            Answer = 2,
            Coaching = "Stop anyone slipping first, then deal with the clean-up. Safety comes before a quiet room.",
        },
        new()
        {
            Prompt = "The room is at capacity and more guests are arriving. What is your move?",
            Options =
            [
                "Tell the organiser and guide guests to the overflow area.",
                "Squeeze extra chairs into the aisles.",
                "Turn people away at the door.",
            ],
            Answer = 0,
            Coaching = "Aisles stay clear for safety. Capacity calls belong to the organiser, and overflow keeps people included.",
        },
    ];
}
