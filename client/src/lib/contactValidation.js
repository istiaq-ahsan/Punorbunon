import { z } from 'zod';

export const CONTACT_MESSAGE_LIMITS = Object.freeze({
  nameMax: 100,
  subjectMax: 120,
  messageMin: 10,
  messageMax: 2000,
});

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9][0-9 -]{6,19}$/;

/**
 * Create the contact form schema with localized validation messages.
 * @param {object} messages Localized validation text.
 * @returns {import('zod').ZodObject<object>} Contact message schema.
 */
export function createContactSchema(messages) {
  return z.object({
    name: z.string().trim()
      .min(1, messages.name)
      .max(CONTACT_MESSAGE_LIMITS.nameMax, messages.nameMax),
    contact: z.string().trim()
      .min(1, messages.contact)
      .refine((value) => emailPattern.test(value) || phonePattern.test(value), messages.contact),
    subject: z.string().trim()
      .min(1, messages.subject)
      .max(CONTACT_MESSAGE_LIMITS.subjectMax, messages.subjectMax),
    message: z.string().trim()
      .min(CONTACT_MESSAGE_LIMITS.messageMin, messages.messageMin)
      .max(CONTACT_MESSAGE_LIMITS.messageMax, messages.messageMax),
  });
}
