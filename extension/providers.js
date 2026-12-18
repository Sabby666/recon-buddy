// The user configures only the custom provider. Built-in destinations never come from storage.
const builtins = {
  OpenAI:['https://api.openai.com/v1','openai'],
  Gemini:['https://generativelanguage.googleapis.com/v1beta','gemini'],
  Groq:['https://api.groq.com/openai/v1','openai'],
  DeepSeek:['https://api.deepseek.com','openai'],
  Anthropic:['https://api.anthropic.com/v1','anthropic']
}
export const providerNames = [...Object.keys(builtins),'Custom']
export const modelID = id => typeof id==='string' && /^[a-z0-9][\w.:/-]{0,127}$/i.test(id) &&
  !/^(?:sk-|gsk_|AIza|key-)|\.\.|\/\//i.test(id)

function publicURL(value) {
  if (typeof value!=='string' || value.length>350 ||
      !/^https:\/\/[a-z0-9.-]+(?:\/[a-z0-9._~/-]*)?$/i.test(value) ||
      /\/\.{1,2}(?:\/|$)|\/\/.+\/\/|(?:sk-|gsk_|AIza)[\w-]{8}/i.test(value))
    throw Error('Use an HTTPS public DNS name and a simple path, without a port, query, credentials or fragment.')
  const url = new URL(value)
  const host = url.hostname
  if (host.length>253 || !/\.[a-z]{2,63}$/.test(host) ||
      !host.split('.').every(s=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s)) ||
      /(?:^|\.)(localhost|local|internal|intranet|lan|home|corp|private|arpa|onion|invalid|test|example|localdomain|nip\.io|sslip\.io|lvh\.me|localtest\.me)$/.test(host))
    throw Error('Use a public DNS hostname. Local names and IP literals are blocked.')
  return url
}

export function validateCustom(input) {
  if (!input || typeof input!=='object' || Object.keys(input).some(k=>!['base','list','protocol','field'].includes(k)))
    throw Error('Invalid custom configuration.')
  const {base,list='',protocol,field='id'} = input
  const root = publicURL(base)
  const normalized = root.href.replace(/\/$/,'')
  if (typeof list!=='string' || !['openai','anthropic'].includes(protocol) ||
      !['id','name','model'].includes(field)) throw Error('Check protocol and model ID field.')
  const target = publicURL(!list ? normalized+'/models' : list.startsWith('/') ? root.origin+list : list)
  if (target.origin!==root.origin) throw Error('Model list and chat must use the same origin.')
  return {base:normalized,list:target.href,protocol,field}
}

export function destination({provider,model,custom}) {
  if (!providerNames.includes(provider)) throw Error('Unknown provider.')
  const [base,protocol] = builtins[provider] ?? []
  const c = provider==='Custom' ? validateCustom(custom) : {base,protocol,list:base+'/models',field:'id'}
  if (model && (!modelID(model) || (provider==='Gemini' && !/^[\w.-]+$/.test(model))))
    throw Error('Check the model ID.')
  const chat = c.protocol==='gemini' ? '/models/'+(model || '{model}')+':generateContent' :
    c.protocol==='anthropic' ? '/messages' : '/chat/completions'
  return {...c,chat:c.base+chat,origin:new URL(c.base).origin+'/*'}
}

export function binding(settings) {
  const {base,list,protocol,field} = destination(settings)
  return JSON.stringify([settings.provider,base,list,protocol,field])
}

export function headersFor(protocol,key) {
  if (protocol==='gemini') return {'x-goog-api-key':key}
  if (protocol==='anthropic') return {'x-api-key':key,'anthropic-version':'2023-06-01'}
  if (protocol==='openai') return {Authorization:'Bearer '+key}
  throw Error('Unknown protocol.')
}

export function parseModels(config,payload) {
  const gemini = config.protocol==='gemini'
  const entries = gemini ? payload?.models : Array.isArray(payload) ? payload : payload?.data ?? payload?.models
  if (!Array.isArray(entries)) throw Error('Invalid model list.')
  const ids = new Set()
  for (const item of entries.slice(0,1000)) {
    if (gemini && (!Array.isArray(item?.supportedGenerationMethods) ||
      !item.supportedGenerationMethods.includes('generateContent'))) continue
    const id = gemini ? (typeof item.name==='string' && item.name.replace(/^models\//,'')) : item?.[config.field]
    if (modelID(id) && (!gemini || /^[\w.-]+$/.test(id))) ids.add(id)
  }
  return [...ids].sort()
}

// The same object is shown in the preview and serialized by the worker.
export function generation(settings,system,content) {
  const {model} = settings
  if (!modelID(model)) throw Error('Select a model first.')
  const {chat:url,protocol} = destination(settings)
  const user = {role:'user',content}
  if (protocol==='gemini') return {url,body:{
    systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:content}]}]
  }}
  if (protocol==='anthropic') return {url,body:{model,max_tokens:1200,system,messages:[user]}}
  return {url,body:{model,messages:[{role:'system',content:system},user]}}
}

export function responseText(protocol,payload) {
  if (protocol==='openai') {
    const text = payload?.choices?.[0]?.message?.content
    return typeof text==='string' ? text : ''
  }
  const gemini = protocol==='gemini'
  const blocks = gemini ? payload?.candidates?.[0]?.content?.parts : payload?.content
  if (!Array.isArray(blocks)) return ''
  return blocks.filter(b=>typeof b?.text==='string' && (gemini ? !b.thought : b.type==='text')).map(b=>b.text).join('\n')
}
