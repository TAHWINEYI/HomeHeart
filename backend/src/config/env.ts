import { config } from 'dotenv'
import { z } from 'zod'

config()

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  APP_URL: z.string().url(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  STRIPE_PRICE_WEEKDAY_MONTHLY: z.string().min(1),
  STRIPE_PRICE_WEEKEND_MONTHLY: z.string().min(1),
  SMILE_PARTNER_ID: z.string().min(1),
  SMILE_API_KEY: z.string().min(1),
  SMILE_CALLBACK_URL: z.string().url(),
})

export const env = envSchema.parse(process.env)
