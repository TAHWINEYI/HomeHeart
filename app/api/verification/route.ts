import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const SUPPORTED_DOCUMENT_TYPES = new Set(['passport', 'national_id'])
const STORAGE_BUCKET = 'identity-documents'

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const contentType = req.headers.get('content-type') || ''
  let documentUrl = ''
  let documentType = ''
  let issuingCountry = ''

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData()
    const file = formData.get('file')
    documentType = String(formData.get('document_type') || '')
    issuingCountry = String(formData.get('issuing_country') || '')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Document file is required' }, { status: 400 })
    }

    const ext = file.name.split('.').pop() || 'bin'
    const objectPath = `${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`
    const admin = createAdminClient()
    const fileBuffer = Buffer.from(await file.arrayBuffer())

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
    documentUrl = data.publicUrl
  } else {
    const json = await req.json()
    documentUrl = json.document_url
    documentType = json.document_type
    issuingCountry = json.issuing_country
  }

  if (!SUPPORTED_DOCUMENT_TYPES.has(documentType)) {
    return NextResponse.json({ error: 'Unsupported document type' }, { status: 400 })
  }

  if (!issuingCountry) {
    return NextResponse.json({ error: 'Issuing country is required' }, { status: 400 })
  }

  if (!documentUrl) {
    return NextResponse.json({ error: 'Document upload failed' }, { status: 400 })
  }

  const providerRef = `hh_${user.id}_${Date.now()}`

  const smilePayload = {
    partner_id: process.env.SMILE_PARTNER_ID,
    source_sdk: 'web',
    source_sdk_version: '1.0',
    partner_params: {
      user_id: user.id,
      job_id: providerRef,
      job_type: 1,
    },
    callback_url: process.env.SMILE_CALLBACK_URL,
    country: issuingCountry,
    id_type: documentType === 'passport' ? 'PASSPORT' : 'NATIONAL_ID',
  }

  const admin = createAdminClient()

  await admin.from('verifications').upsert({
    user_id: user.id,
    document_type: documentType,
    document_url: documentUrl,
    issuing_country: issuingCountry,
    provider_ref: providerRef,
    status: 'pending',
  })

  let providerAccepted = false

  try {
    const smileRes = await fetch('https://api.smileidentity.com/v1/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SMILE_API_KEY}`,
      },
      body: JSON.stringify(smilePayload),
    })

    providerAccepted = smileRes.ok
  } catch (error) {
    console.error('Smile Identity error:', error)
  }

  return NextResponse.json({
    success: true,
    provider_ref: providerRef,
    provider_accepted: providerAccepted,
  })
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const admin = createAdminClient()

  const { SmileJobID, ResultCode, Actions } = body
  const isPassed = ResultCode === '0810' || Actions?.Verify_ID_Number === 'Verified'

  const { data: verification } = await admin
    .from('verifications')
    .select('user_id')
    .eq('provider_ref', SmileJobID)
    .single()

  if (!verification) {
    return NextResponse.json({ error: 'Verification not found' }, { status: 404 })
  }

  const newStatus = isPassed ? 'verified' : 'rejected'

  await Promise.all([
    admin
      .from('verifications')
      .update({ status: newStatus, reviewed_at: new Date().toISOString() })
      .eq('provider_ref', SmileJobID),
    admin.from('profiles').update({ verification_status: newStatus }).eq('user_id', verification.user_id),
  ])

  return NextResponse.json({ received: true })
}
