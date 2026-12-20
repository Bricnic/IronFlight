import type { Kit } from "./kit";
import type { Theme, Frame } from "./tour";

const pi = Math.PI,
  gold = 0xffbf5c,
  ivory = 0xffefd4,
  ink = 0x22263a,
  wood = 0x753e27;
export function gear(k: Kit, r: number, c: number) {
  const { box, ring } = k;
  ring(c, 0, 0, 0, r * 1.8, r * 1.8, false, false);
  ring(gold, 0, 0, -0.2, r * 1.54, r * 1.54, false, true, true);
  k.part("tube", c, 0, 0, 0, 0.54 * r, 1, 0.54 * r, pi / 2);
  for (let i = 0; i < 16; i++) {
    const a = (pi * i) / 8;
    box(c, Math.cos(a) * r, Math.sin(a) * r, 0, r * 0.23, r * 0.21, 0.63, a);
    if (i % 4 === 0) box(c, 0, 0, 0, r * 1.8, 0.14 * r, 0.36, a + pi / 4);
  }
}
export function tree(k: Kit, blossom: boolean, palm = false, snow = false) {
  const { ball, rod } = k;
  k.part("taper", wood, 0, 5, 0, 1.3, 10, 1.3, 0, 0, -0.09, "bark_brown_01");
  if (snow) {
    for (let i = 0; i < 4; i++) {
      const r = 10 - i * 1.7;
      k.part("cone", 0x145249, 0, 6 + i * 2.7, 0, r, 8, r);
      k.part("cone", 0xe2efff, 0, 7.2 + i * 2.7, 0, r * 0.88, 7.2, r * 0.88);
    }
    return;
  }
  for (let j = 0; j < 8; j++) {
    k.group(0, 7 + (j % 3) * 1.3, 0, j * 2.4, () => {
      rod(wood, 2, 1, 0, 0.46, 5, -1.08);
      if (palm) {
        for (let h = 0; h < 4; h++)
          k.part(
            "stone",
            j % 2 ? 0x23a060 : 0x469143,
            1.2 + h * 2.25,
            2.6 - Math.pow(h - 1, 2) * 0.65,
            0,
            3.9,
            0.55,
            3 - h * 0.52,
            0,
            0,
            0.67 - h * 0.57,
          );
        ball(0x8e5120, 1, 1, 0, 1.25);
      } else
        for (let h = 0; h < 4; h++) {
          const bright = blossom
            ? [0xdc6287, 0xff9db9, 0xffcad6, 0xffe3df]
            : [0x26683c, 0x4c993d, 0x8ab949, 0xadd963];
          k.part(
            "stone",
            bright[h],
            3 + h * 0.6,
            1.6 + h * 0.86,
            (h % 2) * 2,
            5 - h * 0.54,
            4 - h * 0.45,
            5 - h * 0.6,
          );
        }
    });
  }
}

export function house(
  k: Kit,
  wall: number,
  roof: number,
  winter = false,
  barn = false,
) {
  const { box, light } = k;
  box(
    wall,
    0,
    5,
    0,
    15,
    10,
    12,
    0,
    barn ? "dock_planks_01" : "castle_stone_01",
  );
  for (const s of [-1, 1]) {
    box(roof, s * 4, 12, 0, 10.6, 1.1, 14, -s * 0.58);
    if (winter) box(ivory, s * 4.2, 12.68, 0, 10.7, 0.61, 14.2, -s * 0.58);
    for (let i = 0; i < 3; i++) {
      const x = s * (3.5 + i * 1.45);
      box(wood, x, 5, -6.1, 0.34, 10, 0.32);
    }
    for (let i = 0; i < 2; i++) {
      box(0x382b34, s * 4.9, 3.4 + i * 4.5, -6.3, 3.4, 3.6, 0.45);
      for (const dx of [-0.68, 0.68])
        for (const dy of [-0.7, 0.7])
          light(
            i ? 0xffca6e : 0xffdf8e,
            s * 4.9 + dx,
            3.4 + i * 4.5 + dy,
            -6.56,
            1.1,
            1.22,
            0.18,
          );
    }
  }
  for (let i = 0; i < 7; i++)
    box(wall, 0, 10 + i * 0.67, 0, 13 - i * 1.93, 0.71, 11.8);
  box(0x54242a, 0, 3, -6.3, 5, 6, 0.6);
  for (const s of [-1, 1]) box(ivory, 0, 3, -6.67, 0.32, 7, 0.28, s * 0.68);
  box(wall, 5, 13, 1, 2, 6, 2);
  if (winter)
    for (let i = -7; i <= 7; i++)
      k.ball(i % 3 ? gold : 0xff4e4b, i, 9, -7, 0.43, 0.43, 0.43, true);
}

