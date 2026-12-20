import { z } from 'zod'

const DUE_DAYS_MSG = 'Default payment due days must be an integer between 0 and 365.'

export const onboardingSchema = z.object({
  name: z.string().trim().min(1, 'Enter your business name'),
  gstin: z.string(),
  stateCode: z.string(),
  address: z.string(),
  phone: z.string(),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address'),
  logo: z.string(),
  upiId: z.string(),
  bankName: z.string(),
  bankAccountNo: z.string(),
  bankIfsc: z.string(),
  invoicePrefix: z.string(),
  proformaPrefix: z.string(),
  receiptPrefix: z.string(),
  defaultDueDays: z.coerce.number().int(DUE_DAYS_MSG).min(0, DUE_DAYS_MSG).max(365, DUE_DAYS_MSG),
  terms: z.string(),
})

export type OnboardingValues = z.infer<typeof onboardingSchema>
export type OnboardingInput = z.input<typeof onboardingSchema>
