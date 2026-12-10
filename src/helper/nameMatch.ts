const toTokens = (value: string): string[] =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

export const namesMatch = (names: string[], target: string[]): boolean => {
  const targetTokens = new Set(target.flatMap(toTokens));
  const required = names.flatMap(toTokens);
  return required.length > 0 && required.every((token) => targetTokens.has(token));
};
