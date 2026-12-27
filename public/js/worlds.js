// The worlds a run passes through, and the star trails between obstacles. Plain data, no 3D here, so it can be tested.
// jump / side: obstacles. near / far: scenery beside the road. curve: how far the road winds, hill: how fast it drops away, wave: how much the hills roll.
export const WORLDS = {
  candy: {
    sky: ['#e3f5ff', '#7cc8fa'], ground: '#bfe8ae', cord: '#ffc02e', light: 1, stars: 0, curve: .0016, hill: .0021, wave: 0,
    road: { edge: ['#3d9be9', '#5fb1f2'], base: ['#fffaf0', '#fff3dc', '#fffcf4'], mark: '#ffd98a', motif: 'star' },
    jump: ['candy', 'marshmallow', 'mushrooms', 'donuts'], side: ['cupcake', 'teddy', 'gifts'],
    near: ['flower', 'flower', 'bunny', 'cloud', 'lolly', 'lolly2', 'icecream'], far: ['cotton', 'cotton2', 'cotton3', 'house', 'lolly', 'icecream', 'cloud', 'cotton', 'lolly2'],
  },
  beach: {
    sky: ['#fff0cf', '#5fc9e8'], ground: '#ffe2a6', cord: '#ff8a5c', light: 1, stars: 0, curve: .0021, hill: .0016, wave: 0,
    road: { edge: ['#35b5b0', '#62cfc6'], base: ['#f3d3a2', '#ecc78f', '#f7dcb2'], mark: '#c9965a', motif: 'plank' },
    jump: ['crab'], side: ['sandcastle'], near: ['shell', 'shell', 'beachball', 'flower'], far: ['palm', 'palm', 'palm', 'umbrella', 'umbrella', 'beachball', 'icecream'],
  },
  snow: {
    sky: ['#eef6ff', '#8fbdf7'], ground: '#f3f9ff', cord: '#ff7f45', light: .94, stars: 0, curve: .0026, hill: .0022, wave: .0005,
    road: { edge: ['#4b86d6', '#78aaea'], base: ['#dceeff', '#c9e3fb', '#e6f3ff'], mark: '#ffffff', motif: 'flake' },
    jump: ['snowballs'], side: ['snowman'], near: ['penguin', 'penguin', 'ice', 'cloud'], far: ['pine', 'pine', 'pine', 'igloo', 'ice', 'pine'],
  },
  night: {
    sky: ['#7a78d6', '#25245f'], ground: '#6f6fc9', cord: '#ffd34d', light: .74, stars: 1, curve: .0023, hill: .0018, wave: .0003,
    road: { edge: ['#ff9d6b', '#ffb98f'], base: ['#8d8ce6', '#7f7edb', '#9a99ee'], mark: '#ffe48a', motif: 'star' },
    jump: ['planets'], side: ['rocket'], near: ['crystal', 'glowshroom', 'glowshroom', 'moonlamp'], far: ['saturn', 'moonlamp', 'crystal', 'glowshroom', 'saturn'],
  },
};
/** All worlds in a random order. The first one always differs from where the last run ended. */
export function route(last, rnd = Math.random) {
  const a = Object.keys(WORLDS); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (a[0] === last) a.push(a.shift()); return a;
}
/** Bonus stars halfway between two obstacles: lists of [lane, metres behind the middle]. Lanes run 0 to 2, halves are fine. */
export const TRAILS = {
  slant: [[0, -3], [.5, -1.5], [1, 0], [1.5, 1.5], [2, 3]],
  snake: [[1, -3.6], [1.7, -2.4], [2, -1.2], [1.3, 0], [.7, 1.2], [0, 2.4], [.3, 3.6]],
  row: [[0, 0], [1, 0], [2, 0]],
  arrow: [[0, 1.4], [.5, .7], [1, 0], [1.5, .7], [2, 1.4]],
  ring: [0, 1, 2, 3, 4, 5].map(k => [1 + .8 * Math.cos(k * Math.PI / 3), 1.7 * Math.sin(k * Math.PI / 3)]),
};