export function ridge(k: Kit, color: number, volcanic: boolean, seed: number) {
  for (let j = 0; j < 5; j++) {
    const w = 31 - j * 3,
      h = 7 + (j % 2);
    k.part(
      "taper",
      j % 2 ? color : volcanic ? 0x665061 : 0xf1a369,
      0,
      j * 6.7 + 1,
      0,
      w,
      h,
      24 - j * 2,
      0,
      seed,
      0,
      volcanic ? "dark_rock_02" : "canyon_sand_01",
    );
    if (volcanic)
      k.light(
        0xff7029,
        Math.sin(j + seed) * 3,
        j * 6.6,
        -11 + j * 0.83,
        0.58,
        8,
        0.6,
        j % 2 ? 0.5 : -0.5,
      );
  }
}
export function tower(k: Kit, c: number, trim: number, castle = false) {
  const { rod, box, light } = k;
  k.part("tube", c, 0, 9, 0, 10, 21, 10, 0, 0, 0, "castle_stone_01");
  for (const y of [1, 15, 18]) rod(trim, 0, y, 0, 11, 0.73);
  for (let j = 0; j < 12; j++)
    k.group(0, 0, 0, (j * pi) / 6, () => {
      box(c, 0, 20, 4.65, 1.8, 2, 1.6);
      if (j % 2 === 0) light(gold, 0, 13, 5.03, 0.85, 2.9, 0.16);
    });
  if (castle) {
    k.part("cone", trim, 0, 25, 0, 12, 11, 12);
    rod(gold, 0, 31, 0, 0.21, 6);
    box(trim, 2, 33, 0, 4, 1.9, 0.18);
  }
}
export function hull(k: Kit, ghost = false) {
  const { box, rod, light } = k;
  for (let i = 0; i < 4; i++)
    k.part(
      "taper",
      wood,
      0,
      4 - i * 1.2,
      0,
      16 - i * 2,
      1.9,
      36 - i * 3,
      pi,
      0,
      0,
      "dock_planks_01",
    );
  for (let j = -5; j <= 5; j++)
    for (const s of [-1, 1]) light(gold, s * 7.8, 3.4, j * 2, 0.36, 0.8, 1.28);
  for (const s of [-1, 1]) {
    rod(wood, 0, 15, s * 7, 0.74, 28);
    for (let h = 0; h < 3; h++) {
      box(wood, 0, 12 + h * 7, s * 7, 15 - h * 2, 0.31, 0.46);
      for (let i = -3; i <= 3; i++)
        box(
          ghost ? 0x99dadf : ivory,
          i * (2 - h * 0.28),
          8.9 + h * 7,
          s * 7 + 1.45 * Math.cos(i * 0.5),
          2.24 - h * 0.26,
          6,
          0.22,
        );
    }
    box(0xb72839, 2, 28, s * 7, 4, 1.6, 0.17);
  }
}
export function wheel(k: Kit, r: number, c: number) {
  const { box, ring, light } = k;
  ring(c, 0, 0, 0, r * 2);
  ring(ivory, 0, 0, 0, r * 1.8, r * 1.8, false, true, true);
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    box(ivory, x * 0.5, y * 0.5, 0, r, 0.22, 0.23, a);
    k.part("block", i % 2 ? c : gold, x, y, 0, 3.7, 2.6, 3.1);
    light(0xb3f7ff, x, y + 0.37, -1.54, 2.8, 1.1, 0.21);
  }
}

