// usRoadToDisunion.copy.js — everything the student reads that is NOT a card.
// The card titles and divideLines live in the content file with the answer key;
// this is the frame around them: the title screen, the how-to, the three
// endings, the vocabulary, and the end-screen debrief.
//
// Voice: clipped newsroom. Short sentences. 8th-grade content at a 5th-grade
// reading level (Common Standards §3). Hard words are defined the first time
// they appear, and the same definitions are wired into the tap-to-define layer
// (VOCAB below mirrors the client's VocabText).

export const COPY = {
  tagline: 'Forty years. Fifteen cards. One fuse.',

  // Shown once, after joining, before the first round card.
  briefing: {
    title: 'The war room, before the war.',
    text:
      'A long table. A gold rail running down the middle of it. That rail is a ' +
      'timeline — events lined up in the order they happened. Cards will slide in ' +
      'one at a time, and each one has to go in the right gap. Get the order right ' +
      'and you are not memorizing dates. You are watching a country talk itself into ' +
      'a war, one deal at a time.',
  },

  // The three endings (spec §3). Tiered by ACCURACY only — never by the meter.
  endings: {
    master: {
      title: 'Master Chronicler',
      text:
        'You built the fuse in order. Forty years, card by card — a deal that bought ' +
        'time, then a bargain, then a law, then a beating on the Senate floor. ' +
        'Chronology is not about memorizing dates. It is about seeing how one thing ' +
        'made the next thing possible. You saw it.',
    },
    apprentice: {
      title: 'Apprentice Archivist',
      text:
        'You have the shape of it. The big turns landed in the right places, and most ' +
        'of what you missed were near-misses — a card one gap early, a year that felt ' +
        'later than it was. Read your finished timeline below and find the two or ' +
        'three that slipped. The order is the argument.',
    },
    shuffled: {
      title: 'Shuffled Deck',
      text:
        'The deck came out shuffled. Better to find that out here than on a test. ' +
        'Look at the finished timeline below and notice the shape of it: the first ' +
        'twenty years are slow, and the last six are packed tight. The road to ' +
        'disunion did not move at one speed.',
    },
  },

  // The last line of the game (spec §3). It sits under the assembled timeline,
  // and it is the unit thesis: the fuse was slavery, not bad manners.
  closingLine:
    'Every card bought time. None of them solved the problem underneath: slavery.',

  debrief: {
    timelineTitle: 'The timeline you built',
    timelineNote:
      'Every card is shown where it truly belongs — including the ones you missed. ' +
      'The gold cards were already on the rail when each round started.',
    strainTitle: 'Union Strain',
    strainNote:
      'The meter was drama, not your grade. It climbed the same amount whether you ' +
      'placed a card perfectly or missed it by three gaps. Your accuracy is the score.',
  },

  // Tap-to-define terms (spec §2.2 plus the words this game cannot avoid).
  // Mirrored by client/src/components/student/VocabText.jsx — a content test
  // pins the key list, so the two cannot drift apart silently.
  vocab: [
    { term: 'timeline', def: 'Events lined up in the order they happened.' },
    { term: 'chronology', def: 'The order that things happened in.' },
    { term: 'compromise', def: 'A deal where both sides give something up.' },
    { term: 'popular sovereignty', def: 'Letting the settlers of a territory vote on slavery themselves.' },
    { term: 'secede', def: 'To leave the Union — to quit being part of the country.' },
    { term: 'abolition', def: 'The movement to end slavery.' },
    { term: 'tariff', def: 'A tax on goods brought in from another country.' },
    { term: 'nullify', def: 'To declare a federal law does not count inside your state.' },
    { term: 'annex', def: 'To add land to a country.' },
    { term: 'fugitive', def: 'A person who has run away.' },
    { term: 'proviso', def: 'A condition added onto a law.' },
    { term: 'arsenal', def: 'A building where weapons are stored.' },
    { term: 'petition', def: 'A written request signed by many people and sent to the government.' },
    { term: 'effigy', def: 'A dummy made to look like a real person, built to be burned.' },
  ],
};

// The verdict leads that open every feedback line. The divideLine follows.
export const VERDICT_LEAD = {
  right: 'Exactly there.',
  partial: 'One gap off.',
  wrong: 'Not there —',
  skipped: 'No answer —',
};

// The reserved final choice on every card: what a lapsed 25-second timer
// submits, and what a stuck student can tap on purpose. Scores zero, exactly
// like a wrong guess, and the card still glides to its true slot and teaches.
export const UNSURE_LABEL = 'I’m not sure — show me where it goes';
