/* The light for each hunt. az: where the sun is (0 is straight ahead, + is right), el: how high. */
import { hex, V, sin, cos, PI } from './core.js';
export const LOOK = {
  morning: { az: 52, el: 17, sunC: '#ffd9a0', sun: 3.3, sky: '#7fa0d8', gnd: '#8a7350', amb: .62, top: '#2b74d0', mid: '#8dbcec', hor: '#ffe2b0', glow: '#ffd38a', fogC: '#c4c8d0', fogS: '#ffd9a0', fog: .0017, mist: .46, mistH: 3.2, cloud: .45, exp: 1.28 },
  noon:    { az: -48, el: 40, sunC: '#fff0d8', sun: 3.2, sky: '#6f9ee0', gnd: '#8c8460', amb: .70, top: '#0d58bd', mid: '#4397e8', hor: '#cfe8fa', glow: '#ffffff', fogC: '#b4d0ec', fogS: '#fff0d4', fog: .0011, mist: 0, mistH: 5, cloud: .55, exp: 1.12 },
  amber:   { az: -40, el: 11, sunC: '#ffc27a', sun: 3.6, sky: '#7c8fd0', gnd: '#96694a', amb: .60, top: '#3a74c4', mid: '#96b6de', hor: '#ffd79a', glow: '#ffc060', fogC: '#c9bcc0', fogS: '#ffd190', fog: .0010, mist: .28, mistH: 4, cloud: .62, exp: 1.22 },
  storm:   { az: 30, el: 34, sunC: '#dfe6ee', sun: 1.35, sky: '#a4b4c6', gnd: '#7a7462', amb: .95, top: '#6f8093', mid: '#93a3b3', hor: '#c2ccd2', glow: '#e8ecec', fogC: '#a9b6c0', fogS: '#cdd5d8', fog: .0052, mist: .35, mistH: 6, cloud: 1.1, exp: 1.2, wind: 2.1 },
  crisp:   { az: 44, el: 31, sunC: '#fff2dc', sun: 3.4, sky: '#6a9ae4', gnd: '#7f8a72', amb: .66, top: '#0a4fb6', mid: '#3d92e6', hor: '#c6e4f8', glow: '#fffaf0', fogC: '#a8caec', fogS: '#fff0d2', fog: .00085, mist: 0, mistH: 5, cloud: .5, exp: 1.12 },
  alpen:   { az: -118, el: 16, sunC: '#ffb27e', sun: 3.7, sky: '#7d8fd6', gnd: '#8a7486', amb: .66, top: '#2c5cb0', mid: '#a3a6d6', hor: '#ffc7a2', glow: '#ffb27a', fogC: '#b9a7c6', fogS: '#ffc49a', fog: .0013, mist: .22, mistH: 3, cloud: .6, exp: 1.22 },
  snow:    { az: 38, el: 24, sunC: '#eaf0fa', sun: 1.9, sky: '#a3b8d6', gnd: '#aab6c8', amb: .95, top: '#7f97b4', mid: '#a7bace', hor: '#d3dfe9', glow: '#f2f5f8', fogC: '#b6c6d8', fogS: '#dfe7ee', fog: .0072, mist: 0, mistH: 6, cloud: .9, exp: 1.0, snowfall: 1, white: .8 },
  dusk:    { az: 14, el: 5.5, sunC: '#ff9a62', sun: 3.2, sky: '#7a78c8', gnd: '#7c5a72', amb: .78, top: '#1f3278', mid: '#7a68ae', hor: '#ffa07a', glow: '#ff9a5c', fogC: '#a583a8', fogS: '#ff9f72', fog: .0017, mist: .40, mistH: 3, cloud: .6, exp: 1.3, star: .2, fly: .6 },
  moon:    { az: -26, el: 32, sunC: '#a9c6ff', sun: 1.15, sky: '#3d5a94', gnd: '#34415c', amb: .55, top: '#040a1e', mid: '#0c1c40', hor: '#24406e', glow: '#86a8ea', fogC: '#1c3156', fogS: '#3a5a8c', fog: .0034, mist: .42, mistH: 3, cloud: .3, exp: 1.5, star: 1, moon: 1, fly: 1 },
  dawn:    { az: 24, el: 8, sunC: '#ffc18c', sun: 3.4, sky: '#7a90d4', gnd: '#8d6d74', amb: .66, top: '#2c4d9c', mid: '#a894c6', hor: '#ffcba0', glow: '#ffbc80', fogC: '#c2a8b8', fogS: '#ffc692', fog: .0013, mist: .55, mistH: 3, cloud: .7, exp: 1.25 }
};
for (const k in LOOK) { const o = LOOK[k]; for (const q in o) if (typeof o[q] === 'string') o[q] = hex(o[q]);
  const a = o.az * PI / 180, e = o.el * PI / 180; o.dir = V(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); o.sunC.multiplyScalar(o.sun); o.sky.multiplyScalar(o.amb * 1.42); o.gnd.multiplyScalar(o.amb * 1.0); if (o.moon) { o.sky.multiplyScalar(1.5); o.sunC.multiplyScalar(1.6); } o.star ??= 0; o.moon ??= 0; o.fly ??= 0; o.snowfall ??= 0; o.white ??= 0; o.wind ??= 1; }

/* The three kinds of country. ground: two grasses, bare dirt and the grass tips */
export const LAND = {
  ozark: { g: ['#757134', '#a58a4c', '#66503a', '#cdb67c'], litter: .75, trees: { oak: 1, maple: 1, pine: .25, aspen: 0 }, hills: 'ozark',
    leaf: ['#c8551c', '#d98a22', '#b43a1c', '#dba632', '#8f7a2c', '#a64a24'], grass: 1, rail: 1, rock: .4 },
  high: { g: ['#53682f', '#7f8440', '#5a5346', '#a9ab66'], litter: .25, trees: { oak: 0, maple: 0, pine: 1, aspen: .12 }, hills: 'alps',
    leaf: ['#e0b02c', '#d6a024'], grass: .85, rail: 0, rock: 1, lake: 1 },
  aspen: { g: ['#6c7038', '#9c8a4a', '#64503a', '#cbb878'], litter: .55, trees: { oak: 0, maple: 0, pine: .4, aspen: 1 }, hills: 'mix',
    leaf: ['#f0b622', '#e8a01c', '#f3c945', '#d98a1a', '#c9b13a'], grass: 1, rail: .6, rock: .6 }
};
for (const k in LAND) { LAND[k].g = LAND[k].g.map(hex); LAND[k].leaf = LAND[k].leaf.map(hex); }
