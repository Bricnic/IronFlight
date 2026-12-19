import { type Kit } from "./kit";
import { gear } from "./scenery";
import { movement, type Theme, type Encounter, wave } from "./tour";

const gold = 0xffc153,
  ink = 0x222337,
  white = 0xfff3c8,
  wood = 0x864128,
  red = 0xd13932;
const sides = [-1, 1],
  pi = Math.PI;
type Model = () => void;

/** Scenery lives outside the contact envelope. Interactable objects have a lit footprint. */
export function backdrop(k: Kit, e: Encounter, f: Theme, model: Model) {
  const { box, rod, ball, light, ring } = k;
  const [c, b, d] = f.palette;
  const w = f.landscape;
  const at = (x: number, y: number, z: number, size = 1) =>
    k.group(x, y, z, 0, model, size);
  const scene = e.scene;
  const arch = (pitch: number, z: number, paint: number) => {
    for (const s of sides) {
      const x = s * 10;
      box(paint, x, 4, z, 2.4, 12, 2.8, 0, f.texture);
      box(ink, x, 0, z, 3, 3.2, 3.3);
      for (let j = 0; j < 4; j++)
        light(j % 2 ? b : d, x, 1 + j * 2.1, z - 1.44, 1.8, 0.33, 0.23);
      box(paint, s * 8, 9, z, 6, 1.55, 2.48, -s * 0.58);
    }
    box(paint, 0, 10.2, z, 16, 1.8, 3);
    light(pitch, 0, 9.23, z, 13, 0.25, 2);
  };
  if (scene === "coolant") {
    for (const s of sides) {
      const x = 10 * s;
      rod(ink, x, 0.3, 0, 4.9, 4.8);
      rod(wood, x, 3.6, 0, 3.5, 3.6);
      const indicators = [red, 0x47fff3].map((paint) =>
        k.group(x, 0, 0, 0, () => {
          for (let j = 0; j < 3; j++)
            light(paint, 0, 0.7 + j * 0.7, -2.4, 2.7, 0.36, 0.33);
          for (let j = 0; j < 4; j++)
            ball(
              paint,
              0,
              5.7 + j * 0.65,
              0,
              2.7 - j * 0.6,
              2.8,
              2.6 - j * 0.6,
              true,
            );
        }),
      );
      k.animate((t) => {
        indicators[0].visible = !e.inactive;
        indicators[0].scale.y = 1 + 0.09 * Math.sin(t * 5);
        indicators[1].visible = !!e.inactive;
        indicators[1].scale.y = 0.51;
      });
    }
    return;
  }
  switch (scene) {
    case "arch":
    case "tunnel":
    case "station":
    case "windows": {
      const deep = scene === "arch" ? 1 : 4;
      for (let j = 0; j < deep; j++) {
        const z = (j - (deep - 1) / 2) * 6;
        arch(b, z, w === "snow" ? wood : c);
        if (deep > 1) {
          box(w === "snow" ? white : b, 0, 11.4, z, 23, 0.8, 6.1);
          for (const s of sides) {
            box(c, s * 11, 1, z, 1, 6, 6);
            box(c, s * 11, 9, z, 1, 4, 6);
            light(d, s * 10.36, 4, z, 0.2, 0.2, 6);
            if (scene === "windows")
              for (let i = 0; i < 3; i++)
                light(i % 2 ? gold : red, s * 14 + i * 0.6, 4, z, 1, 23, 1);
          }
        }
      }
      if (e.asset === "barn")
        for (const s of sides) {
          box(red, 6 * s, 13, 0, 15, 1, 26, -s * 0.48);
          for (let j = 0; j < 4; j++)
            box(gold, s * 8, j * 1.4 - 0.95, 7, 2, 1.4, 2.8);
        }
      break;
    }
    case "market":
    case "bench":
    case "yard":
      for (const s of sides)
        for (let i = 0; i < 3; i++) {
          const z = i * 9 - 9;
          box(wood, 11 * s, 0, z, 4, 3, 7);
          for (const t of sides) rod(wood, 11 * s, 2, z + t * 3, 0.25, 7);
          if (scene === "market")
            for (let j = 0; j < 9; j++)
              box(
                j % 2 ? white : c,
                s * 11,
                5,
                z - 3.6 + j * 0.9,
                6,
                0.46,
                0.92,
                s * 0.2,
              );
          for (let j = 0; j < 4; j++)
            at(
              s * 11,
              scene === "yard" ? 2 + j * 2 : 2.55,
              z - 2.5 + j * 1.6,
              scene === "yard" ? 0.9 : 0.42,
            );
        }
      break;
    case "signals":
    case "pulse":
    case "fault":
    case "stomp":
    case "counter": {
      for (const s of sides)
        for (let j = 0; j < 6; j++) {
          const z = -3 * j;
          box(ink, 8.7 * s, 1, z, 0.48, 5.5, 0.47);
          const bulb = k.group(8.7 * s, 3.8, z, 0, () => {
            light(w === "city" ? 0xff218b : 0xff784a, 0, 0, 0, 0.76, 1.1, 0.85);
            light(white, 0, 0.2, 0, 0.8, 0.24, 0.91);
          });
          k.animate((t) => {
            const [, y] = movement(e, t + j * 0.15);
            bulb.scale.setScalar(y < 4 ? 1.1 : 0.3);
          });
        }
      if (scene === "counter")
        for (let j = -8; j <= 8; j++) light(gold, j, -1.79, 0, 0.14, 0.04, 1);
      break;
    }
    case "fall":
    case "sink":
    case "parade":
    case "spiral":
    case "arc":
    case "carriage": {
      for (let j = 0; j < 12; j++) {
        const r = scene === "spiral",
          v = scene === "parade";
        const n = at(
          r ? 11 + 5 * Math.cos(j) : v ? 0 : 8.8 * (j % 2 ? 1 : -1),
          r ? j * 0.92 : 0.42,
          r ? Math.sin(j) * 5 : j * 2 - 12,
          r ? 1.3 : 0.57,
        );
        k.animate((t) => {
          if (v) {
            n.position.x = 11 * wave(t - 0.2 * j, e.period);
            n.position.y = 0.1 + 0.34 * Math.abs(Math.sin(7 * t + j));
          } else if (scene === "sink" || scene === "fall") {
            const fall = Math.max(
              0,
              Math.min(1, ((t / e.period) * 2 - j * 0.1 + 12) % 3),
            );
            n.rotation.x = fall * 1.5;
            n.position.y = 1 - fall * 1.2;
          } else if (scene === "arc")
            n.position.y =
              2 + 6 * Math.sin((pi * j) / 12) + Math.sin(3 * t + j * 0.6);
          else if (scene === "carriage")
            n.position.x = 10 * Math.sin(t + j * 0.1);
        });
      }
      break;
    }
    case "rails":
    case "cable":
    case "windup":
    case "chute":
    case "lift":
    case "orbit": {
      const high = scene !== "rails";
      for (const s of sides) {
        rod(ink, 13 * s, 6, 0, 0.6, 16);
        box(ink, 0, high ? 13 : -1.83, s * 1.5, 32, 0.24, 0.42);
        if (high) light(gold, 0, 12.8, s * 1.5, 31, 0.1, 0.3);
      }
      if (!high) {
        for (let j = -10; j <= 10; j++)
          box(wood, j * 1.54, -1.88, 0, 0.71, 0.13, 4);
        for (const s of sides)
          for (let j = 0; j < 8; j++)
            box(j % 2 ? white : red, s * 9, j * 0.65 - 1, 3, 0.68, 0.65, 0.68);
      }
      if (scene === "windup") {
        const n = k.group(0, 10, 0, 0, () => gear(k, 3, gold));
        k.animate((t) => (n.rotation.z = t * 3));
      } else
        for (let j = 0; j < 4; j++) {
          const n = at(0, high ? 10 : 0.2, 0, 0.78);
          k.animate((t) => {
            n.position.x = ((t * 4 + j * 9) % 36) - 18;
            if (scene === "chute")
              n.position.y = 13 - Math.max(0, 6 - Math.abs(n.position.x)) * 1.3;
            if (scene === "lift") n.position.y = 7 + 4 * wave(t + j, e.period);
          });
        }
      break;
    }
    case "forge":
    case "impact":
    case "mirror":
    case "skid":
    case "wake":
    case "gust":
    case "jam": {
      for (const s of sides) {
        const fluid =
          scene === "wake"
            ? 0x58cdec
            : scene === "forge"
              ? 0xff622a
              : scene === "skid"
                ? 0x493330
                : b;
        for (let i = 0; i < 3; i++)
          box(fluid, (9 + i) * s, -1.8, 0, 0.85, 0.08, 25);
        for (let i = 0; i < 18; i++) {
          const x = (8 + Math.sin(i * 5.6) * 1.7) * s;
          const jet = k.group(x, 0, Math.cos(i * 8) * 10, 0, () =>
            ball(i % 3 ? fluid : white, 0, 0, 0, 0.42, 0.85, 0.42, true),
          );
          k.animate((t) => {
            const h = (t * 0.9 + i * 0.382) % 1;
            jet.position.y = -1.8 + h * (scene === "impact" ? 8 : 4);
            jet.scale.setScalar(1 - h);
          });
        }
        if (scene === "mirror")
          for (let j = 0; j < 3; j++) {
            box(ink, s * 11, 3, j * 7 - 7, 1, 10, 6, s * 0.2);
            light(0x90e7ef, s * 10.4, 3, j * 7 - 7, 0.25, 9, 5, s * 0.2);
          }
      }
      break;
    }
    case "trail":
    case "music":
    case "delivery":
    case "chase":
    case "lanes":
    case "landing":
    case "mat":
    case "seams":
      for (let j = 0; j < 16; j++) {
        const z = j * 2 - 22,
          x = (j % 2 ? 1 : -1) * (5 + Math.sin(j * 0.2));
        const n = at(x, 0.3, z, 0.28);
        k.animate((t) => {
          n.position.y =
            0.2 +
            Math.sin(t * 3 - j * 0.4) * 0.7 +
            (e.motion === "high" ? j * 0.52 : 0);
          n.scale.setScalar(0.16 + 0.13 * (1 + Math.sin(t * 5 - j * 0.55)));
        });
        if (scene === "lanes" || scene === "mat" || scene === "landing")
          box(j % 2 ? b : c, x, -1.8, z, 2, 0.08, 1.34);
      }
      break;
    case "bridge":
    case "climb":
    case "launch":
    case "bank":
    case "bypass":
    case "break":
      for (let j = 0; j < 9; j++) {
        const z = -19 + j * 2;
        for (const s of sides)
          k.part(
            "slab",
            j % 2 ? d : white,
            e.side * 6 + s * 0.75,
            -1.79,
            z,
            1.8,
            0.06,
            0.43,
            0,
            s * 0.48,
            0,
            "lit",
          );
      }
      if (scene === "bridge")
        for (let i = 0; i < 5; i++)
          box(
            w === "party" ? 0x623527 : c,
            -e.side * (i - 1),
            -1.84,
            0,
            1,
            0.12,
            12,
          );
      break;
  }
}
