import server from '@adonisjs/core/services/server'

export class Browser {
  cookies = new Map<string, string>()
  version = ''
  async visit(
    path: string,
    data?: Record<string, unknown> | FormData,
    csrf = true,
    headers: Record<string, string> = {},
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE' = 'POST'
  ) {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Missing test server')
    const host = address.family === 'IPv6' ? '[::1]' : '127.0.0.1'
    const url = `http://${host}:${address.port}${path}`
    // Behave like the real Inertia client: carry the asset version and, on a
    // version-mismatch 409, adopt the version the server advertises and replay
    // the GET once. A fresh browser learns the version on its first navigation.
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(url, {
        redirect: 'manual',
        method: data ? method : 'GET',
        headers: {
          accept: 'application/json',
          ...(data instanceof FormData ? {} : { 'content-type': 'application/json' }),
          cookie: Array.from(this.cookies, ([k, v]) => k + '=' + v).join('; '),
          ...(data && csrf ? { 'x-xsrf-token': this.cookies.get('XSRF-TOKEN') ?? '' } : {}),
          ...(!data ? { 'x-inertia': 'true', 'x-inertia-version': this.version } : {}),
          ...headers,
        },
        body: data instanceof FormData ? data : data ? JSON.stringify(data) : undefined,
      })
      for (const entry of res.headers.getSetCookie()) {
        const pair = entry.split(';')[0]
        const index = pair.indexOf('=')
        this.cookies.set(pair.slice(0, index), pair.slice(index + 1))
      }
      const body = await res.text()
      const advertised = res.headers.get('x-inertia-version')
      if (
        !data &&
        res.status === 409 &&
        attempt === 0 &&
        advertised &&
        advertised !== this.version
      ) {
        this.version = advertised
        continue
      }
      if (res.status >= 500) throw new Error(`HTTP ${res.status} ${path}: ${body.slice(0, 200)}`)
      return {
        status: res.status,
        body,
        headers: res.headers,
        location: res.headers.get('location'),
      }
    }
    throw new Error(`Unresolved Inertia asset version for ${path}`)
  }
}
