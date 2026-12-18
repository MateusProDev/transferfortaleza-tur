export function getCatalogWriteError(error: unknown, message: string) {
  const code = error && typeof error === "object" && "code" in error
    ? error.code
    : undefined;
  const firebaseCode = typeof code === "string" || typeof code === "number"
    ? String(code)
    : "";

  return {
    error: firebaseCode ? `${message} Código Firebase: ${firebaseCode}.` : message,
    ...(firebaseCode ? { code: firebaseCode } : {}),
  };
}
