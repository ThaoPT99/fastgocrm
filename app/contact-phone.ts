type Contact = { phone?: string | null; title?: string; partner: string; notes: string };

export function contactPhones(contact: Contact): string[] {
  const text = [contact.partner, contact.notes, contact.title].join("\n");
  const legacy = Array.from(text.matchAll(/(?<![\d+])(?:\+84|0084|0)(?:[ .()-]*\d){9,10}(?!\d)/g), match => match[0]);
  return [...new Set([contact.phone?.trim() || "", ...legacy].filter(Boolean))];
}

export function digits(value: string) {
  return value.replace(/\D/g, "").replace(/^(?:0084|84)(?=\d{9,10}$)/, "0");
}

export function matchesPhone(contact: Contact, query: string): boolean {
  const number = digits(query);
  return !!number && /^[+\d\s().-]+$/.test(query) && contactPhones(contact).some(phone => digits(phone).includes(number));
}
