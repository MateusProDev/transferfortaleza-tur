import assert from "node:assert/strict";
import test from "node:test";
import {
  getTourCreateValidationError,
  getTransferCreateValidationError,
} from "../src/lib/catalog-validation";

test("tour creation requires a main image", () => {
  const validationError = getTourCreateValidationError({
    name: "Beach Park",
    description: "Passeio de dia inteiro",
    duration: "8 horas",
    mainImageUrl: "",
  });

  assert.equal(validationError, "Envie a imagem principal do passeio.");
});

test("tour creation accepts all required fields", () => {
  const validationError = getTourCreateValidationError({
    name: "Beach Park",
    description: "Passeio de dia inteiro",
    duration: "8 horas",
    mainImageUrl: "https://res.cloudinary.com/example/image/upload/tour.jpg",
  });

  assert.equal(validationError, null);
});

test("transfer creation requires an image and a positive integer capacity", () => {
  const missingImage = getTransferCreateValidationError({
    name: "Transfer executivo",
    description: "Traslado privativo",
    vehicleType: "Van",
    imageUrl: "",
    capacity: 7,
  });
  const invalidCapacity = getTransferCreateValidationError({
    name: "Transfer executivo",
    description: "Traslado privativo",
    vehicleType: "Van",
    imageUrl: "https://res.cloudinary.com/example/image/upload/van.jpg",
    capacity: 0,
  });

  assert.equal(missingImage, "Envie a imagem do veículo.");
  assert.equal(invalidCapacity, "Informe uma capacidade válida, maior que zero.");
});
