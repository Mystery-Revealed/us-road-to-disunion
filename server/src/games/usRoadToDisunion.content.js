// usRoadToDisunion.content.js — THE ANSWER KEY. Twenty-four event cards from
// 1819 to 1860, in three pools, plus the anchors that seat each round's rail.
// Nothing here is ever shipped whole to a client: the adapter samples from it,
// computes the gap choices server-side, and hands the browser labels only.
//
// THE SORT KEY IS THE WHOLE GAME. `sort` is YYYYMMDD and it NEVER reaches a
// student — it exists so the rail's true order is a fact, not a judgement call.
// `year` is the display label. Where the two could disagree, the note on the
// card says which date was chosen and why. Three deserve calling out:
//
//   • GADSDEN PURCHASE — signed in Mexico City 30 Dec 1853, ratified by the
//     Senate 25 Apr 1854, proclaimed by Pierce 30 Jun 1854. Sorted on the
//     RATIFICATION, which puts it just before Kansas-Nebraska (30 May 1854).
//     That is also the causal order worth teaching: the southern railroad route
//     was already bought, which is exactly why Douglas needed a northern one.
//
//   • BLEEDING KANSAS and THE CANING are one day apart — Lawrence was sacked
//     21 May 1856, Sumner was beaten 22 May 1856, and John Brown answered at
//     Pottawatomie on the 24th. They are kept in that order on purpose. A
//     student who flips them is ONE GAP OFF and scores the partial, and the
//     divideLines name the linkage, because "the very next day" IS the lesson.
//
//   • TEXAS ANNEXATION — the joint resolution passed 1 Mar 1845 and Texas was
//     admitted 29 Dec 1845. Sorted on admission, which is the event the card
//     names ("Texas joins the United States").
//
// KANSAS-NEBRASKA IS IN POOL C but serves as the CLOSING anchor of Round 2 and
// the OPENING anchor of Round 3 — the hinge the whole game turns on. It is the
// only card that appears in two rounds, and it is never drawable, so the
// twenty-four cards stay twenty-four.
//
// Reading level: 8th-grade content at a 5th-grade reading level (Common
// Standards §3). divideLines are capped at 22 words and every one of them
// answers a single question: why did the divide get deeper? Ten of them are
// the build spec's own wording, verbatim, and are marked SPEC.
//
// Violence rule (spec §11): the FACT is named, the WOUND is never described.

// ---------------------------------------------------------------------------
// The twenty-four cards.
//
//   pool       — 'A' 1819–1845 · 'B' 1846–1854 · 'C' 1854–1860
//   anchor     — pre-placed on the rail, never drawn, never graded
//   difficulty — 1 easy … 3 hard. Informational; the sampler does not use it.
//   strain     — Union Strain added when the card lands, WHATEVER the verdict.
//                Pure atmosphere (spec §3). Tuned so a full run of fifteen adds
//                47–55 to a start of 50: the table always cracks the whole way
//                by the last card, but not before Round 3.
// ---------------------------------------------------------------------------

