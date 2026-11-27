import assert from "node:assert/strict";
import test from "node:test";
import { mapCatalogInputToPackage } from "../src/lib/firestore-content";

test("creating tours and transfers does not include Firestore delete sentinels", () => {
  const imageUrl = "https://res.cloudinary.com/example/image/upload/package.jpg";
  const tour = mapCatalogInputToPackage(
    { name: "Tour", mainImageUrl: imageUrl, galleryImages: [] },
    "tour",
    true,
  );
  const transfer = mapCatalogInputToPackage(
    { name: "Transfer", imageUrl, galleryImages: [] },
    "transfer",
    true,
  );

  assert.deepEqual(tour.imagens, [imageUrl]);
  assert.deepEqual(transfer.imagens, [imageUrl]);
  for (const document of [tour, transfer]) {
    for (const field of ["imagem", "imagemAlt", "imageUrl", "imageAlt", "mainImageUrl", "mainImageAlt", "galleryImages"]) {
      assert.equal(Object.prototype.hasOwnProperty.call(document, field), false);
    }
  }
});

test("updating catalog images still removes legacy fields", () => {
  const update = mapCatalogInputToPackage(
    { mainImageUrl: "", galleryImages: [] },
    "tour",
  );

  assert.equal(Object.prototype.hasOwnProperty.call(update, "imagem"), true);
  assert.equal(Object.prototype.hasOwnProperty.call(update, "imagens"), true);
});
