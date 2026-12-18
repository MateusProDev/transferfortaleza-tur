import assert from "node:assert/strict";
import test from "node:test";
import { getTourSeoMetadata, getTransferSeoMetadata } from "../src/lib/catalog-seo";

test("uses custom tour metadata without changing visible content", () => {
  const metadata = getTourSeoMetadata({
    name: "Tour com nome completo",
    description: "Descrição visível do passeio.",
    seo: {
      title: "Meta title curto",
      description: "Descrição exclusiva para buscadores.",
    },
  });

  assert.deepEqual(metadata, {
    title: "Meta title curto",
    description: "Descrição exclusiva para buscadores.",
  });
});

test("uses custom transfer metadata independently from its visible content", () => {
  const metadata = getTransferSeoMetadata({
    name: "Transfer para Beberibe Privativo - Ida ou Volta",
    description: "Descrição completa visível do serviço.",
    seo: {
      title: "Transfer para Beberibe Privativo",
      description: "Transfer privativo para Beberibe.",
    },
  });

  assert.deepEqual(metadata, {
    title: "Transfer para Beberibe Privativo",
    description: "Transfer privativo para Beberibe.",
  });
});

test("keeps the existing SEO fallback when custom metadata is empty", () => {
  const transfer = getTransferSeoMetadata({
    name: "Transfer para Beberibe",
    description: "Transporte privativo confortável.",
    seo: { title: " ", description: "" },
  });

  assert.deepEqual(transfer, {
    title: "Transfer para Beberibe",
    description: "Transporte privativo confortável.",
  });
});

test("preserves the current tour title and description fallback behavior", () => {
  const metadata = getTourSeoMetadata({
    name: "Tour para Fortaleza",
    description: "Conheça o litoral.",
  });

  assert.deepEqual(metadata, {
    title: "Tour para Fortaleza",
    description: "Conheça o litoral. Reserve agora!",
  });
});
