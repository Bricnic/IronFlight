import type { Rig, Piece } from "./rig";
import type { Sculpt } from "./models";

const { PI, sin, cos } = Math;
const brass = 0xe9a433,
  gold = 0xffda73,
  dark = 0x182338,
  teal = 0x116869,
  red = 0xbe2442,
  cream = 0xffeed2;
export function orchestraSetup(r: Rig) {
  switch (r.p.kind) {
    case "stage-arch":
      r.add("stage-frame", "wall", 32, 17, 5);
      r.near = 260;
      break;
    case "concert-key":
      r.add("ivory-key", "deck", 7, 0.14, 3.5);
      break;
    case "clash-cymbals":
      for (let i = 0; i < 2; i++) r.add("cymbal", "crush", 1.05, 6.2, 6.2);
      break;
    case "baton-sweep":
      r.add("baton", "crush", 0.56, 9, 0.56);
      r.add("beat", "crush", 2.7, 2.7, 2.7);
      r.add("metronome", "wall", 2.7, 11, 2).move(0, 5.5, 1.6);
      break;
    case "organ-pipes":
      r.add("pipes", "wall", 13, 24, 5).move(0, 0, 0);
      r.near = 310;
      break;
    case "concert-horn":
      r.add("phonograph", "wall", 9, 13, 10);
      r.near = 260;
      break;
    case "snare-drum":
      r.add("snare", "break", 3.3, 2.6, 3.3).move(0, 1.3, 0);
      break;
    case "score-stand":
      r.add("score", "break", 3.1, 3.8, 1.5).move(0, 1.9, 0);
      break;
  }
}
export function orchestraPose(r: Rig, t: number) {
  const b = r.pieces,
    m = r.p.motion;
  switch (r.p.kind) {
    case "concert-key":
      b[0].move(0, r.occupied ? -0.056 : 0, 0);
      break;
    case "clash-cymbals": {
      const f = Number.isFinite(r.started)
        ? 0.6 + t - r.started
        : (t + (m?.phase ?? 0)) % (m?.duration ?? 4.6);
      const close = Math.max(
        0,
        Math.min(1, (f - 0.9) / 0.43, (2.58 - f) / 0.83),
      );
      const x = 4.85 - 4.29 * (1 - cos(PI * close)) * 0.5;
      r.warning = f < 0.9 ? f : 0;
      for (let j = 0; j < 2; j++) {
        const k = j ? 1 : -1;
        b[j].move(k * x, 3.2, 0, 0, j ? PI : 0);
        b[j].live = f >= 0.9 && f < 1.36;
      }
      break;
    }
    case "baton-sweep": {
      const phase = (2 * PI * (t + (m?.phase ?? 0))) / (m?.duration ?? 4.8);
      const a = r.side * 0.55 * sin(phase);
      b[0].move(4.5 * sin(a), 10.65 - 4.5 * cos(a), 0, 0, 0, a);
      b[1].move(9 * sin(a), 10.65 - 9 * cos(a), 0, 0, 0, a);
      b[0].live = b[1].live = Math.abs(cos(phase)) > 0.06;
      break;
    }
  }
}

