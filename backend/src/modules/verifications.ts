import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { env } from '../config/env.js'
import { supabaseAdmin } from '../lib/supabase.js'

const verificationSchema = z.object({
  userId: z.string().uuid(),
  documentType: z.enum(['passport', 'national_id']),
  documentUrl: z.string().url(),
  countryCode: z.string().min(2).max(3),
})

export const verificationRoutes: FastifyPluginAsync = async (app) => {
  app.post('/v1/verifications/start', async (request, reply) => {
    const payload = verificationSchema.parse(request.body)
    const providerRef = `hh_${payload.userId}_${Date.now()}`

    await supabaseAdmin.from('verifications').upsert({
      user_id: payload.userId,
      document_type: payload.documentType,
      document_url: payload.documentUrl,
      issuing_country: payload.countryCode,
      provider_ref: providerRef,
      status: 'pending',
    })

    const smilePayload = {
      partner_id: env.SMILE_PARTNER_ID,
      callback_url: env.SMILE_CALLBACK_URL,
      country: payload.countryCode,
      id_type: payload.documentType === 'passport' ? 'PASSPORT' : 'NATIONAL_ID',
      partner_params: {
        user_id: payload.userId,
        job_id: providerRef,
        job_type: 1,
      },
    }

    return reply.send({
      providerRef,
      verificationProvider: 'smile_identity',
      payload: smilePayload,
    })
  })
}
