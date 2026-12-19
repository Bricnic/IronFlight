import { Kit } from "./kit";
import { offset, type Tour, type Frame } from "./tour";
import type { CustomSolid } from "../custom-level";
const white = 0xfff4d4,
  dark = 0x26314c,
  gold = 0xffb641,
  wood = 0x905637,
  pi = Math.PI;

function inflatable(k: Kit, s: CustomSolid) {
  const cross = s.w > s.d,
    span = Math.max(s.w, s.d),
    height = s.h / 9;
  k.at({ ...s, yaw: cross ? pi / 2 : 0 }, () => {
    for (let j = -4; j <= 4; j++) {
      k.part("block", s.color, 0, j * height, 0, 4.2, height, span);
      k.part("tube", s.color, 0, j * height, 0, 5.4, span, 5.4, pi / 2);
      for (const side of [-1, 1])
        for (let n = -span / 2; n < span / 2; n += 4)
          k.box(white, side * 2.26, j * height + 1.56, n, 0.13, 0.17, 2.7);
    }
  });
}

export function habitat(
  k: Kit,
  t: Tour,
  solids: CustomSolid[],
  rand: () => number,
) {
  const { box, ball, light, rod, ring } = k;
  const {
    landscape: w,
    palette: [c, b, d],
  } = t.theme;
  const p = t.path;
  const sides = [-1, 1];
  const place = (at: Frame, fn: () => void, range = 180) => k.at(at, fn, range);
  if (t.scene === "seams")
    for (const s of solids) {
      if (s.kind === "barrier") inflatable(k, s);
      if (s.kind === "ground" && s.w < 42 && s.d < 100)
        place({ ...s, yaw: s.yaw ?? 0 }, () => {
          for (const side of sides)
            for (let z = 1; z < s.d; z += 3)
              box(
                white,
                side * (s.w / 2 - 0.5),
                s.h / 2 + 0.04,
                z - s.d / 2,
                0.33,
                0.13,
                1.76,
              );
        });
    }
  if (t.room) {
    const {floor,minX,maxX,minZ,maxZ}=t.room;
    for (const s of sides)
      for (const axis of [0, 1]) {
        const start = axis ? minX : minZ,
          end = axis ? maxX : maxZ;
        for (let j = start; j < end; j += 48)
          place(
            {
              x: axis ? j + 24 : s < 0 ? minX : maxX,
              z: axis ? (s < 0 ? minZ : maxZ) : j + 24,
              y: floor,
              yaw: axis ? (s > 0 ? 0 : pi) : s > 0 ? pi / 2 : -pi / 2,
            },
            () => {
              box(w === "toys" ? 0xd6dcd9 : 0xffd5ac, 0, 30, 0, 48.1, 100, 2);
              for (const h of [1, 7, 52, 73]) box(wood, 0, h, -1, 48, 2, 3);
              if (Math.floor(j / 48) % 3) {
                box(0x91dbff, 0, 32, -1.27, 37, 33, 1);
                for (const x of [-18, 0, 18])
                  box(white, x, 32, -2.2, 1.5, 34, 2);
                for (const y of [15, 32, 48])
                  box(white, 0, y, -2.2, 38, 1.55, 2);
              } else
                for (let r = 0; r < 8; r++)
                  for (let i = 0; i < 6; i++)
                    box(
                      i % 2 === r % 2 ? white : b,
                      i * 8 - 20,
                      11 + r * 5,
                      -1.3,
                      7.75,
                      4.75,
                      0.9,
                    );
            },
            330,
          );
      }
  }
  const start = p[Math.min(14, p.length - 1)];
  if (w === "orbit") {
    const centre = offset(start, 53, 77, 66);
    place(
      centre,
      () => {
        ball(0x8c579b, 0, 0, 0, 68);
        for (let j = 0; j < 9; j++)
          ring(
            j % 3 ? gold : b,
            0,
            0,
            0,
            87 + 3 * j,
            87 + j * 3,
            true,
            true,
            true,
          );
        for (let j = 0; j < 14; j++) {
          const y = j * 4 - 26;
          rod(
            j % 3 ? 0xdd7664 : 0xbb5d87,
            0,
            y,
            0,
            Math.sqrt(34 ** 2 - y * y) * 2 + 1.4,
            2.1,
          );
        }
        k.animate(
          (time, node) =>
            (node.rotation.z = 0.24 + 0.09 * Math.sin(time * 0.16)),
        );
      },
      400,
    );
  }
  if (w === "garden")
    for (let i = 0; i < p.length; i += 6) {
      const s = i % 4 ? -1 : 1;
      k.prop(offset(p[i], s * 19, -2), "Leaf", "destructible", () => {
        rod(0x486a29, 0, 11, 0, 0.93, 27, s * 0.48);
        k.part(
          "orb",
          i % 3 ? 0x76b92f : 0xacc834,
          -s * 10,
          23,
          0,
          29,
          1.4,
          10,
          0,
          i,
          s * 0.21,
        );
        for (let j = 0; j < 6; j++)
          ball(0xadfcff, -s * 10 + j, 22, j % 3, 0.9, 0.98, 0.9, true);
      });
    }
  const drift = [
    "reef",
    "spring",
    "snow",
    "crypt",
    "volcano",
    "garden",
    "desert",
    "west",
    "gorge",
    "jungle",
    "cloud",
  ].includes(w);
  const stride = Math.max(3, Math.ceil(p.length / 40));
  for (let i = 0; i < p.length; i += stride) {
    const a = p[i];
    if (drift)
      place(
        a,
        () => {
          const color =
            w === "reef"
              ? 0xabfcff
              : w === "spring"
                ? 0xff87b6
                : w === "volcano"
                  ? gold
                  : w === "crypt"
                    ? d
                    : white;
          const node = k.group(0, 0, 0, 0, () => {
            for (let j = 0; j < 24; j++) {
              const x = rand() * 34 - 17,
                y = rand() * 14,
                z = rand() * 21 - 10;
              if (w === "reef")
                ring(
                  color,
                  x,
                  y,
                  z,
                  0.24 + rand() * 0.51,
                  0.48,
                  false,
                  true,
                  true,
                );
              else
                k.part(
                  "gem",
                  color,
                  x,
                  y,
                  z,
                  0.09 + rand() * 0.24,
                  0.37,
                  0.11,
                  0,
                  0,
                  j,
                  "lit",
                );
            }
          });
          k.animate((time) => {
            node.position.y = 2 * Math.sin(time + i);
            node.position.x = 3 * Math.cos(time * 0.7 + i);
          });
        },
        83,
      );
    for (const s of sides) {
      const r = rand();
      const at = offset(a, (w === "city" ? 25 : 12.8) * s, -1.94);
      const end = p[i + stride];
      if (
        end &&
        Math.abs(end.y - a.y) > 2.5 &&
        ["plant", "works", "west", "fields", "spring"].includes(w)
      )
        continue;
      const bend = end ? Math.abs(Math.sin(end.yaw - a.yaw)) : 0;
      if (
        bend > 0.35 &&
        [
          "plant",
          "works",
          "west",
          "fields",
          "spring",
          "jungle",
          "castle",
          "desert",
        ].includes(w)
      )
        continue;
      if (p.some((u) => Math.hypot(u.x - at.x, u.z - at.z) < 8)) continue;
      // A moving prop is independent of the track beneath it. Breaking
      // cargo must leave the rails intact.
      const freight = w === "plant" || w === "works";
      const traffic = w === "board" || w === "city";
      if (freight || w === "west") k.at(at, () => {
        for (const x of [-1.5, 1.5])
          box(w === "west" ? dark : b, x, 0.3, 0, 0.26, 0.28, 21);
        for (let j = -5; j < 6; j++)
          box(w === "west" ? wood : c, 0, 0.2, j * 2, 4.2, 0.19, 0.7);
      }, 140);
      const h = w === "city" ? 1.3 : 0.24;
      if (traffic) k.at(at, () => {
        box(dark, 0, h, 0, 4, 0.36, 21);
        for (const x of [-1.8, 1.8]) light(b, x, h + 0.25, 0, 0.11, 0.1, 21);
      }, 140);
      const wall = ["castle", "desert", "jungle"].includes(w);
      k.prop(at, freight ? "Freight" : traffic ? "Car" : wall ? "Stone wall" :
        w === "cloud" ? "Cloud" : "Channel",
        freight || traffic ? "destructible" : wall ? "solid" : "intangible",
        () => {
          if (freight) {
            const n = k.group(0, 0, 0, 0, () => {
              box(0x484652, 0, 1.17, 0, 2.5, 2.2, 3);
              for (const x of [-0.83, 0.83])
                box(gold, x, 1.17, 0, 0.22, 2.4, 3.1);
            });
            k.animate(
              (time) => (n.position.z = (((time * 3 + i) % 21) - 10) * s),
            );
          } else if (traffic) {
            const n = k.group(0, h + 1, 0, 0, () => {
              box(i % 3 ? c : d, 0, 0, 0, 2.1, 1.55, 4.2);
              for (const x of [-0.75, 0.75])
                light(white, x, 0, -2.16, 0.45, 0.42, 0.26);
            });
            k.animate(
              (time) => (n.position.z = (((time * 13 + i) % 21) - 10) * s),
            );
          } else if (w === "fields" || w === "spring") {
            box(0x26697a, 0, 0.08, 0, 2.8, 0.1, 21);
            for (const x of [-1.54, 1.54])
              box(w === "spring" ? 0x76777b : wood, x, 0.19, 0, 0.36, 0.37, 21);
            for (let j = 0; j < 9; j++)
              light(
                0x88eedf,
                Math.sin(j) * 0.93,
                0.15,
                j * 2 - 9,
                0.43,
                0.04,
                1.6,
              );
          } else if (w === "castle" || w === "desert" || w === "jungle") {
            for (let j = -2; j <= 2; j++) {
              const h = 1 + ((((j + i) % 4) + 4) % 4);
              box(
                w === "desert" ? 0xffbe76 : 0xb6b5a8,
                0,
                h * 0.5,
                j * 4,
                2,
                h,
                3.92,
                0,
                floorTexture(w),
              );
              light(j % 2 ? b : d, -s * 1.03, h * 0.55, j * 4, 0.11, 0.19, 2.7);
            }
          } else if (w === "cloud") {
            for (let j = 0; j < 6; j++)
              ball(
                0xd4c7ff,
                s * j * 3,
                -6 + Math.sin(j) * 2,
                j * 3 - 9,
                15,
                7,
                15,
              );
          } else if (w === "gorge" || w === "volcano") {
            if (i % 2)
              for (let j = 0; j < 6; j++) {
                light(
                  w === "gorge" ? 0x7bdfff : j % 2 ? 0xfc7127 : 0xffc533,
                  s * 9,
                  -4,
                  j,
                  1,
                  13 + r * 8,
                  0.99,
                );
                ball(w === "gorge" ? white : gold, s * 9, -6, j, 2, 2, 2, true);
              }
          } else if (w === "ocean" || w === "reef") {
            for (let j = 0; j < 4; j++)
              ring(
                w === "reef" ? 0x96e6f0 : white,
                s * 4,
                r * 0.2 + 0.1,
                j * 3,
                2 + j,
                2 + j,
                true,
                true,
                true,
              );
          }
        },
        140,
      );
    }
  }
}
function floorTexture(w: string) {
  return w === "desert"
    ? "canyon_sand_01"
    : w === "castle"
      ? "castle_stone_01"
      : "temple_stone_01";
}