// The scale is stylized. Classify by the implied weight of the object, not
// the volume of its bounding box (a balloon can be larger than a house).
const models: Record<string, [string, string]> = {
  party: ["Cake", "Cupboard"],
  toys: ["Toy blocks", "Bookshelf"],
  kitchen: ["Plate stack", "Kitchen cupboard"],
  snow: ["House", "House"],
  fields: ["Corn", "Barn"],
  castle: ["House", "Castle tower"],
  crypt: ["Headstone", "Abbey"],
  park: ["Grandstand", "Ferris wheel"],
  plant: ["Storage tanks", "Crane"],
  gorge: ["Pine outcrop", "Mesa"],
  west: ["Saloon", "Mesa"],
  volcano: ["Basalt columns", "Volcano"],
  orbit: ["Solar array", "Space station"],
  jungle: ["Palm", "Temple"],
  desert: ["Pyramid", "Great pyramid"],
  ocean: ["Palm island", "Ship"],
  cloud: ["Cloud", "Balloon cloud"],
  city: ["Building", "Skyscraper"],
  board: ["Server", "Server tower"],
  spring: ["Cherry tree", "Pagoda"],
  reef: ["Coral", "Reef tower"],
  garden: ["Flowers", "Giant flowers"],
  works: ["Gears", "Clock tower"],
};
const lightweight = new Set([
  "Cake",
  "Toy blocks",
  "Plate stack",
  "Corn",
  "Cloud",
  "Balloon cloud",
  "Headstone",
  "Coral",
  "Flowers",
  "Giant flowers",
  "Solar array",
]);

export function placeLandmark(
  k: Kit,
  a: Frame,
  f: Theme,
  seed: number,
  big: boolean,
) {
  const w = f.landscape;
  const label =
    !big && w === "snow" && seed < 0.65 ? "Pine tree" : models[w][big ? 1 : 0];
  const mode = lightweight.has(label) ? "destructible" : "solid";
  k.prop(a, label, mode, () => landmark(k, f, seed, big), big ? 300 : 175);
}

