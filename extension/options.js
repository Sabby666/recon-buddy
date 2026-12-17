import { defaults, providers, readSettings, origin, validate, validKey } from './settings.js'

const el = id => document.getElementById(id)
const status = text => { el('status').textContent = text }
const toggles = ['copy','dns','certificates']
const endpoint = () => { el('endpoint').textContent = providers[el('provider').value] }
el('erase').onclick = async () => {
  if (!confirm('Delete all saved snapshots on this device?')) return
  try {
    await chrome.storage.local.remove('snapshots')
    el('historyStatus').textContent = ' History cleared.'
  } catch { el('historyStatus').textContent = ' Unable to clear history.' }
}
async function refresh() {
  const {credential} = await chrome.storage.session.get('credential')
  el('state').textContent = credential ? credential.provider + ' key saved' : 'Off'
}
async function clearKey() {
  await chrome.storage.session.remove('credential')
  el('key').value = ''
  await refresh()
}
el('clear').onclick = () => clearKey().then(() => status('Key cleared.'), () => status('Could not clear key.'))
el('provider').onchange = () => {
  endpoint()
  el('key').value = ''
  el('model').value = el('provider').value === 'OpenAI' ? defaults.model : 'llama-3.3-70b-versatile'
}
el('settings').onsubmit = async event => {
  event.preventDefault()
  try {
    const settings = validate({
      provider:el('provider').value, model:el('model').value.trim(),
      ...Object.fromEntries(toggles.map(id => [id,el(id).checked]))
    })
    const key = el('key').value.trim()
    if (key && !validKey(key)) return status('Enter a valid API key.')
    const provider = settings.provider
    if (key && !await chrome.permissions.request({origins:[origin(provider)]}))
      return status('Access denied. Settings unchanged.')
    const {credential} = await chrome.storage.session.get('credential')
    if (credential && credential.provider !== provider) await clearKey()
    await chrome.storage.local.set({settings})
    if (key) await chrome.storage.session.set({credential:{provider,key}})
    el('key').value = ''
    await refresh()
    status('Settings saved.')
  } catch { status('Save failed. Check model ID and browser permissions.') }
}
const settings = await readSettings().catch(() => defaults)
for (const id of toggles) el(id).checked = settings[id]
for (const id of ['provider','model']) el(id).value = settings[id]
endpoint()
await refresh()
