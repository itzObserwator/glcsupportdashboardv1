import type { ThreadMsg } from "./ticketsStore";
const INITIAL_THREAD: ThreadMsg[] = [
  {
    id: "c1",
    sender: "agent",
    author: "You",
    time: "10:43 AM",
    text: "Hello Arjun, I noticed you were looking at the Q3 yield documents for the Central Valley plot. How can I assist you today?",
  },
  {
    id: "c2",
    sender: "user",
    author: "Arjun",
    time: "10:45 AM",
    text: "Hi. Yes, I'm reviewing the water rights section. The projected allocation seems lower than what we discussed last quarter. Is there a drought contingency plan documented here?",
  },
  {
    id: "c3",
    sender: "agent",
    author: "You",
    time: "10:48 AM",
    text: "Excellent question. The baseline allocation has been adjusted per the new state regulations, but we do have a robust contingency plan. I'm pulling up the specific addendum for you now.",
  },
];

export const initialThreads: Record<string, ThreadMsg[]> = {
  arjun: INITIAL_THREAD,
  samantha: [
    {
      id: "s1",
      sender: "user",
      author: "Samantha",
      time: "10:51 AM",
      text: "My maintenance receipt is missing.",
    },
  ],
  david: [
    {
      id: "d1",
      sender: "user",
      author: "David",
      time: "10:52 AM",
      text: "My subscription renewal is pending.",
    },
  ],
  suresh: [
    {
      id: "a1",
      sender: "user",
      author: "Suresh",
      time: "10:53 AM",
      text: "My land was approved. Where are my 250 credits?",
    },
  ],
};
