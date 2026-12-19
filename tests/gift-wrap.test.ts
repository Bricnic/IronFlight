import * as T from "three";

import { expect, it } from "vitest";
import { buildGift, giftStyle } from "../src/gift-wrap";
import { GiftTwinkles } from "../src/gift-twinkles";
import { TrackRun } from "../src/track-run";
import { GiftView } from "../src/gift-view";
import { RaceGifts } from "../src/race-gifts";
import { officialTracks } from "../src/official-levels";

it("keeps gold out of every regular gift and uses all 32 other finishes", () => {
  const finishes = new Set<string>();
  for (const track of officialTracks) {
    for (const [i, item] of track.collectibles.entries())
      if (item.kind === "gift")
        expect(giftStyle(track.id, i).color).not.toBe("gold");
    if (track.mode !== "race") continue;
    const styles = new RaceGifts(track).boxes.map((_, i) =>
      giftStyle(track.id, i),
    );
    expect(new Set(styles.map((s) => s.color)).size, track.id).toBe(5);
    expect(new Set(styles.map((s) => s.pattern)).size, track.id).toBe(4);
    for (const { color, pattern } of styles) {
      expect(color, track.id).not.toBe("gold");
      finishes.add(color + "-" + pattern);
    }
  }
  expect(finishes.size).toBe(32);
});

it("renders only the box and bow, sharing geometry and mipmapped wrap across resets", () => {
  const track = officialTracks.find(
    (t) => t.id === "custom:birthday-cake-circuit",
  )!;
  const run = new RaceGifts(track);
  const view = new GiftView();
  view.update(run, 1);
  expect(view.children.filter((o) => o.visible)).toHaveLength(6);
  run.boxes.forEach((box, i) => {
    const gift = view.children.find(
      (o) =>
        o.visible && o.position.distanceTo(new T.Vector3().copy(box)) === 0,
    )!;
    expect(gift.children).toHaveLength(2);
    const mesh = gift.children[0] as T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >;
    const again = buildGift(track.id, i).children[0] as typeof mesh;
    expect(mesh.geometry).toBe(again.geometry);
    expect(mesh.material).toBe(again.material);
    const texture = mesh.material.map as T.DataTexture;
    expect(texture.generateMipmaps).toBe(true);
    const pixels = new Uint32Array(texture.image.data.buffer);
    expect(new Set(pixels).size).toBe(
      giftStyle(track.id, i).pattern === "solid" ? 1 : 2,
    );
    box.taken = true;
  });
  view.update(run, 2);
  expect(view.children.filter((o) => o.visible)).toHaveLength(1);
  run.bonus!.taken = true;
  view.update(run, 3);
  expect(view.children.some((o) => o.visible)).toBe(false);
});

it("twinkles once per gift in races and arenas, fades out, and clears on restart", () => {
  const fx = new GiftTwinkles();
  for (const id of [
    "custom:birthday-cake-circuit",
    "custom:dungeon",
    "custom:tabletop-brawl",
  ]) {
    const track = officialTracks.find((t) => t.id === id)!;
    const run = new TrackRun(track);
    const gift = run.gifts.boxes[0] ?? track.collectibles[0];
    fx.update(run, gift, 0);
    fx.update(run, gift, 5);
    expect(fx.visible).toBe(false);
    run.elapsed = 6;
    run.step(0.01, gift, gift, 1);
    fx.update(run, gift, 6);
    fx.update(run, gift, 6.22);
    expect(fx.visible).toBe(!id.endsWith("brawl"));
    if (fx.visible) {
      expect(fx.geometry.drawRange.count).toBeGreaterThan(20);
      const a = fx.geometry.attributes.position;
      for (let i = 0; i < fx.geometry.drawRange.count; i++)
        expect(Math.hypot(a.getX(i) - gift.x, a.getZ(i) - gift.z)).toBeLessThan(
          5,
        );
    }
    fx.update(run, gift, 7);
    expect(fx.visible).toBe(false);
    fx.update(run, gift, 8);
    expect(fx.visible).toBe(false);
  }
});

it("keeps simultaneous gift bursts separate and cancels both on reset", () => {
  const track = officialTracks.find(
    (t) => t.id === "custom:birthday-cake-circuit",
  )!;
  const run = new TrackRun(track);
  const fx = new GiftTwinkles();
  const [a, b] = run.gifts.boxes;
  run.elapsed = 6;
  for (const p of [a, b]) run.step(0.01, p, p, 1);
  fx.update(run, b, 6);
  fx.update(run, b, 6.2);
  expect(fx.geometry.drawRange.count).toBeGreaterThan(60);
  fx.update(new TrackRun(track), b, 6.21);
  expect(fx.visible).toBe(false);
});

it("renders exactly one gold parcel in every official level, then removes it on pickup", () => {
  const view = new GiftView();
  const gold = () =>
    view.children.filter(
      (o) =>
        o.visible &&
        o instanceof T.Group &&
        (
          o.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
        ).material.map?.name.startsWith("gold-"),
    );
  for (const t of officialTracks) {
    const gifts = new RaceGifts(t);
    view.update(gifts, 0);
    const boxes = gold();
    expect(boxes, t.id).toHaveLength(1);
    expect(
      boxes[0].position.distanceTo(new T.Vector3().copy(gifts.bonus!)),
    ).toBe(0);
    gifts.bonus!.taken = true;
    view.update(gifts, 0.01);
    expect(gold(), t.id).toHaveLength(0);
    expect(
      view.children.filter((o) => o.visible),
      t.id,
    ).toHaveLength(gifts.boxes.length);
  }
  view.update(undefined, 0);
  expect(view.children.some((o) => o.visible)).toBe(false);
});
