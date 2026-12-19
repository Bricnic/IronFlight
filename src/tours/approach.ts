import { type Kit } from "./kit";
import { type Tour, offset, wave } from "./tour";
import { prop } from "./actors";

const wood = 0x774022;
const ink = 0x202337,
  white = 0xffeed3,
  gold = 0xfbb63c,
  pi = Math.PI;
const sides = [-1, 1];

/** A large model beside the route shows which moving object to watch for.
 * Each site is anchored to the route, rather than a global heading. */
export function approach(k: Kit, t: Tour) {
  const { light, rod, box, ball, ring } = k;
  const [c, b, d] = t.theme.palette,
    w = t.theme.landscape;
  const p = t.path;
  if (w === "gorge") {
    for (let i = 4; i < p.length; i += 6) {
      const s = i % 4 === 0 ? 1 : -1;
      const a = offset(p[i], s * 31, -3);
      if (p.some((u) => Math.hypot(u.x - a.x, u.z - a.z) < 22)) continue;
      k.at(a, () => {
        for (let j = 0; j < 8; j++) {
          const width = 20 + 3 * Math.sin(j * 2 + i);
          k.part(
            "taper",
            j % 2 ? 0xb66b4a : 0xf8b773,
            0,
            j * 4 - 14,
            0,
            width,
            4.4,
            31,
            0,
            i * 0.2,
            0,
            t.theme.texture,
          );
        }
        for (let j = 0; j < 6; j++) {
          const x = -s * (11 + j * 0.45);
          k.light(j % 2 ? 0x6ee6ec : 0xaeedff, x, -1, j, 1, 29, 1.4);
          const foam = k.group(x, 0, j, 0, () =>
            k.ball(0xdfffff, 0, 0, 0, 1.45, 1.5, 1.37),
          );
          k.animate(
            (time) => (foam.position.y = 12 - ((time * 11 + j * 4) % 27)),
          );
        }
      });
    }
  }
  const focus = t.events.find((e) => e.scene)!;
  const model = () => prop(k, focus.asset, c, b, d);
  const indoor = w === "toys" || w === "kitchen" || w === "party";
  const tiny = t.title === "Torch trail" || t.title === "Stitched landings";
  let count = 0;
  for (
    let i = 4;
    i < p.length - 2;
    i += Math.max(8, Math.round(p.length / 8))
  ) {
    const a = p[i],
      s = (count % 2 ? 1 : -1) * focus.side;
    count++;
    const at = offset(a, s * (tiny ? 13 : 18), -1.92);
    if (p.some((b) => Math.hypot(b.x - at.x, b.z - at.z) < (tiny ? 9 : 13)))
      continue;
    at.yaw += (s * pi) / 2;
    const size = tiny ? 1 : 1.8;
    const n = count;
    k.at(
      at,
      () => {
        const base = indoor
          ? 0xb64434
          : w === "snow"
            ? 0xcadfeb
            : w === "gorge"
              ? 0xa3552c
              : c;
        const wide = tiny ? 6 : 10;
        rod(ink, 0, 0.13, 0, wide, 0.48);
        rod(base, 0, 1.1, 0, wide * 0.93, 1.86);
        for (let j = 0; j < 2; j++)
          ring(
            j === 1 ? d : b,
            0,
            0.76 + j * 1.13,
            0,
            wide * 0.98,
            wide,
            true,
            true,
            true,
          );
        for (let j = 0; j < 12; j++)
          box(
            b,
            Math.cos((pi * j) / 6) * wide * 0.472,
            1.3,
            Math.sin((pi * j) / 6) * wide * 0.472,
            0.34,
            0.79,
            0.35,
          );
        const moving = k.group(0, 2 + size * 1.8, 0, -0.43, model, size);
        const halo = k.group(0, 2 + size * 1.8, 2, 0, () => {
          for (let j = 0; j < 12; j++) {
            const r = (pi * j) / 6;
            light(
              j % 3 ? b : gold,
              Math.sin(r) * size * 3,
              Math.cos(r) * size * 3,
              0,
              0.14,
              size * 0.86,
              0.14,
              -r,
            );
          }
        });
        k.animate((time) => {
          const phase = wave(time, focus.period);
          moving.rotation.y = -0.55 + phase * 0.45;
          moving.position.y = 2 + size * (1.91 + 0.34 * phase);
          halo.rotation.z = time * 0.6;
          if (focus.time !== undefined)
            halo.scale.setScalar(1 + 0.11 * Math.sin(8 * time));
        });
        if (w === "park" || w === "plant" || w === "toys") {
          for (const u of sides) {
            rod(ink, u * 6, 7, 0, 0.39, 14);
            for (let j = 0; j < 4; j++)
              light(
                j % 2 ? gold : white,
                u * 6,
                12 + j * 0.64,
                0,
                1.3,
                0.42,
                0.74,
              );
          }
        }
        if (w === "snow" || w === "spring" || w === "party") {
          for (let j = 0; j <= 12; j++) {
            const y = 13 + Math.pow((j - 6) / 4, 2);
            box(ink, j - 6, y, 0, 1.1, 0.08, 0.19, (j - 6) * 0.12);
            ball(j % 2 ? gold : d, j - 6, y - 0.53, 0, 0.49, 0.73, 0.49, true);
          }
          for (const u of sides) rod(ink, u * 6, 7, 0, 0.26, 16);
        }
        if (w === "gorge" || w === "volcano") {
          for (let j = 0; j < 4; j++)
            k.part(
              "stone",
              base,
              Math.sin(j + n) * 3,
              -4 - j * 5,
              0,
              13 + j * 3,
              12,
              15 + j * 4,
              0,
              j,
              0,
              t.theme.texture,
            );
        }
      },
      140,
    );
  }
  if (tiny) return;
  for (
    let i = 2;
    i < p.length - 2;
    i += Math.max(5, Math.ceil(p.length / 30))
  ) {
    const a = p[i];
    for (const s of sides) {
      const at = offset(a, 10 * s, -1.9);
      if (p.some((b) => Math.hypot(b.x - at.x, b.z - at.z) < 7.4)) continue;
      k.at(
        at,
        () => {
          if (w === "snow") {
            const x = s * 3;
            ball(0xf0faff, x, 0.4, 0, 6, 2, 10);
            for (let j = 0; j < 3; j++)
              ball(0xeaebf2, x, 1.4 + j * 1.23, 0, 2.6 - 0.43 * j);
            rod(0xc32628, x, 3, 0, 1.93, 0.35);
            rod(ink, x, 4.62, 0, 1.74, 0.3);
            rod(ink, x, 5.15, 0, 1.26, 1);
            for (const h of sides) ball(ink, x - h * 0.33, 4, -0.78, 0.17);
            k.part("cone", 0xff772c, x, 3.72, -1, 0.41, 1, 0.4, -pi / 2);
          } else if (w === "gorge") {
            for (let j = 0; j < 6; j++)
              box(
                0xe9b888,
                s * 6,
                -j * 3 - 1,
                0,
                10 + j * 0.43,
                2.96,
                28,
                0,
                t.theme.texture,
              );
            for (let j = -2; j <= 2; j++)
              light(j % 2 ? 0x69e3ef : 0xe5f7ff, s, -8, j, 1, 16, 1.17);
          } else if (w === "plant") {
            for (let j = -2; j <= 2; j++)
              box(ink, s * 2, 0.45, j * 2, 1.5, 1, 1.98);
            for (let j = 0; j < 12; j++)
              box(
                j % 2 ? ink : gold,
                s * 2,
                1.04,
                j * 0.8 - 4.5,
                1.6,
                0.15,
                0.8,
              );
          } else if (w === "party" || w === "kitchen") {
            const plate = 0xfffadc;
            rod(plate, s * 2, 0.22, 0, 5.6, 0.38);
            ring(b, s * 2, 0.43, 0, 4.8, 4.8, true);
            for (let j = 0; j < 3; j++) {
              rod(0xb56333, s * 2, 0.73 + j * 0.62, 0, 3.8, 0.6);
              rod(j % 2 ? d : c, s * 2, 0.97 + j * 0.62, 0, 3.92, 0.27);
            }
            ball(white, s * 2, 2.54, 0, 2.7, 1.32, 2.7);
            ball(0xe32447, s * 2, 3.22, 0, 1.08);
          } else if (w === "park") {
            for (let j = 0; j < 4; j++)
              ring(j % 2 ? b : d, s * 3, 4, j * 4, 8, 8);
          } else if (w === "fields") {
            box(wood, s * 2, 0.94, 0, 4, 1.86, 4);
            for (let j = 0; j < 3; j++)
              box(
                gold,
                s * 2,
                2 + j * 0.45,
                0,
                4 - j * 0.35,
                0.46,
                4 - j * 0.25,
              );
          } else if (w === "spring") {
            for (let j = -2; j <= 2; j++)
              rod(
                0x738944,
                s * (4 + 0.6 * Math.sin(j)),
                4,
                j,
                0.38,
                9 + Math.cos(j * 3),
                0.09 * j,
              );
          }
        },
        113,
      );
    }
  }
}
