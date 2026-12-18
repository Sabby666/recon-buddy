import {api, providerAccess, sessionStore} from './platform.js'
import { defaults, readSettings, validate, validKey } from './settings.js'

import {providerNames,binding,destination} from './providers.js'

const el = id => document.getElementById(id)
const status = text => { el('status').textContent = text }
const session = await sessionStore()
const toggles = ['copy','dns','certificates']
el('erase').onclick = async () => {
  if (!confirm('Delete all saved snapshots on this device?')) return
  try {
    await api.storage.local.remove('snapshots')
    el('historyStatus').textContent = ' History cleared.'
  } catch { el('historyStatus').textContent = ' Unable to clear history.' }
}
let revision = 0
const notice = text=>{ el('discovery').textContent=text }
const custom = () => ({
  base:el('base').value.trim(),list:el('listURL').value.trim(),
  protocol:el('protocol').value,field:el('field').value
})
function current() {
  const provider=el('provider').value
  return validate({provider,model:el('model').value.trim(),
    ...Object.fromEntries(toggles.map(id=>[id,el(id).checked])),
    ...(provider==='Custom'?{custom:custom()}:{})})
}
function endpoint() {
  el('custom').hidden=el('provider').value!=='Custom'
  try {
    const cfg=destination(current())
    el('apiHost').textContent=new URL(cfg.base).hostname
    el('endpoint').textContent='Models · '+cfg.list+'\nGeneration · '+cfg.chat
    return cfg
  } catch {
    el('apiHost').textContent='Check the model or endpoint'
    el('endpoint').textContent='Use a public HTTPS base and same-origin model list.'
  }
}
async function refresh() {
  if (!session) {
    el('key').disabled=el('clear').disabled=el('discover').disabled=true
    el('state').textContent='Off'
    notice('AI disabled. Session-only storage is unavailable.')
    return
  }
  const {credential} = await session.get('credential')
  el('state').textContent = credential ? credential.provider+' key saved' : 'Off'
}
el('clear').onclick = async () => {
  revision++
  el('key').value=''
  el('models').replaceChildren()
  try {
    await session.remove('credential')
    await refresh()
    notice('Session key cleared. AI is off.')
  } catch { notice('Key removal failed. Check session storage.') }
}
function changeProvider() {
  revision++
  el('key').value=el('model').value=''
  el('models').replaceChildren()
  status('')
  if (session) notice('Review the destination and save to apply this change.')
  endpoint()
}
for (const id of ['provider','protocol','field','base','listURL']) el(id).oninput=changeProvider
el('model').oninput=endpoint
el('settings').onsubmit = async event => {
  event.preventDefault()
  const id=++revision
  status('')
  const cfg=endpoint()
  if (!cfg) return notice('Check the model ID, API base and model-list destination.')
  const settings=current()
  const key=session ? el('key').value.trim() : ''
  const discover=!!key || event.submitter===el('discover')
  if (key && (!validKey(key) || JSON.stringify(settings).includes(key))) return notice('Check the key and remove credentials from other fields.')
  el('saveSettings').disabled=el('discover').disabled=true
  try {
    if (key) {
      notice('Waiting for provider access…')
      const granted=await api.permissions.request(providerAccess(cfg.origin)).catch(()=>false)
      if (id!==revision) return
      if (!granted) return notice('Provider access denied. Settings unchanged.')
    }
    const old=session && (await session.get('credential')).credential
    if (id!==revision) return
    if (old && JSON.stringify(settings).includes(old.key)) return notice('Remove credentials from settings.')
    const keep=old?.provider===settings.provider && (old.binding===binding(settings) ||
      (!old.binding && settings.provider!=='Custom'))
    if (old && !keep) await session.remove('credential')
    if (id!==revision) return
    await api.storage.local.set({settings})
    if (id!==revision) return
    if (key) await session.set({credential:{provider:settings.provider,binding:binding(settings),key}})
    el('key').value=''
    await refresh()
    if (id!==revision) return
    status('Settings saved.')
    if (!session) return
    if (!discover) return notice('Settings saved. Reopen the popup to use the new settings.')
    if (!key && !keep) return notice('Add a session key to load models.')
    el('models').replaceChildren()
    notice('Loading available models…')
    const reply=await api.runtime.sendMessage({action:'models',binding:binding(settings)})
    if (id!==revision) return
    if (reply?.error || !Array.isArray(reply?.models)) return notice((reply?.error || 'Invalid response.')+' Enter a model ID manually.')
    for (const model of reply.models) el('models').append(new Option(model,model))
    notice(reply.models.length ? reply.models.length+' models listed. Search or type an ID, then save settings.' :
      'No compatible models listed. Enter a model ID manually.')
  } catch { if (id===revision) notice('Unable to save or load models. Check session access and permissions.') }
  finally {
    el('saveSettings').disabled=false
    el('discover').disabled=!session
  }
}
for (const name of providerNames) el('provider').add(new Option(name==='Gemini'?'Google Gemini':name,name))
const saved=await readSettings().catch(()=>defaults)
for (const id of toggles) el(id).checked=saved[id]
for (const id of ['provider','model']) el(id).value=saved[id]
if (saved.custom) {
  for (const id of ['base','protocol','field']) el(id).value=saved.custom[id]
  el('listURL').value=saved.custom.list
}
endpoint()
await refresh()
