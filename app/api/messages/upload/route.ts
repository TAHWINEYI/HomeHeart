import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const STORAGE_BUCKET = 'chat-media'

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await req.formData()
  const file = formData.get('file')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Image file is required.' }, { status: 400 })
  }

  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'Only image uploads are supported in chat.' }, { status: 400 })
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'Images must be 5MB or smaller.' }, { status: 400 })
  }

  const extension = file.name.split('.').pop() || 'jpg'
  const objectPath = `${user.id}/${Date.now()}-${crypto.randomUUID()}.${extension}`
  const fileBuffer = Buffer.from(await file.arrayBuffer())
  const admin = createAdminClient()

  const { error: uploadError } = await admin.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, fileBuffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: true,
    })

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 400 })
  }

  const { data } = admin.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath)

  return NextResponse.json({
    image_url: data.publicUrl,
    path: objectPath,
  })
}
