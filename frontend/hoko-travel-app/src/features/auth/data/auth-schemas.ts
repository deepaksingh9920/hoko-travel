import { z } from 'zod'

const emailField = z
  .string()
  .transform((v) => v.trim())
  .pipe(z.email('Enter a valid email address'))

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password'),
})

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your full name'),
    phone: z.string(),
    email: emailField,
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
    confirmPassword: z.string().min(1, 'Re-enter your password'),
    businessName: z.string().trim().min(1, 'Enter the business name'),
    businessGstin: z.string(),
    businessStateCode: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.password !== v.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match.' })
    }
  })

export const verifySchema = z.object({
  token: z.string().trim().min(1, 'Enter the verification token'),
})

export const forgotSchema = z.object({ email: emailField })

export const resetSchema = z
  .object({
    token: z.string().trim().min(1, 'Enter the reset token from your email'),
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
    confirmPassword: z.string().min(1, 'Re-enter your new password'),
  })
  .superRefine((v, ctx) => {
    if (v.password !== v.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match.' })
    }
  })

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type VerifyValues = z.infer<typeof verifySchema>
export type ForgotValues = z.infer<typeof forgotSchema>
export type ResetValues = z.infer<typeof resetSchema>