export function landmark(
  k: Kit,
  f: Theme,
  seed: number,
  big: boolean,
  placedY?: number,
) {
  const { rod, box, light, ball, ring } = k;
  const [c, b, d] = f.palette;
  const w = f.landscape;
  const both = [-1, 1];
  if (!["cloud", "gorge", "volcano", "ocean"].includes(w))
    k.part(
      "footprint",
      0x24182a,
      0,
      0.26,
      0,
      big ? 39 : 23,
      big ? 31 : 17,
      1,
      -pi / 2,
      0,
      0,
      "contact",
    );
  if (w === "party") {
    if (!big) {
      for (let i = 0; i < 3; i++) {
        const r = 12 - i * 2.8;
        rod(c, 0, 2 + i * 3, 0, r, 3);
        rod(ivory, 0, 3.56 + i * 3, 0, r + 0.2, 0.54);
        for (let j = 0; j < 16; j++)
          ball(
            j % 2 ? ivory : d,
            r * 0.49 * Math.sin((j * pi) / 8),
            3.37 + i * 3,
            r * 0.49 * Math.cos((j * pi) / 8),
            1.1,
          );
      }
      rod(d, 0, 11, 0, 0.64, 4);
      ball(gold, 0, 13.5, 0, 1, 1.7, 1, true);
    } else {
      box(d, 0, 13, 0, 26, 30, 14);
      box(ivory, 0, 28, 0, 27, 1.6, 15);
      for (const s of both) {
        box(c, s * 6.1, 16, -7.3, 11.6, 21, 1);
        box(gold, 2 * s, 16, -8, 0.65, 5, 0.77);
      }
    }
  } else if (w === "snow" || w === "castle" || w === "fields") {
    if (!big && w === "snow" && seed < 0.65) tree(k, false, false, true);
    else if (!big && w === "castle") house(k, 0xf2cb92, 0x822a27);
    else if (w === "castle") tower(k, 0xb9aea1, c, true);
    else if (w === "fields" && !big) {
      for (let j = 0; j < 7; j++)
        for (let r = 0; r < 3; r++) {
          const x = 1.12 * j,
            z = r * 1.34;
          rod(0x699336, x, 1.6, z, 0.14, 3.3);
          k.part("cone", b, x, 3.61, z, 0.58, 1.36, 0.58);
          for (const s of both)
            box(0x92b82c, x + s * 0.48, 1.7, z, 0.28, 1.6, 0.4, -s * 0.75);
        }
    } else {
      house(
        k,
        w === "fields" ? 0xe63625 : c,
        w === "snow" ? 0x9a132c : ink,
        w === "snow",
        w === "fields",
      );
      if (w === "fields") {
        rod(0x989695, 11, 9, 2, 6, 18);
        ball(0xa92c25, 11, 18, 2, 6, 5, 6);
        for (let i = 1; i < 9; i++) rod(ink, 11, i * 2, 2, 6.23, 0.17);
      }
    }
  } else if (w === "crypt") {
    if (big) {
      house(k, 0x6a7086, ink);
      tower(k, 0x796171, ink, true);
      light(b, 0, 9, -6.5, 1, 5, 0.25);
      light(b, 0, 10, -6.5, 3, 1, 0.25);
    } else {
      box(0x777689, 0, 2.4, 0, 3.5, 4.8, 1);
      ball(0x777689, 0, 4.7, 0, 3.5, 3, 1);
      light(d, 0, 3, -0.55, 0.27, 2, 0.16);
      light(d, 0, 3.5, -0.55, 1.6, 0.32, 0.16);
      for (let j = 0; j < 5; j++) {
        const h = 2 + (j % 3);
        rod(0xeceebf, 2 + j * 0.45, h / 2, j % 2, 0.4, h);
        ball(j % 2 ? b : d, 2 + j * 0.45, h, j % 2, 1.82, 1.35, 1.82, true);
      }
    }
  } else if (w === "toys") {
    if (big) {
      box(0x633d2b, 0, 18, 0, 35, 37, 7);
      for (let j = 0; j < 4; j++) {
        box(0xd6a267, 0, 9 * j, -7, 36, 1, 9);
        for (let i = 0; i < 9; i++)
          box(
            [c, b, d, 0x8bb74a][(i + j) % 4],
            i * 3.55 - 14,
            9 * j + 4,
            -6,
            3.3,
            7 - (i % 3),
            7,
          );
      }
    } else
      for (let i = 0; i < 4; i++) {
        const x = (i % 2) * 1.5;
        k.part("block", [c, b, d, 0x86ad2b][i], x, i * 3 + 1.5, 0, 8, 3, 5);
        for (let j = -1; j <= 1; j++)
          for (const s of both)
            rod(
              [c, b, d, 0x86ad2b][i],
              x + j * 2.3,
              3.26 + i * 3,
              s,
              1.45,
              0.65,
            );
      }
  } else if (w === "park") {
    if (big) {
      for (const s of both) box(ink, s * 6, 13, 0, 1.22, 31, 2, s * 0.45);
      const v = k.group(0, 25, 0, 0, () => wheel(k, 21, c));
      k.animate((t) => (v.rotation.z = t * 0.085));
    } else
      for (let i = 0; i < 5; i++) {
        box(ink, 0, i * 1.5, i * 2, 26, 2, 2);
        for (let j = 0; j < 13; j++)
          ball(
            [b, c, d, ivory][(i + j) % 4],
            j * 2 - 12,
            1.4 + 1.5 * i,
            i * 2,
            1.1,
            1.55,
            1.1,
          );
      }
  } else if (w === "plant") {
    if (big) {
      for (const s of both) box(b, s * 3, 17, 0, 1.4, 35, 2);
      for (let j = 0; j < 8; j++)
        box(b, 0, 2 + j * 4, 0, 0.67, 7.4, 1, j % 2 ? 0.99 : -0.99);
      box(c, 0, 34, 0, 42, 2.7, 3);
      box(b, -9, 31, 0, 5, 5, 4);
      light(d, -9, 31, -2.1, 4, 2, 0.4);
      box(ink, 13, 26, 0, 0.35, 16, 0.4);
      box(b, 13, 18, 0, 7, 5, 5);
    } else {
      for (let i = 0; i < 3; i++) {
        const x = i * 5 - 5,
          h = 10 + 3 * i;
        rod(c, x, h / 2, 0, 4, h);
        for (let j = 0; j < 4; j++)
          rod(j % 2 ? b : ink, x, h - 2 - j * 2, 0, 4.17, 0.92);
        ball(d, x, h, 0, 1, 1, 1, true);
      }
    }
  } else if (["gorge", "west", "volcano"].includes(w)) {
    if (big) ridge(k, c, w === "volcano", seed);
    else if (w === "west") {
      house(k, 0xc77235, wood);
      box(wood, 0, 10, -8, 17, 3, 1);
      for (const s of both) rod(wood, 6 * s, 5, -8, 0.53, 10);
    } else if (w === "gorge") {
      for (let j = 0; j < 5; j++)
        k.part(
          "taper",
          j % 2 ? 0x955642 : 0xc0784a,
          0,
          -9 - j * 18,
          0,
          15 + j * 5,
          18.25,
          16 + j * 5,
          0,
          seed + j * 0.28,
          0,
          "rock_06",
        );
      ball(0x788042, 0, -0.16, 0, 11, 0.76, 10);
      tree(k, false, false, true);
    } else
      for (let i = 0; i < 6; i++) {
        const h = 4 + ((seed * i * 31) % 11);
        k.part(
          "taper",
          0x776477,
          i * 1.9,
          h / 2,
          0,
          2.45,
          h,
          2.45,
          0,
          0,
          0,
          "dark_rock_02",
        );
        light(b, i * 1.9, h * 0.87, 0, 2.3, 0.29, 2.3);
      }
  } else if (w === "orbit") {
    if (big) {
      box(0xa2aaae, 0, 13, 0, 8, 27, 8);
      for (let j = 0; j < 4; j++) light(b, 0, 7 + j * 5, -4.14, 8, 0.34, 0.38);
    }
    const array = k.group(0, big ? 26 : 6, 0, 0, () => {
      for (const s of both) {
        box(0x242976, s * 9, 0, 0, 16, 7, 0.55);
        for (let i = 0; i < 8; i++)
          light(i % 3 ? 0x4c78cc : b, s * (1 + i * 2), 0, -0.33, 0.16, 7, 0.14);
        for (const y of [-3.5, 0, 3.5]) light(b, s * 9, y, 0, 16, 0.11, 0.11);
      }
    });
    k.animate((t) => (array.rotation.x = 0.7 * Math.sin(0.3 * t + seed)));
  } else if (w === "jungle" || w === "desert") {
    if (w === "jungle" && !big) {
      tree(k, false, true);
      return;
    }
    const n = big ? 10 : 5;
    for (let j = 0; j < n; j++) {
      const width = (n - j) * 3;
      box(
        w === "jungle" ? 0x98ab87 : 0xfed792,
        0,
        1.6 * j,
        0,
        width,
        1.75,
        width,
        0,
        f.texture,
      );
      light(
        j % 3 === 0 ? d : b,
        0,
        1.6 * j + 0.72,
        -width / 2,
        width,
        0.17,
        0.18,
      );
    }
    k.part("gem", gold, 0, n * 1.6 + 1, 0, 4, 6, 4, 0, 0, 0, "lit");
    if (big)
      for (const s of both) {
        const x = s * 12;
        box(0xd8b779, x, 10, -12, 3, 23, 3, 0, f.texture);
        k.part("cone", gold, x, 23, -12, 4.4, 5, 4.4);
        for (let j = 0; j < 6; j++)
          light(d, x, 4 + j * 3, -13.6, 1.15, 1.15, 0.23, pi * 0.25);
      }
  } else if (w === "ocean") {
    if (big) hull(k);
    else {
      tree(k, false, true);
      for (let i = 0; i < 4; i++)
        k.part("stone", 0xd99552, i * 2, -1, 0, 7, 5, 8);
    }
  } else if (w === "cloud") {
    for (let i = 0; i < 12; i++)
      ball(
        0xfce8ff,
        9 * Math.sin(i * 2.2),
        4 * Math.cos(i * 1.4),
        8 * Math.cos(i * 2.2),
        14,
        9 + (i % 4),
        14,
      );
    if (big) {
      for (let j = 0; j < 10; j++)
        ball(
          j % 2 ? c : b,
          5 * Math.sin((j * pi) / 5),
          20,
          5 * Math.cos((j * pi) / 5),
          5,
          17,
          5,
        );
      box(wood, 0, 8, 0, 5, 4, 5);
      for (const s of both) box(wood, s * 2.3, 12, 0, 0.25, 8, 0.25);
    }
    const base = big ? 6 + seed * 4 : -11 - seed * 6;
    k.animate(
      (t, n) =>
        (n.position.y =
          (placedY ?? base + Math.sin(seed) * 2) +
          (Math.sin(t + seed) - Math.sin(seed)) * 2),
    );
  } else if (w === "city" || w === "board") {
    const h = (big ? 55 : 16) * (1 + seed * 0.6);
    box(ink, 0, h / 2, 0, 18, h, 17);
    for (const side of both)
      light(side === 1 ? b : d, side * 8.8, h / 2, -8.55, 0.52, h, 0.6);
    for (let j = 0; j < h / 3; j++)
      for (let i = 0; i < 4; i++)
        if ((j + i + Math.floor(seed * 7)) % 4)
          light(
            j % 3 ? b : d,
            i * 4 - 6,
            j * 3 + 1,
            -8.6,
            3,
            j % 4 ? 1 : 2,
            0.25,
          );
    if (w === "city") {
      rod(ink, 0, h + 5, 0, 0.55, 10);
      ball(d, 0, h + 10, 0, 1, 1, 1, true);
    } else
      for (let j = 0; j < 5; j++)
        for (const s of both) box(gold, s * 11, 1, 2 * j - 4, 5, 2, 0.86);
  } else if (w === "spring") {
    if (!big) tree(k, true);
    else
      for (let i = 0; i < 4; i++) {
        const y = i * 6 + 3,
          r = 20 - i * 3;
        box(ivory, 0, y, 0, r * 0.62, 6, r * 0.62);
        for (let j = -2; j <= 2; j++) {
          box(c, j * r * 0.15, y, -r * 0.32, 0.56, 6, 0.6);
          light(gold, j * r * 0.15, y, -r * 0.34, 0.95, 2, 0.65);
        }
        for (const s of both) {
          box(
            0x20283b,
            s * r * 0.25,
            y + 3.55,
            0,
            r * 0.535,
            1.28,
            r + (s > 0 ? 0.08 : 0),
            -s * 0.27,
          );
          box(c, s * r * 0.5, y + 2.4, 0, 1.58, 0.81, r + 0.28, s * 0.7);
        }
      }
  } else if (w === "reef") {
    if (big) {
      tower(k, 0x37b0aa, b, false);
      ball(0x3ae2d1, 0, 20, 0, 14, 10, 14);
    } else
      for (let j = 0; j < 7; j++) {
        const x = j * 1.6 - 5,
          h = 4 + 3 * Math.sin(j * 5) + (j % 3);
        const col = [0xe35787, 0xd38bff, 0xff8750][j % 3];
        rod(col, x, h / 2, 0, 0.8, h);
        ball(d, x, h, 0, 0.96, 0.92, 0.94, true);
        for (const s of both)
          rod(col, x + s * 0.8, h * 0.65, 0, 0.57, 2.5, -s * 0.82);
      }
  } else if (w === "garden") {
    for (let j = 0; j < 4; j++) {
      const x = j * 3,
        h = (big ? 15 : 6) + 4 * Math.sin(j * 8);
      rod(0x398239, x, h / 2, 0, 0.55, h);
      for (const s of both)
        k.part("orb", c, x + 2 * s, h * 0.55, 0, 5, 1.85, 1.9, 0, 0, s * 0.5);
      for (let i = 0; i < 7; i++) {
        const a = (i * 2 * pi) / 7;
        k.part(
          "orb",
          j % 2 ? d : ivory,
          x + 2 * Math.cos(a),
          h + 2 * Math.sin(a),
          0,
          4.3,
          1.84,
          1.8,
          0,
          0,
          a,
        );
      }
      ball(b, x, h, -1, 3.1);
    }
  } else if (w === "works") {
    const r = big ? 10 : 5;
    for (const s of both) {
      const g = k.group(s * r, r, 0, 0, () =>
        gear(k, r, s === 1 ? b : 0xc6592e),
      );
      k.animate((t) => (g.rotation.z = s * t * 0.32));
    }
    for (const s of both) box(c, s * r, r, 2, 2, r * 2, 3);
    if (big) {
      rod(c, 0, 15, 4, 6, 30);
      ball(gold, 0, 29, 4, 5);
      ring(d, 0, 26, 1, 14);
      for (let j = 0; j < 12; j++)
        light(
          b,
          6 * Math.cos((j * pi) / 6),
          26 + 6 * Math.sin((j * pi) / 6),
          1,
          1,
          0.45,
          0.4,
          (j * pi) / 6,
        );
      const hand = k.group(0, 26, 0.6, 0, () =>
        box(ivory, 0, 3, 0, 0.36, 6, 0.31),
      );
      k.animate((t) => (hand.rotation.z = -t));
    }
  } else if (w === "kitchen") {
    if (big) {
      box(b, 0, 17, 0, 38, 36, 14);
      for (const s of both) {
        box(c, s * 9.2, 16, -7.4, 18, 31, 1);
        box(ink, s * 2.73, 16, -8.41, 1, 6, 0.77);
      }
      box(wood, 0, 35, 0, 40, 2, 18);
    } else {
      for (let j = 0; j < 7; j++) {
        rod(j % 2 ? ivory : d, 0, j * 0.75, 0, 12, 0.72);
        rod(ivory, 0, j * 0.75 + 0.32, 0, 12.56, 0.25);
      }
      for (let j = 0; j < 3; j++) {
        ball(0xe43e26, j * 4 - 4, 6, 0, 4.56, 4, 4.56);
        rod(0x659335, j * 4 - 4, 8, 0, 0.61, 1.5);
      }
    }
  }
}
