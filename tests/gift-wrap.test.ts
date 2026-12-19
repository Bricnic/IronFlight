import * as T from "three";
import { expect, it } from "vitest";
import { buildGift, giftStyle } from "../src/gift-wrap";
import { GiftView } from "../src/gift-view";
import { RaceGifts } from "../src/race-gifts";
import { officialTracks } from "../src/official-levels";

it("covers every paper and ink combination across the shipped races", () => {
  const finishes = new Set<string>();
  for (const track of officialTracks.filter((t) => t.mode === "race")) {
    const styles = new RaceGifts(track).boxes.map((_, i) =>
      giftStyle(track.id, i),
    );
    expect(new Set(styles.map((s) => s.color)).size, track.id).toBe(5);
    expect(new Set(styles.map((s) => s.pattern)).size, track.id).toBe(4);
    for (const { color, pattern } of styles)
      finishes.add(color + "-" + pattern);
  }
  expect(finishes.size).toBe(36);
});

it("renders only the box and bow, sharing geometry and mipmapped wrap across resets", () => {
  const track = officialTracks.find(
    (t) => t.id === "custom:birthday-cake-circuit",
  )!;
  const run = new RaceGifts(track);
  const view = new GiftView();
  view.update(run, 1);
  expect(view.children.filter((o) => o.visible)).toHaveLength(5);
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
  expect(view.children.some((o) => o.visible)).toBe(false);
});
