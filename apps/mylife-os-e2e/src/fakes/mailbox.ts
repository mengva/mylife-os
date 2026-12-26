export interface Mail {
  to: string
  subject: string
  html: string
}

const mails: Mail[] = []

/** POST keeps a mail the server sent; GET ?to= lists the mails to that address, oldest first. */
export async function handleMail(request: Request, search: URLSearchParams): Promise<Response> {
  if (request.method === "POST") {
    mails.push((await request.json()) as Mail)
    return new Response(null, { status: 204 })
  }
  return Response.json(mails.filter((mail) => mail.to === search.get("to")))
}