export function orchestraModel(b: Sculpt, v: Piece) {
  switch (v.style) {
    case "stage-frame":
      for (const k of [-1, 1]) {
        const x = k * 14.8;
        b.box(teal, 1.9, 15, 2, x, 7.5);
        b.box(red, 2.4, 16, 1.25, x, 8);
        for (let j = 0; j < 5; j++)
          b.drum(
            j % 2 ? red : 0x84213b,
            0.29,
            15,
            x + (j - 2) * 0.42,
            8,
            -1.08,
            0,
            0,
            0.29,
            12,
          );
        for (const y of [0.62, 1.52, 5, 13.6, 15.4])
          b.box(brass, 2.9, 0.49, 2.93, x, y);
        for (let j = 0; j < 6; j++)
          b.oval(
            cream,
            0.235,
            0.235,
            0.2,
            k * 13.46,
            2 + j * 1.87,
            -1.14,
            0,
            9,
          );
      }
      b.box(teal, 32, 1.99, 2.2, 0, 15);
      b.box(gold, 31.5, 0.36, 2.45, 0, 16.07);
      for (let i = -3; i <= 3; i++) {
        b.oval(brass, 2.35, 1.54, 0.68, i * 4.35, 14.01, -1.1, 0, 16);
        b.oval(red, 2.35, 1.57, 0.68, i * 4.35, 14.26, -1.15, 0, 16);
      }
      for (let i = -12; i <= 12; i++)
        b.oval(cream, 0.17, 0.17, 0.17, i * 1.11, 15.82, -1.19, 0, 8);
      b.drum(gold, 2.26, 1, 0, 15, -1.9, PI / 2);
      b.drum(teal, 1.94, 0.36, 0, 15, -2.46, PI / 2);
      b.box(gold, 0.28, 2.32, 0.28, -0.44, 15, -2.7);
      b.oval(gold, 0.7, 0.48, 0.18, 0.09, 14.1, -2.72, 0.31);
      b.box(gold, 1.02, 0.42, 0.19, -0.9, 15.96, -2.72, 0.32);
      break;
    case "ivory-key":
      b.box(brass, 7, 0.11, 3.5);
      b.box(cream, 6.75, 0.028, 3.3, 0, 0.061);
      for (const k of [-1, 1]) b.box(dark, 0.22, 0.018, 3.26, 3.1 * k, 0.08);
      b.drum(dark, 0.49, 0.026, 0, 0.089, -0.31);
      b.box(dark, 0.13, 0.022, 1.46, -0.4, 0.09, 0.32);
      b.box(dark, 0.77, 0.022, 0.22, -0.71, 0.09, 0.95, 0, 0.32);
      break;
    case "cymbal":
      for (let i = 0; i < 7; i++)
        b.drum(
          i % 2 ? brass : gold,
          3.1 - i * 0.37,
          0.11,
          i * 0.045,
          0,
          0,
          0,
          PI / 2,
          3.1 - i * 0.37,
          48,
        );
      b.oval(brass, 0.45, 0.75, 0.75, 0.04);
      b.drum(dark, 0.28, 0.31, -0.32, 0, 0, 0, PI / 2);
      b.box(teal, 0.98, 0.32, 2.5, 0, -3.04);
      break;
    case "metronome":
      b.box(teal, 2.2, 10.5, 1.84);
      b.box(dark, 2.7, 0.6, 2, -0, -5.2);
      b.drum(gold, 1.28, 2.65, 0, 4.94, -0.4, PI / 2);
      for (let i = -4; i <= 4; i++)
        b.box(cream, i % 2 ? 0.75 : 1.6, 0.14, 0.09, 0, i - 0.65, -0.94);
      break;
    case "beat":
      b.oval(red, 1.35, 1.35, 1.35);
      b.drum(brass, 1.39, 0.36);
      break;
    case "baton":
      b.drum(cream, 0.28, 9, 0, 0, 0, 0, 0, 0.19);
      for (const y of [-3.2, -2.9, 2.9, 3.2]) b.drum(dark, 0.31, 0.19, 0, y);
      break;
    case "pipes":
      b.box(teal, 13, 3, 5, 0, 1.5);
      b.box(brass, 13.3, 0.52, 5.2, 0, 2.95);
      for (let i = -4; i <= 4; i++) {
        const h = 10 + 3 * (4 - Math.abs(i)),
          x = i * 1.39;
        b.drum(i % 2 ? brass : gold, 0.65, h, x, 3 + h / 2, 0);
        for (const y of [3.56, 5, 2.84 + h]) b.drum(cream, 0.69, 0.22, x, y);
        b.drum(dark, 0.54, 0.05, x, 3.015 + h);
        b.box(dark, 0.7, 0.55, 0.14, x, 4.37, -0.61);
      }
      for (let j = 0; j < 19; j++)
        b.box(
          j % 3 === 1 ? dark : cream,
          0.57,
          0.24,
          1.7,
          (j - 9) * 0.63,
          3.3,
          -1.65,
        );
      break;
    case "phonograph":
      b.box(red, 7, 4.3, 6, 0, 2.15);
      for (const y of [0.22, 4.2]) b.box(brass, 7.4, 0.4, 6.4, 0, y);
      b.drum(dark, 2.74, 0.34, 0, 4.5);
      b.drum(red, 0.97, 0.41, 0, 4.52);
      b.drum(brass, 0.54, 4, 0, 6.35, 2.38);
      for (let j = 0; j < 6; j++) {
        const radius = (u: number) => 0.51 + 0.099 * u * u;
        b.drum(
          j % 2 ? brass : gold,
          radius(j),
          1.02,
          0,
          8.35,
          2.44 - j,
          -PI / 2,
          0,
          radius(j + 1),
          24,
        );
      }
      b.drum(0x8b4327, 3.8, 0.1, 0, 8.35, -3.12, PI / 2);
      b.drum(dark, 2.44, 0.14, 0, 8.35, -3.18, PI / 2);
      b.drum(0x130e1e, 1.26, 0.17, 0, 8.35, -3.24, PI / 2);
      break;
    case "snare":
      b.drum(red, 1.52, 2.4);
      for (const k of [-1, 1]) {
        b.drum(brass, 1.65, 0.2, 0, k * 1.17);
        b.drum(cream, 1.48, 0.09, 0, k * 1.26);
      }
      for (let i = 0; i < 12; i++)
        b.drum(
          gold,
          0.072,
          2.21,
          1.54 * sin((i * PI) / 6),
          0,
          1.54 * cos((i * PI) / 6),
          0,
          0,
          0.072,
          8,
        );
      break;
    case "score":
      b.drum(dark, 0.72, 0.27, 0, -1.76);
      b.drum(brass, 0.11, 2.78, 0, -0.42);
      b.box(teal, 3.1, 1.94, 0.17, 0, 0.93);
      for (const k of [-1, 1]) {
        b.box(cream, 1.36, 1.7, 0.07, k * 0.734, 0.95, -0.12);
        for (let j = 0; j < 5; j++) {
          b.box(dark, 1.15, 0.022, 0.015, 0.734 * k, 1.32 - j * 0.16, -0.163);
          b.oval(
            dark,
            0.095,
            0.08,
            0.036,
            0.734 * k + (j - 2) * 0.2,
            0.68 + ((j * 3) % 5) * 0.16,
            -0.18,
            0,
            7,
          );
        }
      }
      break;
    default:
      return false;
  }
  return true;
}
