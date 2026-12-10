export const toTitleCase = (name: string): string => {
  const result = name.trim().split(' ');
    return result.map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(" ");
}

export const formatPhone = (phoneNumber: string): string => {
  const phone = phoneNumber.startsWith("0")
    ? `+234${phoneNumber.slice(1)}`
    : phoneNumber;

  return phone;
}
