export const BRAND_NAME = "Transfer Fortaleza Tur";
export const BRAND_SLUG = "transferfortalezatur";
export const BRAND_URL = "https://transferfortalezatur.com.br";
export const DEVELOPER_CREDIT_NAME = "Lucrazi";
export const DEVELOPER_CREDIT_URL = "https://www.lucrazi.com.br/solucoes-para-turismo";

export function getDeveloperCreditName(value: unknown): string {
  return typeof value === "string" && value.trim() && !/^turvia$/i.test(value.trim())
    ? value.trim()
    : DEVELOPER_CREDIT_NAME;
}

export function getDeveloperCreditUrl(value: unknown): string {
  if (typeof value !== "string") return DEVELOPER_CREDIT_URL;

  const url = value.trim();
  const isLegacyUrl = /^(https?:\/\/)?(www\.)?(turvia\.com\.br|transferfortalezatur\.com\.br)\/?$/i.test(url);
  return isLegacyUrl ? DEVELOPER_CREDIT_URL : url;
}

export function replaceLegacyBrand(value: string): string {
  return value
    .replace(/Passeio Legal/gi, BRAND_NAME)
    .replace(/passeio-legal/gi, "transfer-fortaleza-tur")
    .replace(/https?:\/\/(?:www\.)?passeiolegal\.com/gi, BRAND_URL);
}
