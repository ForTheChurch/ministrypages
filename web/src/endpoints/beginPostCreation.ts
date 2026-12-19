import { Endpoint, PayloadRequest } from 'payload'

export const beginPostCreation = {
  // This endpoint is for creating jobs via the REST API
  path: '/begin-post-creation',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (typeof req.json !== 'function') {
      throw new Error('[/begin-post-creation] Request has no JSON method')
    }

    const body = await req.json()
    const { task, workflow, data } = body
    const { documentId, url }: { documentId: string; url: string } = data

    if (task && workflow) {
      throw new Error('[/begin-post-creation] Cannot queue both a task and a workflow')
    }

    const job = await req.payload.jobs.queue({
      task,
      workflow,
      input: {
        documentId,
        url,
      },
    })

    // Schedule the job to start asynchronously
    setImmediate(async () => {
      try {
        await req.payload.jobs.runByID({ id: job.id })
      } catch (error) {
        console.error(`[/begin-post-creation] Job '${job.id}' failed:`, error)
      }
    })

    return Response.json(
      { message: `Job created. Job ID: ${job.id}, URL: ${url}` },
      { status: 201 },
    )
  },
} as Endpoint
