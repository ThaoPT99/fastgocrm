type Contact = { phone?: string | null; partner: string; notes: string };

export function contactPhones(contact: Contact): string[] {
  if (contact.phone?.trim()) return [contact.phone.trim()];
  const text = [contact.partner, contact.notes].join("\n");
  return Array.from(text.matchAll(/(?<![\d+])(?:\+84|0084|0)(?:[ .()-]*\d){9,10}(?!\d)/g), match => match[0]);
}

function digits(value: string) {
  return value.replace(/\D/g, "").replace(/^(?:0084|84)(?=\d{9,10}$)/, "0");
}

export function matchesPhone(contact: Contact, query: string): boolean {
  const number = digits(query);
  return !!number && /^[+\d\s().-]+$/.test(query) && contactPhones(contact).some(phone => digits(phone).includes(number));
}
