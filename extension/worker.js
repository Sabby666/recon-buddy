import {api,providerAccess,companyAccess,sessionStore} from './platform.js'
import {readSettings,validKey} from './settings.js'
import {binding,destination,headersFor,parseModels,responseText} from './providers.js'
import {grounded} from './assistant.js'
import {review,companyDraft,companyTasks} from './review.js'

async function jsonResponse(response) {
  const reader = response.body?.getReader()
  if (!reader) throw Error()
  let length=0, text=''
  const decoder = new TextDecoder()
  while (true) {
    const {value,done}=await reader.read()
    if (done) break
    if ((length+=value.length)>2000000) { await reader.cancel(); throw Error() }
    text+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(text+decoder.decode())
}

const errors = {
  401:'Authentication failed. Check the key.',
  403:'Access refused by the provider. Check account permissions.',
  429:'Rate limited. Wait before trying again.'
}

async function handle(message,options) {
  if (!message || typeof message!=='object' || Array.isArray(message)) return {error:'Invalid request.'}
  const listing = message.action==='models'
  if (listing!==options || (listing && Object.keys(message).length!==2) ||
      (message.action==='status' && Object.keys(message).length!==1))
    return {error:'Invalid request.'}
  const settings = await readSettings()
  if (listing && message.binding!==binding(settings)) return {error:'Provider settings changed. Reload Settings.'}
  const {provider,model} = settings
  const config = destination(settings)
  const session = await sessionStore()
  if (!session) {
    const reason = 'AI disabled. Session-only storage is unavailable.'
    return {ready:false,reason,error:reason}
  }
  const {credential} = await session.get('credential')
  const bound = credential?.provider===provider && validKey(credential.key) &&
    (credential.binding===binding(settings) || (!credential.binding && provider!=='Custom'))
  const granted = bound && await api.permissions.contains(providerAccess(config.origin))
  const reason = !bound ? 'Add a session key in Settings.' : !granted ? 'Provider permission denied. Check Settings.' :
    !model ? 'Choose a model in Settings.' : ''
  if (message.action==='status') return {ready:!reason,reason,provider,model,...(settings.custom ? {custom:settings.custom} : {})}
  if (!granted || (!listing && !model)) return {error:reason}
  const key = credential.key
  const headers = headersFor(config.protocol,key)
  let url=config.list, body
  if (!listing) {
    let expected
    try { expected=review(settings,message.request) } catch { return {error:'Invalid request. Review your selection.'} }
    if (message.action!=='send' || Object.keys(message).length!==3 ||
        message.confirmed!==JSON.stringify(expected,null,2))
      return {error:'Preview changed. Reopen and review before sending.'}
    const extra = companyAccess(message.request)
    if (extra && !await api.permissions.contains(extra)) return {error:'Sharing permission denied.'}
    url=expected.url
    body=JSON.stringify(expected.body)
    headers['Content-Type']='application/json'
  }
  if (url.includes(key) || body?.includes(key)) return {error:'Check your input.'}
  const response = await fetch(url,{
    method:listing?'GET':'POST',headers,body,credentials:'omit',redirect:'error',
    cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(22000)
  })
  if (!response.ok) return {error:'Provider error ('+response.status+'). '+(errors[response.status] || 'Check the endpoint, model and account.')}
  try {
    const payload = await jsonResponse(response)
    if (listing) {
      const models = parseModels(config,payload).filter(id=>!id.includes(key))
      return {models}
    }
    const note = responseText(config.protocol,payload)
    if (!note.trim() || note.length>4000 || note.includes(key)) throw Error()
    if (Object.hasOwn(companyTasks,message.request.action))
      return {note:companyDraft(message.request,note)}
    if (/\x60{3}|https?:|<script|\b(?:payload|exploit|bypass|vulnerable)\b/i.test(note)) throw Error()
    if (!grounded(note,message.request.findings))
      return {error:'Reply fell outside the selected observations. Try a narrower request.'}
    return {note:note.trim()}
  } catch (error) {
    if (error?.name==='TimeoutError') throw error
    return {error:'Empty, invalid or unsupported provider response.'}
  }
}

const manifest = api.runtime.getManifest()
const page = path=>new URL(path,api.runtime.getURL('')).href
const popupURL = page(manifest.action.default_popup)
const optionsURL = page(manifest.options_page ?? manifest.options_ui.page)
api.runtime.onMessage.addListener((message,sender,reply)=>{
  if (sender.id!==api.runtime.id || ![popupURL,optionsURL].includes(sender.url) || sender.tab?.url?.startsWith('http')) return
  if ((sender.url===optionsURL)!==(message?.action==='models')) return
  handle(message,sender.url===optionsURL).then(reply, error=>reply({error:error?.name==='TimeoutError' ?
    'Provider timed out.' : 'Request failed. Check connection, redirects and permissions.'}))
  return true
})
