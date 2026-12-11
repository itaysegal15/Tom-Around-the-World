/* Lines cut from the cat telenovela narrator (assets/audio/talk).
   CREW_TALK: what the pets "say" when tapped in the spaceship room (after the first tap, which says
   their name). sleep: also fits a sleeping pet (it keeps sleeping). wild: seconds into the line when
   the pet starts jumping wildly around the room. hops: seconds at which the pet does one big jump.
   TALK.guests: the lines of the extra friends on the map (and the flying heart). */
window.KQ = window.KQ || {};
(function () {
const T = (n) => 'assets/audio/talk/' + n + '.mp3';
KQ.CREW_TALK = [
  { src: T('r02') },
  { src: T('r04-05') },
  { src: T('r10') },
  { src: T('r22') },
  { src: T('r17-18') },
  { src: T('r25-27'), wild: 1.99 },
  { src: T('r34-35'), sleep: true },
  { src: T('r31-32'), sleep: true },
  { src: T('r36') },
  { src: T('r43-44'), sleep: true },
  { src: T('r56-57'), sleep: true },
  { src: T('r58') },
  { src: T('r60') },
  { src: T('r62-66'), hops: [2.14, 2.33, 2.73, 3.05, 3.33, 3.69, 4.03] },
  { src: T('r74') },
];
KQ.TALK = {
  guests: { 'g-bee': T('g-bee'), 'g-witch': T('g-witch'), 'g-printer': T('g-printer'), 'g-guitar': T('g-guitar'), 'g-heart': T('g-heart') },
};
})();
