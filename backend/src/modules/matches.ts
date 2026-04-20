import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase.js'

const paramsSchema = z.object({
  userId: z.string().uuid(),
})

export const matchRoutes: FastifyPluginAsync = async (app) => {
  app.get('/v1/matches/suggestions/:userId', async (request, reply) => {
    const { userId } = paramsSchema.parse(request.params)

    const { data, error } = await supabaseAdmin.rpc('get_match_suggestions', {
      p_user_id: userId,
      p_limit: 20,
    })

    if (error) {
      request.log.error(error)
      return reply.status(500).send({ error: 'Unable to load suggestions' })
    }

    return { data }
  })
}
