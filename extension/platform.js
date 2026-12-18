// Both targets provide promise-based APIs, Firefox via the browser namespace.
export const api = globalThis.browser ?? globalThis.chrome
const firefox = api?.runtime.getURL('').startsWith('moz-extension://')

export function providerAccess(origin) {
  const permissions = {origins:[origin]}
  if (firefox) permissions.data_collection = ['authenticationInfo','websiteContent']
  return permissions
}

export function allowLookup() {
  return !firefox || api.permissions.request({data_collection:['browsingActivity']})
}

export async function sessionStore() {
  try {
    const session = api.storage.session
    if (!session?.set || !session.remove) return null
    // Check that the API is usable before enabling the key input.
    await session.get([])
    return session
  } catch { return null }
}

export function companyAccess(request) {
  if (!firefox || !request.fields) return null
  const types = ['personallyIdentifyingInfo']
  if (request.fields.some(f=>['Website','Contact page','Social'].includes(f.kind))) types.push('browsingActivity')
  return {data_collection:types}
}