export const CARDS = [
  // ---- Pool A · Warnings (1819–1845) ---------------------------------------
  {
    id: 'missouri_applies',
    title: 'Missouri asks to join as a slave state',
    year: 1819,
    sort: 18190213, // Tallmadge Amendment, 13 Feb 1819
    pool: 'A',
    anchor: false,
    difficulty: 2,
    strain: 2,
    divideLine: 'Missouri wants in as a slave state. The Senate sits eleven free, eleven slave. One new state would tip it.',
    art: 'card_missouri_applies.webp',
  },
  {
    id: 'missouri_compromise',
    title: 'The Missouri Compromise',
    year: 1820,
    sort: 18200306, // signed 6 Mar 1820
    pool: 'A',
    anchor: true,
    difficulty: 1,
    strain: 0, // anchors are seated, not placed — they never move the meter
    // SPEC §4.2 #1, verbatim.
    divideLine: 'Missouri slave, Maine free, a line at 36°30′ — balance saved, problem postponed. Jefferson heard “a fire bell in the night.”',
    art: 'card_missouri_compromise.webp',
  },
  {
    id: 'tariff_abominations',
    title: 'The Tariff of Abominations',
    year: 1828,
    sort: 18280519, // signed 19 May 1828
    pool: 'A',
    anchor: false,
    difficulty: 3,
    strain: 2,
    divideLine: 'A tax on imports helps Northern factories and hurts Southern buyers. The South starts asking what a federal law is worth.',
    art: 'card_tariff_abominations.webp',
  },
  {
    id: 'jefferson_day_toasts',
    title: 'The Jefferson Day toasts',
    year: 1830,
    sort: 18300413, // 13 Apr 1830
    pool: 'A',
    anchor: false,
    difficulty: 3,
    strain: 1,
    divideLine: 'Jackson toasts the Union. Calhoun toasts liberty first. One dinner, two answers about who comes first — nation or state.',
    art: 'card_jefferson_day_toasts.webp',
  },
  {
    id: 'liberator',
    title: 'The Liberator prints page one',
    year: 1831,
    sort: 18310101, // first issue, 1 Jan 1831
    pool: 'A',
    anchor: false,
    difficulty: 2,
    strain: 3,
    // SPEC §4.2 #2, verbatim.
    divideLine: 'Garrison prints page one and promises “I will be heard” — abolition now has a megaphone the South can’t ignore.',
    art: 'card_liberator.webp',
  },
  {
    id: 'nullification',
    title: 'The Nullification Crisis',
    year: 1832,
    sort: 18321124, // SC Ordinance of Nullification, 24 Nov 1832
    pool: 'A',
    anchor: false,
    difficulty: 2,
    strain: 3,
    // SPEC §4.2 #3, verbatim.
    divideLine: 'South Carolina declares a federal law void. This round it’s a tariff. Keep the idea in view.',
    art: 'card_nullification.webp',
  },
  {
    id: 'gag_rule',
    title: 'The gag rule begins',
    year: 1836,
    sort: 18360526, // Pinckney Resolutions, 26 May 1836
    pool: 'A',
    anchor: false,
    difficulty: 3,
    strain: 2,
    divideLine: 'Congress votes to file away every anti-slavery petition unread. Silencing the argument only proves to the North that there is one.',
    art: 'card_gag_rule.webp',
  },
  {
    id: 'texas_annexation',
    title: 'Texas joins the United States',
    year: 1845,
    sort: 18451229, // admitted as a state, 29 Dec 1845
    pool: 'A',
    anchor: true,
    difficulty: 1,
    strain: 0,
    // SPEC §4.2 #4, verbatim.
    divideLine: 'Delayed ten years because Texas meant slave-state weight — then admitted anyway, and Mexico reaches for its sword.',
    art: 'card_texas_annexation.webp',
  },

  // ---- Pool B · Bargains (1846–1854) ---------------------------------------
  {
    id: 'war_with_mexico',
    title: 'War with Mexico begins',
    year: 1846,
    sort: 18460513, // declaration of war, 13 May 1846
    pool: 'B',
    anchor: true,
    difficulty: 1,
    strain: 0,
    divideLine: 'Fighting starts on the Rio Grande. Every acre the United States might win reopens the same question: slave or free?',
    art: 'card_war_with_mexico.webp',
  },
  {
    id: 'wilmot_proviso',
    title: 'The Wilmot Proviso',
    year: 1846,
    sort: 18460808, // introduced 8 Aug 1846
    pool: 'B',
    anchor: false,
    difficulty: 3,
    strain: 4,
    // SPEC §4.2 #5, verbatim.
    divideLine: 'A Pennsylvania congressman moves to ban slavery in any land won from Mexico. It fails — and redraws politics by section, not by party.',
    art: 'card_wilmot_proviso.webp',
  },
  {
    id: 'gold_rush',
    title: 'Gold is found in California',
    year: 1848,
    sort: 18480124, // Sutter's Mill, 24 Jan 1848
    pool: 'B',
    anchor: false,
    difficulty: 1,
    strain: 2,
    divideLine: 'Gold pulls a hundred thousand people west in months. California must become a state now — and nobody agrees which kind.',
    art: 'card_gold_rush.webp',
  },
  {
    id: 'seneca_falls',
    title: 'The Seneca Falls Convention',
    year: 1848,
    sort: 18480719, // 19–20 Jul 1848
    pool: 'B',
    anchor: false,
    difficulty: 3,
    strain: 2,
    divideLine: 'Women meet in New York and demand equal rights. Many are abolitionists too; one reform movement keeps feeding the other.',
    art: 'card_seneca_falls.webp',
  },
  {
    id: 'compromise_1850',
    title: 'The Compromise of 1850',
    year: 1850,
    sort: 18500918, // the five bills, 9–20 Sep 1850
    pool: 'B',
    anchor: false,
    difficulty: 1,
    strain: 4,
    // SPEC §4.2 #6, verbatim.
    divideLine: 'California free; a harsher Fugitive Slave Act as the price. Clay’s last deal — passed in five pieces by Stephen Douglas after tempers turned deadly.',
    art: 'card_compromise_1850.webp',
  },
  {
    id: 'uncle_toms_cabin',
    title: '“Uncle Tom’s Cabin” is published',
    year: 1852,
    sort: 18520320, // book publication, 20 Mar 1852
    pool: 'B',
    anchor: false,
    difficulty: 2,
    strain: 3,
    // SPEC §4.2 #7, verbatim.
    divideLine: 'Stowe’s novel puts slavery’s cruelty in Northern parlors; the South bans it. Both reactions deepen the trench.',
    art: 'card_uncle_toms_cabin.webp',
  },
  {
    id: 'gadsden_purchase',
    title: 'The Gadsden Purchase',
    year: 1854,
    sort: 18540425, // Senate ratification, 25 Apr 1854 — see the header note
    pool: 'B',
    anchor: false,
    difficulty: 3,
    strain: 3,
    divideLine: 'The United States buys desert from Mexico for a southern railroad route. Even train tracks now get argued over by section.',
    art: 'card_gadsden_purchase.webp',
  },
  {
    id: 'anthony_burns',
    title: 'Anthony Burns is marched to the docks',
    year: 1854,
    sort: 18540602, // 2 Jun 1854
    pool: 'B',
    anchor: false,
    difficulty: 3,
    strain: 5,
    divideLine: 'Soldiers march one escaped man back to slavery through Boston. The city hangs black cloth and stops calling the law fair.',
    art: 'card_anthony_burns.webp',
  },

  // ---- Pool C · The Breaking (1854–1860) -----------------------------------
  {
    id: 'kansas_nebraska',
    title: 'The Kansas-Nebraska Act',
    year: 1854,
    sort: 18540530, // signed 30 May 1854
    pool: 'C',
    anchor: true, // closes Round 2 AND opens Round 3 — the hinge
    difficulty: 1,
    strain: 0,
    // SPEC §4.2 #8, verbatim.
    divideLine: 'Douglas erases the 36°30′ line for railroad votes. Settlers will “vote” on slavery — with rifles inbound.',
    art: 'card_kansas_nebraska.webp',
  },
  {
    id: 'border_ruffians',
    title: 'Border Ruffians vote in Kansas',
    year: 1855,
    sort: 18550330, // territorial election, 30 Mar 1855
    pool: 'C',
    anchor: false,
    difficulty: 3,
    strain: 4,
    divideLine: 'Thousands cross from Missouri to vote illegally in Kansas. Popular sovereignty fails its first test, and both sides stop trusting ballots.',
    art: 'card_border_ruffians.webp',
  },
  {
    id: 'bleeding_kansas',
    title: 'Bleeding Kansas',
    year: 1856,
    sort: 18560521, // sacking of Lawrence, 21 May 1856 — see the header note
    pool: 'C',
    anchor: false,
    difficulty: 2,
    strain: 6,
    divideLine: 'A pro-slavery mob wrecks Lawrence; John Brown answers with killings at Pottawatomie. Kansas is now a small civil war.',
    art: 'card_bleeding_kansas.webp',
  },
  {
    id: 'sumner_caning',
    title: 'The caning of Charles Sumner',
    year: 1856,
    sort: 18560522, // 22 May 1856 — the day after Lawrence
    pool: 'C',
    anchor: false,
    difficulty: 2,
    strain: 6,
    // SPEC §4.2 #9, verbatim.
    divideLine: 'A senator beaten unconscious at his desk for an anti-slavery speech. When words fail in the Capitol itself, what’s left?',
    art: 'card_sumner_caning.webp',
  },
  {
    id: 'dred_scott',
    title: 'The Dred Scott decision',
    year: 1857,
    sort: 18570306, // 6 Mar 1857
    pool: 'C',
    anchor: false,
    difficulty: 1,
    strain: 5,
    // SPEC §4.2 #10, verbatim.
    divideLine: 'The Court rules Black Americans can never be citizens and Congress can’t stop slavery’s spread — compromise itself declared unconstitutional.',
    art: 'card_dred_scott.webp',
  },
  {
    id: 'lincoln_douglas',
    title: 'The Lincoln–Douglas debates',
    year: 1858,
    sort: 18580821, // first debate, 21 Aug 1858
    pool: 'C',
    anchor: false,
    difficulty: 2,
    strain: 4,
    divideLine: 'Seven debates, one question underneath: can a country be half slave and half free? Lincoln loses the seat, gains the country.',
    art: 'card_lincoln_douglas.webp',
  },
  {
    id: 'harpers_ferry',
    title: 'John Brown’s raid at Harpers Ferry',
    year: 1859,
    sort: 18591016, // 16 Oct 1859
    pool: 'C',
    anchor: false,
    difficulty: 2,
    strain: 5,
    divideLine: 'John Brown seizes a federal arsenal to arm enslaved people. He is hanged. The North mourns; the South starts arming.',
    art: 'card_harpers_ferry.webp',
  },
  {
    id: 'lincoln_elected',
    title: 'Lincoln is elected; South Carolina leaves',
    year: 1860,
    sort: 18601106, // elected 6 Nov 1860; SC secedes 20 Dec 1860
    pool: 'C',
    anchor: true,
    difficulty: 1,
    strain: 0,
    divideLine: 'Lincoln wins without a single Southern state. South Carolina secedes six weeks later. The forty-year argument is over.',
    art: 'card_lincoln_elected.webp',
  },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// ---------------------------------------------------------------------------
// The three rounds. Each seats two anchors, then deals five cards from its pool.
// `anchors` are ALWAYS listed early-then-late; the adapter re-sorts by `sort`
// anyway, so a future edit cannot quietly seat a rail out of order.
// ---------------------------------------------------------------------------

export const ROUNDS = [
  {
    id: 'warnings',
    title: 'Warnings',
    date: '1819–1845',
    pool: 'A',
    anchors: ['missouri_compromise', 'texas_annexation'],
    event:
      'Two cards are already on the rail: the deal of 1820, and Texas joining in 1845. ' +
      'Everything in between is a warning nobody wanted to read. ' +
      'Five cards are coming, one at a time. Drop each one into the right gap.',
  },
  {
    id: 'bargains',
    title: 'Bargains',
    date: '1846–1854',
    pool: 'B',
    anchors: ['war_with_mexico', 'kansas_nebraska'],
    event:
      'War with Mexico opens this round. The Kansas-Nebraska Act closes it. ' +
      'In between, the country kept trying to buy peace with a bargain — and every ' +
      'bargain cost more than the last one. Five more cards. Same job.',
  },
  {
    id: 'breaking',
    title: 'The Breaking',
    date: '1854–1860',
    pool: 'C',
    anchors: ['kansas_nebraska', 'lincoln_elected'],
    event:
      'Kansas-Nebraska starts the last round. Lincoln’s election ends it. ' +
      'Six years — and somewhere in them, the arguing stops being about words. ' +
      'Five cards. Get the order right and you will see how fast it went.',
  },
];

// The cards a round can actually deal: its pool, minus anything seated as an
// anchor in that round. Kansas-Nebraska is an anchor in Round 3, so it is never
// drawable anywhere — exactly the intent (spec §4.1).
export function drawPoolFor(round) {
  return CARDS.filter((c) => c.pool === round.pool && !round.anchors.includes(c.id));
}

// ---------------------------------------------------------------------------
// "Strange But True" — the streak rewards (spec §4.3). UNGRADED. Five artifacts
// of a political system losing its manners, in order of unlock. Per spec §11
// every one of them ENDS on the point, not on the laugh: these are evidence
// that the norms were collapsing, not jokes about the 1850s.
// ---------------------------------------------------------------------------

export const VAULT = [
  {
    id: 'foote_pistol',
    title: 'The pistol on the Senate floor',
    year: 1850,
    text:
      'During the fight over the Compromise of 1850, Senator Henry Foote of Mississippi ' +
      'pulled a loaded pistol on Senator Thomas Hart Benton of Missouri — on the Senate ' +
      'floor, in the middle of a debate. Benton threw open his coat and roared, ' +
      '“Stand out of the way and let the assassin fire!” Nobody was shot. But senators ' +
      'had started coming to work armed, and everybody in the room knew it.',
  },
  {
    id: 'hit_him_again',
    title: '“Hit Him Again”',
    year: 1856,
    text:
      'After Preston Brooks beat Senator Charles Sumner with a cane, admirers across the ' +
      'South mailed him replacement canes. Some were engraved with the words ' +
      '“Hit Him Again.” In the North, Sumner’s empty desk was left exactly as it was for ' +
      'three years. The same act was a gift in one half of the country and an accusation ' +
      'in the other. There was no longer one audience.',
  },
  {
    id: 'burning_effigies',
    title: 'Burning effigies',
    year: 1854,
    text:
      'An effigy is a dummy built to look like a real person, made to be burned. After the ' +
      'Kansas-Nebraska Act, Northerners burned so many dummies of Stephen Douglas that he ' +
      'joked he could travel from Washington to Chicago by the light of his own burning ' +
      'effigies. He laughed about it. He also stopped speaking in some Northern towns.',
  },
  {
    id: 'beechers_bibles',
    title: '“Beecher’s Bibles”',
    year: 1855,
    text:
      'Crates shipped north to Kansas settlers were labeled “Bibles.” Inside were Sharps ' +
      'rifles. The nickname came from Henry Ward Beecher, a famous preacher who said a ' +
      'rifle was a stronger moral argument in Kansas than a Bible was. When a preacher ' +
      'says that out loud, the argument has already left the church.',
  },
  {
    id: 'santa_annas_leg',
    title: 'Santa Anna’s leg',
    year: 1854,
    text:
      'The United States bought the Gadsden strip from Mexican president Antonio López de ' +
      'Santa Anna — the same man whose cork-and-wood artificial leg American soldiers had ' +
      'carried off as a souvenir in 1847, while he was eating lunch. He sold desert to pay ' +
      'his bills. Land kept changing hands, and every acre restarted the same argument.',
  },
];
