// CSRF validation fails before the handler runs, so only this failure is safe to retry.
export function installSessionRecovery(getUser = () => window.session_user) {
 const send = window.fetch.bind(window)
 let refreshing
 async function refresh(user) {
  if (!refreshing) {
   refreshing = (async () => {
    const url = new URL('/api/method/lms.lms.api.refresh_request_token', location.origin)
    url.searchParams.set('expected_user', user)
    const response = await send(url, {credentials:'same-origin', cache:'no-store', headers:{Accept:'application/json'}})
    const body = await response.json()
    if (!response.ok || body.message?.user !== user || !body.message.csrf_token) return null
    window.csrf_token = body.message.csrf_token
    return body.message
   })().finally(() => { refreshing = null })
  }
  const session = await refreshing
  return session?.user === user ? session : null
 }
 window.fetch = async (input, init) => {
  const request = new Request(input, init)
  const url = new URL(request.url)
  const eligible = url.origin === location.origin && url.pathname.startsWith('/api/') && ['POST','PUT','PATCH','DELETE'].includes(request.method)
  const user = getUser()
  const replay = eligible && user && user !== 'Guest' ? request.clone() : null
  const response = await send(request)
  if (!replay || ![400,403].includes(response.status)) return response
  try {
   const error = await response.clone().json()
   if (error.exc_type !== 'CSRFTokenError') return response
   const session = await refresh(user)
   if (!session || getUser() !== user) return response
   const headers = new Headers(replay.headers)
   headers.set('X-Frappe-CSRF-Token', session.csrf_token)
   return await send(new Request(replay, {headers}))
  } catch {
   return response
  }
 }
}
