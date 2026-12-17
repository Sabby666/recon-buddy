export const providers = {
  OpenAI: 'https://api.openai.com/v1/chat/completions',
  Groq: 'https://api.groq.com/openai/v1/chat/completions'
}
export const defaults = {
  provider: 'OpenAI', model: 'gpt-4o-mini', dns: true, certificates: true, copy: true
}

export function validate(input) {
  const {provider, model, dns, certificates, copy} = input
  if (typeof provider !== 'string' || !Object.hasOwn(providers, provider) ||
      typeof model !== 'string' || /^(?:sk-|gsk_)/i.test(model) || !/^[\w][\w.:/-]{0,99}$/.test(model) ||
      ![dns, certificates, copy].every(x => typeof x === 'boolean')) {
    throw Error('Invalid settings')
  }
  return {provider, model, dns, certificates, copy}
}

export function hostname(address) {
  if (typeof address !== 'string' || !/^https?:\/\/[^/\\]/i.test(address) || /[\s\\\x00-\x1f]/.test(address)) return ''
  try {
    const url = new URL(address)
    const host = url.hostname.replace(/\.$/, '')
    if (url.username || url.password || host.length > 253) return ''
    return host.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ? host : ''
  } catch { return '' }
}

export const readSettings = async () => validate((await chrome.storage.local.get('settings')).settings ?? defaults)
export const origin = provider => new URL(providers[provider]).origin + '/*'
export const validKey = key => typeof key === 'string' && /^[!-~]{8,512}$/.test(key)
