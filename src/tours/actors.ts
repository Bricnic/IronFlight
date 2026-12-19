import { backdrop } from "./backdrop";
import type { Kit } from "./kit";
import { gear, wheel } from "./scenery";
import {
  movement,
  impactAge,
  isRisk,
  offset,
  type Encounter,
  type Theme,
} from "./tour";

const gold = 0xffc24d,
  ivory = 0xfff8d5,
  red = 0xe83924,
  iron = 0x273043,
  wood = 0x944525,
  pi = Math.PI;
export function prop(k: Kit, a: string, c: number, b: number, d: number) {
  const is = (words: string) => words.split(" ").includes(a);
  const { ball, box, light, rod, ring } = k;
  const both = [-1, 1];
  if (a === "candle") {
    rod(0xff6388, 0, -0.45, 0, 2.25, 4.45);
    for (let j = 0; j < 4; j++) rod(ivory, 0, -2 + j * 1.02, 0, 2.31, 0.46);
    rod(iron, 0, 2.05, 0, 0.14, 0.77);
    ball(gold, 0, 2.78, 0, 0.88, 1.5, 0.88, true);
    ball(ivory, 0, 2.52, -0.27, 0.57, 0.84, 0.51, true);
  } else if (is("cloud clam paw boot blanket bale toast slice")) {
    if (a === "cloud" || a === "paw") {
      for (let i = 0; i < 5; i++)
        ball(
          a === "paw" ? gold : ivory,
          (i - 2) * 1.3,
          (i % 2) * 0.7,
          0,
          2.8,
          3.6 - (i % 2),
          2.8,
        );
      if (a === "paw")
        for (let j = -1; j <= 1; j++)
          k.part("cone", ivory, j * 1.3, -1, -1.5, 0.93, 2, 0.93, -pi / 2);
    } else if (a === "clam") {
      for (const s of both)
        for (let j = -3; j <= 3; j++)
          ball(
            0xff8a98,
            j * 0.7,
            s * (0.7 + j * j * 0.03),
            0.1 * j * j,
            1.28,
            0.85,
            4.7,
          );
      ball(0xe1feff, 0, 0, -1.4, 1.6, 1.6, 1.6, true);
    } else if (a === "boot") {
      k.part("block", iron, 0, -0.42, 0, 3, 1.7, 5);
      rod(red, 0, 1.5, 1, 3, 4);
      rod(gold, 0, 2.85, 1, 3.14, 0.4);
    } else {
      k.part("block", wood, 0, 0, 0, 4.5, 3.5, 1.25);
      k.part("block", gold, 0, 0, 0, 4, 3, 1.32);
      for (const s of both) ball(gold, s * 0.89, 1.45, 0, 2.84, 1.62, 1.4);
      box(ivory, 0, 0.4, -0.76, 1.3, 0.74, 0.2, 0.4);
    }
  } else if (is("anchor weight pendulum pan sling horn faucet")) {
    rod(iron, 0, 1, 0, 0.56, 4.7);
    ring(gold, 0, 3.1, 0, 1.5);
    if (a === "anchor") {
      for (const s of both) {
        rod(iron, s * 1.35, -0.82, 0, 0.6, 3.3, -s * 1.04);
        k.part("cone", iron, s * 2.75, 0.45, 0, 1.6, 2, 1.6);
      }
    } else if (a === "pan" || a === "weight" || a === "pendulum") {
      ball(iron, 0, -0.38, 0, 4.4, 4.4, 1.54);
      ring(gold, 0, -0.38, -0.51, 4.18);
      ball(a === "pan" ? red : gold, 0, -0.38, -0.73, 2.17, 2.17, 0.57);
    } else if (a === "horn") k.part("cone", gold, 0, 0, 0, 3.5, 4, 3.5, pi / 2);
    else {
      rod(iron, 1.1, 2.5, 0, 0.65, 2.8, pi / 2);
      rod(d, 2.3, -0.5, 0, 0.45, 5.6);
    }
  } else if (is("timber barrel bar hay keys mail")) {
    if (a === "keys")
      for (let i = -3; i <= 3; i++) {
        box(ivory, i, 0, 0, 0.97, 0.7, 4);
        if (i % 3) box(iron, i + 0.48, 0.44, 0.72, 0.65, 0.3, 2.2);
      }
    else if (a === "mail") {
      k.part("block", d, 0, 0, 0, 3, 3.48, 4);
      box(iron, 0, 0.56, -2, 2.4, 0.5, 0.2);
      rod(ivory, 1.6, 1.5, 0, 0.16, 3);
      box(red, 1.6, 2.9, 0.62, 0.21, 1, 1.4);
    } else
      for (let i = -2; i <= 2; i++)
        for (let j = -1; j <= 1; j++)
          k.part(
            "block",
            a === "bar" ? 0x652b19 : a === "hay" ? gold : wood,
            i * 1.1,
            j * 1.1,
            0,
            1.09,
            1.09,
            2.6,
          );
  } else if (is("barn stall coral chest mirror rack")) {
    if (a === "coral")
      for (let i = -3; i <= 3; i++) {
        rod(i % 2 ? red : b, i * 0.69, 0, 0, 0.46, 3 + (i % 2), i * -0.17);
        ball(0xfec2cd, i * 0.85, 1.47 + (i % 2) * 0.5, 0, 0.56);
      }
    else {
      box(a === "mirror" ? 0xa5ecff : wood, 0, 0, 0, 5, 3, 2);
      for (const s of both) box(gold, s * 2, 0, 0, 0.33, 3.19, 2.21);
      if (a === "chest") {
        ball(wood, 0, 1.42, 0, 5.1, 1.66, 2.15);
        box(gold, 0, 0.46, -1.16, 1, 0.84, 0.32);
      } else
        for (let j = 0; j < 7; j++)
          box(j % 2 ? ivory : red, j * 0.8 - 2.4, 1.86, 0, 0.78, 0.44, 3.5);
    }
  } else if (is("gear key wheel mill hand flower")) {
    if (a === "wheel") wheel(k, 3.7, c);
    else if (a === "gear" || a === "key") gear(k, 2.5, gold);
    else {
      const count = a === "flower" ? 8 : a === "mill" ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const t = (2 * pi * i) / count;
        k.part(
          "block",
          i % 2 ? b : c,
          2.4 * Math.cos(t),
          2.4 * Math.sin(t),
          0,
          5,
          a === "hand" ? 0.55 : 1.55,
          0.61,
          0,
          0,
          t,
        );
      }
      ball(gold, 0, 0, 0, 2.14);
    }
  } else if (
    is(
      "candle lamp torch bell light buoy barrel drum core furnace silo vent spring piston screw",
    )
  ) {
    const tall = a === "candle" || a === "silo",
      r = tall ? 1.15 : 2;
    rod(a === "torch" ? wood : c, 0, 0, 0, r, tall ? 6 : 3.2);
    for (const y of [-1.5, -1, 1, 1.5]) rod(gold, 0, y, 0, r + 0.19, 0.19);
    if (a === "bell") k.part("taper", gold, 0, 0, 0, 3.6, 3, 3.6);
    if (is("screw spring piston"))
      for (let i = 0; i < 6; i++)
        rod(iron, 0, -1.5 + i * 0.52, 0, 2.65, 0.24, 0.15);
    else {
      ball(0xffab27, 0, tall ? 3.44 : 1.91, 0, 1, 1.8, 1, true);
      light(ivory, 0, 0, -r * 0.5, 0.68, 1.42, 0.25);
    }
  } else if (is("train cart sled tractor bumper toycar boat chair shuttle")) {
    const train = a === "train",
      boat = a === "boat" || a === "sled";
    k.part("block", c, 0, -0.48, 0, train ? 9 : 5, 1.6, 3.6);
    box(iron, 0, 0.74, 0, 3.22, 1.9, 3.1);
    light(0x97eaff, 0, 0.83, -1.56, 2.85, 1.23, 0.2);
    if (train) {
      rod(iron, -2.93, 1, 0, 1.15, 3);
      rod(gold, -2.93, 2.5, 0, 1.44, 0.3);
      box(red, 0, 2, 0, 4, 0.26, 4);
    }
    if (a === "chair") rod(iron, 0, 5, 0, 0.26, 8);
    for (const x of both)
      for (const z of both) {
        if (boat) box(gold, 0, -1.55, z * 1.5, 6, 0.32, 0.3);
        else {
          k.part(
            "tube",
            iron,
            x * 1.64,
            -1.12,
            z * 1.8,
            1.69,
            0.66,
            1.69,
            pi / 2,
          );
          ball(gold, x * 1.64, -1.12, z * 2.15, 0.85);
        }
      }
  } else if (
    is(
      "beetle spider ant bee mantis bug moth butterfly worm eel shark whale fish shoal dino dragon spirit jackal sphinx idol skull grave snow pumpkin",
    )
  ) {
    const fly = is("bee dragon moth"),
      swim = is("eel shark whale fish shoal"),
      bug = is("beetle spider ant mantis worm");
    const skin =
      a === "spirit" || a === "snow" || a === "skull"
        ? ivory
        : a === "pumpkin"
          ? 0xff6808
          : swim
            ? 0x3787ad
            : bug
              ? 0x873547
              : a === "dragon"
                ? red
                : b;
    const r = swim || fly ? 1.4 : 1;
    ball(skin, 0, 0, 0, 3.3 * r, 3.43 * r, 4.55 * r);
    ball(ivory, 0, -0.52, -1.51 * r, 2.96 * r, 1.74, 2.18);
    for (const s of both) {
      ball(iron, s * 0.77 * r, 0.5, -2.12 * r, 0.86, 0.94, 0.6);
      ball(ivory, s * 0.77 * r + 0.1, 0.64, -2.4 * r, 0.26, 0.23, 0.2, true);
      if (bug || a === "bee") {
        for (let i = 0; i < 3; i++) {
          rod(iron, s * 1.9, 0, i * 1.17 - 1, 0.3, 2.3, -s * 1.05);
          rod(iron, s * 3, -0.46, i * 1.17 - 1, 0.25, 2.37, s * 0.32);
        }
      }
      if (fly || swim) {
        const fin = k.group(s * 1.2, 0.2, 0, 0, () => {
          k.part(
            "orb",
            fly ? ivory : skin,
            s * 1.8,
            0,
            0,
            fly ? 6 : 3,
            0.48,
            2.4,
          );
        });
        k.animate(
          (t) =>
            (fin.rotation.z =
              s * (fly ? 0.74 : 0.25) * Math.sin(t * (fly ? 7 : 3))),
        );
      }
      if (is("dragon dino jackal mantis"))
        k.part("cone", gold, s * 1.1, 1.94, 0, 0.8, 1.74, 0.87);
      for (let j = 0; j < 3; j++)
        k.part(
          "cone",
          iron,
          s * (j * 0.34 + 0.08),
          -0.26,
          -2.51 * r,
          0.24,
          0.49,
          0.25,
          pi,
        );
    }
    if (a === "pumpkin") rod(0x497e2f, 0, 1.81, 0, 0.36, 0.91);
    if (is("shark whale")) k.part("cone", skin, 0, 2.6, 1, 2.32, 2.72, 1.52);
    if (a === "shoal")
      for (let i = 0; i < 16; i++)
        ball(
          i % 2 ? gold : d,
          6 * Math.sin(i * 4),
          2 * Math.cos(i),
          i * 0.28,
          1,
          0.52,
          0.54,
        );
  } else if (
    is(
      "web window airlock arch tube hoop loop ring face dial sun planet wheel rainbow",
    )
  ) {
    for (let i = 0; i < 3; i++) ring([b, d, gold][i], 0, 0, 0, 7 + i * 0.67);
    if (a === "web" || a === "face" || a === "dial")
      for (let j = 0; j < 8; j++)
        box(ivory, 0, 0, 0, 7, 0.07, 0.16, (j * pi) / 8);
    if (a === "sun" || a === "planet") ball(gold, 0, 0, 0, 3.3, 3.3, 3.3, true);
  } else if (
    is(
      "bolt plume fire flame steam ember spray wake swarm pour wind spark vortex bubble wave lava foam glitch",
    )
  ) {
    for (let j = 0; j < 14; j++) {
      const x = Math.sin(j * 5) * 1.78,
        y = (j % 5) - 2;
      const col = is("fire flame plume ember lava pour")
        ? j % 2
          ? red
          : gold
        : is("steam spray wake foam wave")
          ? 0x85eaff
          : j % 2
            ? b
            : ivory;
      k.part(
        a === "swarm" ? "gem" : "orb",
        col,
        x,
        y,
        Math.cos(j * 3) * 1.4,
        0.44,
        0.62 + (j % 4) * 0.6,
        0.63,
        0,
        0,
        0.2 * Math.sin(j),
        "lit",
      );
    }
  } else if (
    is(
      "bamboo leaf corn cactus mushroom fin spire claw fork tooth column hose arm chain rope",
    )
  ) {
    if (a === "mushroom") {
      rod(ivory, 0, 0, 0, 0.7, 2.7);
      ball(d, 0, 1, 0, 3.5, 2.1, 3.5, true);
    } else if (a === "arm" || a === "hose" || a === "chain") {
      for (let i = 0; i < 8; i++) {
        ball(
          a === "chain" ? iron : 0xe75397,
          Math.sin(i * 0.67),
          i - 3,
          0,
          2.3 - i * 0.19,
        );
        ball(gold, Math.sin(i * 0.67), i - 3, -1 + i * 0.1, 0.65, 0.65, 0.28);
      }
    } else {
      for (const s of [-1, 0, 1])
        k.part(
          "cone",
          is("leaf corn bamboo cactus") ? 0x62bd49 : ivory,
          s * 1.4,
          0,
          0,
          1.28,
          5.5,
          1.28,
          0,
          0,
          -s * 0.25,
        );
    }
  } else if (is("rocket jet drill satellite panel dish ufo mast")) {
    if (is("satellite panel dish mast")) {
      box(0x152b72, 0, 0, 0, 6, 3, 0.64);
      for (let i = -3; i <= 3; i++) light(b, i, 0, -0.34, 0.11, 3, 0.16);
      light(b, 0, 0, -0.34, 6, 0.13, 0.15);
    } else {
      k.part("cone", ivory, 0, 0, 0, 2.73, 5, 2.73, -pi / 2);
      ball(d, 0, 0, 1, 2);
      ball(gold, 0, 0, 2.65, 1.34, 1.34, 3, true);
      box(red, 0, 0, 1, 6, 0.25, 1.4);
    }
  } else if (
    is(
      "sand cocoa oil mud honey rim pad lily seam rut skid glass shelf bridge dock ramp tile plank step plate",
    )
  ) {
    const liquid = is("sand cocoa oil mud honey");
    const col = liquid
      ? a === "oil"
        ? iron
        : a === "honey"
          ? gold
          : wood
      : a === "lily"
        ? 0x64c651
        : d;
    if (liquid || a === "lily" || a === "plate") {
      ball(col, 0, -0.1, 0, 6, 0.45, 6);
      ring(b, 0, 0.13, 0, 5.7, 5.7, true, true, true);
    } else {
      box(col, 0, 0, 0, 5.6, 0.51, 4.25);
      for (const x of both) light(ivory, x * 2.6, 0.28, 0, 0.19, 0.16, 4.33);
    }
  } else if (
    is(
      "beam slab hammer axe rail clip pin spoon hand door guard rope sign magnet mail crane flag arrow stripe domino keys",
    )
  ) {
    if (is("arrow stripe flag")) {
      for (const s of both) light(gold, s * 1.2, 0, 0, 3, 0.52, 0.52, s * 0.5);
    } else if (a === "domino") {
      box(iron, 0, 0, 0, 3, 6, 1);
      for (const s of both)
        for (let j = 0; j < 3; j++)
          ball(ivory, s * 0.7, j * 2 - 2, -0.53, 0.51);
    } else {
      k.part("block", a === "beam" ? red : iron, 0, 0, 0, 8, 1.99, 1.78);
      if (is("hammer axe magnet crane")) rod(inkColor, 0, 3, 0, 0.78, 6);
      for (let i = -3; i <= 3; i++)
        light(i % 2 ? gold : red, i, 0, -0.92, 0.48, 1.83, 0.16, -0.37);
    }
  } else if (
    is(
      "marble bauble shot berry fruit apple tomato snow ball balloon drop candy pop mint balloon rock boulder rubble meteor hay dew",
    )
  ) {
    const rock = is("rock boulder rubble meteor");
    k.part(
      rock ? "stone" : "orb",
      rock ? 0xa28068 : is("tomato apple berry") ? red : b,
      0,
      0,
      0,
      3.9,
      3.9,
      3.9,
      0,
      0,
      0,
      rock ? "mine_rock" : "",
    );
    if (!rock) ring(ivory, 0, 0, 0, 4, 4, true, false);
    if (is("pop balloon")) rod(ivory, 0, -2.3, 0, 0.22, 3.55);
    if (is("tomato apple")) rod(0x67b342, 0, 2, 0, 0.26, 0.84);
  } else if (is("star note eyes gold comb")) {
    for (let j = 0; j < 5; j++)
      k.part("gem", gold, 0, 0, 0, 1.49, 4, 1, 0, 0, (j * pi) / 5, "lit");
    if (a === "note") rod(iron, 1.2, 1.46, 0, 0.34, 3);
  } else if (is("cake ice tower tomb silo pyramid")) {
    for (let i = 0; i < 4; i++)
      box(i % 2 ? ivory : b, 0, i - 1.5, 0, 5 - i, 1, 5 - i);
  } else {
    k.part("block", a === "bar" ? wood : c, 0, 0, 0, 4.62, 3.1, 3.16);
    for (const side of both) box(b, side * 1.35, 0, 0, 0.37, 3.21, 3.3);
    box(gold, 0, 0, 0, 4.76, 0.26, 3.25);
    if (is("gift brick"))
      for (const side of both) ring(b, side * 0.6, 1.8, 0, 1.58, 0.98);
    if (is("rack chip bit"))
      for (let j = -2; j <= 2; j++)
        light(d, 0, 0.54 * j, -1.69, 3.7, 0.21, 0.17);
  }
}
const inkColor = 0x27263a;
export function stage(k: Kit, e: Encounter, f: Theme) {
  const [c, b, d] = f.palette;
  const hazard = isRisk(e.motion);
  const parade = e.motion === "parade";
  const col = hazard && !parade ? 0xff6037 : 0x49ffd7;
  k.at(
    e.pose,
    () => {
      const gate = ["slalom", "split", "catch", "race", "high"].includes(
        e.motion,
      );
      if (gate) {
        const target = k.group(0, 0, 0, 0, () => {
          for (const s of [-1, 1]) {
            k.ring(
              s < 0 ? 0x123544 : col,
              0,
              0,
              s * 0.12,
              7.1,
              6.9,
              false,
              true,
              s > 0,
            );
            for (let j = 0; j < 4; j++)
              k.light(col, s * 3.83, -1.7 + j * 0.83, 0, 0.47, 0.38, 0.43);
          }
        });
        k.animate((time) => {
          const [x, y, z] = movement(e, time);
          target.position.set(x, y - 1.13, e.motion === "race" ? 0 : z);
          target.visible = e.time === undefined && !e.inactive;
          target.rotation.z = time * 0.46;
        });
      }
      if (e.scene && !parade)
        backdrop(k, e, f, () => prop(k, e.asset, c, b, d));
      const moving = k.group(0, 0, 0, 0, () => {
        if (parade) {
          for (const side of [-1, 1])
            for (const j of [0, 1])
              k.group(side * (7.2 + 4.93 * j), 0, 0, 0, () =>
                prop(k, "gift", j ? c : d, j ? gold : b, d),
              );
        } else prop(k, e.asset, c, b, d);
      });
      if (e.motion === "impact") {
        const heat = k.group(0, 0, 0, 0, () => {
          if (e.asset === "bolt") {
            for (let j = 0; j < 7; j++) {
              k.group(0, 0, 0, j * 0.8976, () => {
                k.light(0x83dcff, 0, 0.07, 1.5, 0.19, 0.12, 2.99);
                k.light(0xeaebff, 0.24, 0.06, 1.65, 0.79, 0.14, 0.15);
              });
            }
            k.ring(0x72a8ff, 0, 0.07, 0, 6.1, 6.1, true);
            return;
          }
          k.ball(0xff6314, 0, 0, 0, 6, 0.13, 4.5, true);
          k.ball(0x56291d, 0, 0.05, 0, 4.9, 0.14, 3.65);
          for (let j = 0; j < 10; j++)
            k.part(
              "stone",
              j % 2 ? 0x99422a : 0xffb73a,
              2.56 * Math.sin(j * 0.628),
              0.21,
              2.15 * Math.cos(j * 0.628),
              0.92,
              0.66,
              0.8,
            );
        });
        k.animate((t) => {
          const age = impactAge(e, t);
          heat.position.set(e.side * 3, -1.87, 0);
          heat.visible = age >= 0 && age < 1.25 && e.time === undefined;
          heat.scale.y = Math.min(1, Math.max(0.01, (1.25 - age) * 3));
        });
      }
      if (e.asset === "bolt" && e.motion === "impact") {
        const cloud = k.group(e.side * 3, 11, 0, 0, () => {
          for (let j = -2; j <= 2; j++)
            k.ball(0x343560, 2.25 * j, 1 - Math.abs(j) * 0.5, 0, 5.5, 5.3, 6);
        });
        const charge = k.group(e.side * 3, 9, 0, 0, () =>
          k.ball(0xb8f6ff, 0, 0, 0, 9, 2.1, 5, true),
        );
        const flash = k.group(e.side * 3, 0, 0, 0, () => {
          for (let j = 0; j < 7; j++)
            k.box(
              0xcbffff,
              0,
              j * 1.61,
              0,
              0.32,
              2.24,
              0.37,
              j % 2 ? 0.54 : -0.54,
              "lit",
            );
        });
        k.animate((t) => {
          const age = impactAge(e, t);
          cloud.visible = e.time === undefined;
          charge.visible = cloud.visible && age > -1.4 && age < 0.16;
          charge.scale.setScalar(Math.max(0.01, 1 + age * 0.56));
          flash.visible = cloud.visible && age >= 0 && age < 0.16;
        });
      }
      if (e.asset === "pin" && e.scene === "jam") {
        const jam = k.group(e.side * 6, 0, 0, 0, () => {
          k.rod(wood, 0, 0.3, 0, 2.45, 6.6, Math.PI / 2);
          k.ball(0xe82916, 0, -1.21, 0, 5.8, 1.05, 4);
          for (let i = 0; i < 12; i++)
            k.ball(
              red,
              3 * Math.cos(i * 5),
              -1.72,
              2.7 * Math.sin(i * 5),
              0.82,
              0.23,
              0.92,
            );
        });
        k.animate(() => {
          jam.visible = !!e.inactive;
        });
      }
      const warning = k.group(0, 0, 0, 0, () => {
        k.ring(col, 0, 0.1, 0, e.motion === "press" ? 9 : 6.4, 4, true);
        k.ball(0x282338, 0, 0.04, 0, 4.6, 0.06, 3);
        for (let j = 1; j <= 4; j++)
          for (const s of [-1, 1])
            k.part(
              "slab",
              col,
              s * 0.83,
              0.13,
              -4 - j * 2,
              1.95,
              0.07,
              0.27,
              0,
              s * 0.54,
              0,
              "lit",
            );
        for (const side of [-1, 1])
          k.light(col, side * 2.81, 0.33, 0, 0.35, 0.35, 4);
      });
      const sparks = Array.from({ length: 14 }, (_, j) =>
        k.group(0, 0, 0, 0, () =>
          k.part(
            "gem",
            j % 2 ? col : gold,
            0,
            0,
            0,
            0.28,
            0.73,
            0.32,
            0,
            0,
            j,
            "lit",
          ),
        ),
      );
      k.animate((t) => {
        const [x, y, z] = movement(e, t),
          dt = e.time === undefined ? -1 : t - e.time;
        moving.position.set(x, y - 1.53, z);
        if (e.motion === "impact") {
          const age = impactAge(e, t);
          moving.visible = age >= -1.58 && age < 1.25;
          if (age >= 0) moving.position.y -= age * 0.5;
        }
        if (e.scene === "bridge" && e.asset === "candle")
          moving.rotation.z = Math.min(1.57, Math.max(0, 1.5 - y * 0.22));
        if (e.motion === "pendulum") moving.rotation.z = x * 0.085;
        if (
          [
            "roll",
            "gear",
            "ball",
            "rock",
            "marble",
            "wheel",
            "tomato",
            "mill",
            "hand",
            "flower",
            "meteor",
            "key",
          ].includes(e.asset)
        )
          moving.rotation.z = t * 1.4;
        if (["race", "chase"].includes(e.motion))
          moving.rotation.y = Math.sin(t) * 0.21;
        if (!hazard && !["race", "jump", "launch"].includes(e.motion))
          moving.position.y += 0.22 * Math.sin(t * 3);
        warning.position.set(x, -1.81, e.motion === "race" ? 0 : z);
        warning.scale.setScalar(0.94 + Math.sin(t * 8) * 0.06);
        const paused = (e.pausedUntil ?? 0) > t;
        warning.visible = dt < 0 && !e.inactive && !paused;
        moving.scale.setScalar(
          e.inactive || paused
            ? 0.0001
            : dt < 0
              ? 1
              : Math.max(0.0001, 1 - dt * 3),
        );
        for (let i = 0; i < sparks.length; i++) {
          const part = sparks[i];
          part.visible = dt >= 0 && dt < 0.91;
          if (part.visible) {
            part.position.set(
              x + Math.sin(i * 4) * dt * 8,
              2 + dt * (6 + (i % 6)) - 10 * dt * dt,
              z + Math.cos(i * 4) * dt * 8,
            );
            part.scale.setScalar(1 - dt);
          }
        }
      });
    },
    165,
  );
}
