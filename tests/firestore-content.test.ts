import assert from "node:assert/strict";
import test from "node:test";
import {
  mapCatalogInputToPackage,
  mapPackageToTour,
  mapPackageToTransfer,
  mapSiteSettings,
} from "../src/lib/firestore-content";

test("keeps TikTok links when mapping footer settings", () => {
  const settings = mapSiteSettings(
    null,
    null,
    null,
    { social: { tiktok: { link: "https://www.tiktok.com/@transferfortaleza" } } },
    null,
  );

  assert.deepEqual(settings?.socialLinks, [{
    id: "social-0",
    platform: "tiktok",
    url: "https://www.tiktok.com/@transferfortaleza",
    icon: undefined,
  }]);
});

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

test("stores and restores separate SEO metadata for tours and transfers", () => {
  const seo = {
    title: "Transfer para Beberibe Privativo",
    description: "Reserve seu transfer privativo para Beberibe.",
  };
  const tourDocument = mapCatalogInputToPackage({ seo }, "tour", true);
  const transferDocument = mapCatalogInputToPackage({ seo }, "transfer", true);

  assert.deepEqual(tourDocument.seo, seo);
  assert.deepEqual(transferDocument.seo, seo);
  assert.deepEqual(mapPackageToTour("tour-1", { seo }).seo, seo);
  assert.deepEqual(mapPackageToTransfer("transfer-1", { seo }).seo, seo);
});

test("leaves stored SEO metadata untouched when a partial update omits it", () => {
  const update = mapCatalogInputToPackage({ name: "Updated service" }, "transfer");

  assert.equal(Object.prototype.hasOwnProperty.call(update, "seo"), false);
});

test("restores transfer vehicle names stored as strings or vehicle records", () => {
  const updatedTransfer = mapCatalogInputToPackage({ vehicleType: "Van executiva" }, "transfer");

  assert.equal(mapPackageToTransfer("transfer-1", updatedTransfer).vehicleType, "Van executiva");
  assert.equal(
    mapPackageToTransfer("transfer-2", {
      veiculos: [{ modelo: "SUV" }, { nome: "Van" }],
    }).vehicleType,
    "SUV, Van",
  );
});
