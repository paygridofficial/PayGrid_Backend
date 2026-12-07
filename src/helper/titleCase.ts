export const toTitleCase = (name: string): string => {
  return name.trim().split(/\s+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(" ");
}

export const formatPhone = (phoneNumber: string): string => {
  const phone = phoneNumber.startsWith("0")
    ? `+234${phoneNumber.slice(1)}`
    : phoneNumber;

  return phone;
}
