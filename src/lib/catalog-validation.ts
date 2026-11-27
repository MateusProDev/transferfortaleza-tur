type InputRecord = Record<string, unknown>;

function isInputRecord(value: unknown): value is InputRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasText(input: InputRecord, key: string): boolean {
  return typeof input[key] === "string" && input[key].trim().length > 0;
}

export function getTourCreateValidationError(value: unknown): string | null {
  if (!isInputRecord(value)) return "Dados do passeio inválidos.";
  if (!hasText(value, "name")) return "Informe o nome do passeio.";
  if (!hasText(value, "description")) return "Informe a descrição do passeio.";
  if (!hasText(value, "duration")) return "Informe a duração do passeio.";
  if (!hasText(value, "mainImageUrl")) return "Envie a imagem principal do passeio.";
  return null;
}

export function getTransferCreateValidationError(value: unknown): string | null {
  if (!isInputRecord(value)) return "Dados do transfer inválidos.";
  if (!hasText(value, "name")) return "Informe o nome do transfer.";
  if (!hasText(value, "description")) return "Informe a descrição do transfer.";
  if (!hasText(value, "vehicleType")) return "Informe o tipo de veículo.";
  if (!hasText(value, "imageUrl")) return "Envie a imagem do veículo.";
  if (
    typeof value.capacity !== "number" ||
    !Number.isSafeInteger(value.capacity) ||
    value.capacity < 1
  ) {
    return "Informe uma capacidade válida, maior que zero.";
  }
  return null;
}
