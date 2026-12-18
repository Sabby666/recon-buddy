import {api} from './platform.js'
import {providerNames,destination,validateCustom,modelID} from './providers.js'
export const providers = Object.fromEntries(providerNames.filter(n=>n!=='Custom').map(provider=>[provider,destination({provider}).chat]))
export const defaults = {
  provider: 'OpenAI', model: 'gpt-4o-mini', dns: true, certificates: true, copy: true
}

export function validate(input) {
  const {provider, model, dns, certificates, copy} = input
  if (!providerNames.includes(provider) || (model!=='' && !modelID(model)) ||
      ![dns, certificates, copy].every(x => typeof x === 'boolean') ||
      Object.keys(input).some(k=>!Object.hasOwn(defaults,k) && !(provider==='Custom' && k==='custom')))
    throw Error('Invalid settings')
  const settings = {provider,model,dns,certificates,copy}
  if (provider==='Custom') settings.custom = validateCustom(input.custom)
  destination(settings)
  return settings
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

export const readSettings = async () => validate((await api.storage.local.get('settings')).settings ?? defaults)
export const origin = provider => new URL(providers[provider]).origin + '/*'
export const validKey = key => typeof key === 'string' && /^[!-~]{8,512}$/.test(key)
