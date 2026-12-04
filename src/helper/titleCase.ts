export const toTitleCase = (name: string): string => {
  return name.trim().split(/\s+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(" ");
}