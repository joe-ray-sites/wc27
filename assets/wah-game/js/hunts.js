/* The treks, the hunts and the words. Lines are drawn from the crew app's session briefs. */
/* wave entries: [animal, size, how it comes, side or place, distance]. how: g grazing, c crossing, r running, a attacking */
export const TREKS = [
  { name: 'A Battle to Fight', place: 'Ozark hardwoods', hunts: [
    { name: 'The Masculine Heart', land: 'ozark', look: 'morning', seed: 7, goal: '3 whitetail bucks', watch: 'The doe is not your target.', line: 'A man is handed back the masculine heart God gave him.',
      waves: [[['buck', 1, 'g', -.25, 40], ['doe', 0, 'g', .35, 46]], [['buck', 0, 'c', 1, 48]], [['buck', 2, 'c', -1, 56]]] },
    { name: 'The Larger Story', land: 'ozark', look: 'noon', seed: 4, goal: '3 whitetail bucks', watch: 'More does are moving with them.', line: 'A man’s life makes sense once he sees it inside God’s larger story.', geese: 1,
      waves: [[['buck', 1, 'g', .3, 52], ['doe', 0, 'g', -.05, 44], ['doe', 0, 'g', -.5, 58]], [['doe', 0, 'c', -1, 50], ['buck', 2, 'c', -1, 53, 2.2], ['rabbit', 0, 'r', 1, 26, 1]], [['buck', 1, 'r', 1, 60], ['doe', 0, 'r', 1, 55, .9]]] },
    { name: 'The Poser', land: 'ozark', look: 'amber', seed: 11, goal: '3 real bucks', watch: 'Some of these bucks are plywood. Look before you shoot.', line: 'Every man hides behind a fig leaf, and freedom begins when the pose is seen.',
      waves: [[['buck', 2, 'p', -.62, 34], ['buck', 0, 'p', .15, 62], ['buck', 1, 'p', .62, 44], ['buck', 1, 'g', -.12, 48], ['doe', 0, 'g', .42, 55]], [['buck', 2, 'c', 1, 57], ['fox', 0, 'r', -1, 30, 2]], [['buck', 1, 'r', -1, 50], ['doe', 0, 'r', -1, 46, 1.1]]] },
    { name: 'The Warrior', land: 'ozark', look: 'storm', seed: 15, goal: '6 charging razorbacks', watch: 'They are coming for you. Do not let them reach the bluff.', line: 'A man learns to name and break the agreements he has made with the enemy.', charge: 1,
      waves: [[['boar', 0, 'a', -.4, 62]], [['boar', 0, 'a', .5, 66], ['boar', 0, 'a', -.1, 74, 2.4]], [['boar', 0, 'a', .1, 66], ['boar', 0, 'a', -.6, 70, 1.7], ['boar', 0, 'a', .6, 74, 3.4]]] }
  ], done: 'A warrior knows what he is fighting for, and he knows who is not his enemy.' },
  { name: 'An Adventure to Live', place: 'The high country', hunts: [
    { name: 'Casual Adventure', land: 'high', look: 'crisp', seed: 2, goal: '3 bull elk', watch: 'Leave the cows on the mountain.', line: 'Casual adventure is good for the heart on its own terms.', call: 'bugle', geese: 1,
      waves: [[['elk', 1, 'g', .2, 60], ['cow', 0, 'g', -.35, 66]], [['elk', 0, 'c', -1, 66]], [['cow', 0, 'c', 1, 58], ['elk', 2, 'c', 1, 63, 2.6]]] },
    { name: 'Crucial Adventure', land: 'high', look: 'snow', seed: 6, goal: '3 bull elk', watch: 'The snow hides them. Be patient.', line: 'Crucial adventure asks for more faith, in himself and in God.', call: 'bugle',
      waves: [[['elk', 0, 'c', 1, 58], ['cow', 0, 'c', 1, 54, 1.8]], [['elk', 1, 'r', -1, 66], ['rabbit', 0, 'r', 1, 24, 1]], [['cow', 0, 'r', 1, 60], ['elk', 2, 'r', 1, 66, 1.2], ['cow', 0, 'r', 1, 62, 2.4]]] },
    { name: 'Dangerous for Good', land: 'high', look: 'alpen', seed: 4, goal: '2 bull moose, 1 grizzly', watch: 'A grizzly works this valley too.', line: 'A man who is dangerous for good has a story to spend his strength in.',
      waves: [[['moose', 0, 'g', -.3, 58], ['cow', 0, 'g', .45, 66]], [['bear', 0, 'a', .3, 82]], [['moose', 1, 'c', -1, 62], ['fox', 0, 'r', 1, 28, 1.5]]] },
    { name: 'Epic Adventure', land: 'high', look: 'amber', seed: 9, goal: '3 grizzlies', watch: 'Someone you love is behind you. Hold the line.', line: 'Epic adventure spends a man’s strength on people.', charge: 1,
      waves: [[['bear', 0, 'a', -.35, 78]], [['bear', 0, 'a', .5, 84], ['elk', 1, 'r', -1, 68, 1, 'x']], [['bear', 0, 'a', 0, 86], ['wolf', 0, 'a', .7, 76, 2.2, 'x']]] }
  ], done: 'The risk worth taking is the one spent on love.' },
  { name: 'A Beauty to Fight For', place: 'Aspen country', hunts: [
    { name: 'Taking Back the Terrain', land: 'aspen', look: 'amber', seed: 3, goal: '3 razorbacks, 2 bucks', watch: 'Razorbacks are tearing up the meadow. Take it back.', line: 'A man takes back his own heart before he moves toward a woman.',
      waves: [[['boar', 0, 'g', -.35, 44], ['boar', 0, 'g', .4, 54], ['doe', 0, 'g', .05, 64]], [['buck', 1, 'c', 1, 54], ['boar', 0, 'a', -.5, 66, 2]], [['buck', 2, 'r', -1, 58], ['doe', 0, 'r', -1, 54, 1]]] },
    { name: 'Fighting for Her Heart', land: 'aspen', look: 'dusk', seed: 12, goal: '5 wolves', watch: 'They are after the doe. Stand between.', line: 'A man becomes a student of the woman he loves and fights for her heart.', ward: 1, call: 'howl',
      waves: [[['wolf', 0, 'w', -1, 60]], [['wolf', 0, 'w', 1, 62], ['wolf', 0, 'w', 1, 70, 3]], [['wolf', 0, 'w', -1, 58], ['wolf', 0, 'w', 1, 66, 2.4]]] },
    { name: 'Don’t Leave Her Behind', land: 'aspen', look: 'moon', seed: 5, goal: '6 wolves', watch: 'It is dark, and she is still out there.', line: 'His strength is spent intervening for her.', ward: 1, call: 'howl',
      waves: [[['wolf', 0, 'w', 1, 56], ['wolf', 0, 'w', -1, 66, 3.2]], [['wolf', 0, 'w', -1, 60], ['wolf', 0, 'w', 1, 62, 2.6]], [['wolf', 0, 'w', 1, 58], ['wolf', 0, 'w', -1, 60, 2]]] },
    { name: 'Godspeed', land: 'aspen', look: 'dawn', seed: 8, goal: '3 trophy bucks', watch: 'The biggest bucks of the season, on the run.', line: 'The closing session sends men home with a recovered heart and a way to keep it.', geese: 1,
      waves: [[['buck', 2, 'g', .1, 58], ['doe', 0, 'g', -.4, 50], ['doe', 0, 'g', .55, 62]], [['doe', 0, 'r', -1, 54], ['buck', 2, 'r', -1, 58, 1], ['doe', 0, 'r', -1, 56, 2]], [['buck', 2, 'r', 1, 64], ['doe', 0, 'r', 1, 60, .8]]] }
  ], done: 'You were handed a heart. Take it home, and spend it on the people you love.' }
];
export const BONUS = { name: 'Break the Agreements', goal: 'Shoot the lies. Leave the truth standing.', watch: 'Twenty-five seconds.', looks: ['morning', 'crisp', 'dawn'], lands: ['ozark', 'high', 'aspen'], line: 'An agreement is a man’s consent to a thought the enemy has offered.',
  lies: ['I’m on my own', 'Never enough', 'Prove yourself', 'Too late for me', 'I don’t matter', 'Hide it', 'It’s all on me', 'Just try harder', 'God is distant', 'I’m a fraud', 'Nobody cares', 'Stay quiet'], truths: ['Beloved son', 'Forgiven', 'New heart', 'Free', 'Not alone', 'Called', 'Known', 'Chosen'] };
export const SAY = {
  heart: ['Wild at heart!', 'Straight to the heart!', 'Heart shot!'], lungs: ['Clean shot!', 'Well placed!'], head: ['Head shot!'], body: ['Got him!'], wound: ['He’s hit!'],
  doe: ['She is not the enemy.', 'Hold your fire around the does. The hunt starts over.'], ward: ['She was yours to protect.', 'Hold your fire near her. The hunt starts over.'], lost: ['The wolves got to her.', 'Stop them sooner. She is worth it.'], none: ['They all got away.', 'Take at least one trophy to move on.'], mauled: ['They reached the bluff.', 'Stop them before they get to you.'],
  names: { buck: 'Whitetail', elk: 'Bull elk', moose: 'Bull moose', bear: 'Grizzly', boar: 'Razorback', wolf: 'Wolf', rabbit: 'Rabbit', fox: 'Fox', goose: 'Goose' }
};
