import {tasks,preview} from './assistant.js'
import {report,markdown,versionLabel,snapshot,compare} from './reports.js'
import {readSettings, hostname, providers} from './settings.js'
import {scan} from './scan.js'

const el = id => document.getElementById(id)
const write = (id,value) => { el(id).textContent = value }
const node = (tag,text) => {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}
let result, ai, pending, draft = ''
el('settings').onclick = () => chrome.runtime.openOptionsPage()

async function copy(text, target='feedback') {
  try {
    if (!text) return write(target,'Nothing to copy yet.')
    await navigator.clipboard.writeText(text)
    write(target,'Copied to clipboard.')
  } catch { write(target,'Clipboard blocked. Check browser access.') }
}
el('copyNote').onclick = () => copy(el('note').value)
el('json').onclick = () => copy(JSON.stringify(report(result),null,2),'saved')
el('md').onclick = () => copy(markdown(result),'saved')

function shortcuts(host,settings) {
  const links = el('links')
  if (settings.copy) {
    const domain = node('button','Copy host')
    domain.onclick = () => copy(host,'status')
    const stack = node('button','Copy stack')
    stack.disabled = true
    stack.id = 'stack'
    stack.onclick = () => copy(result.technologies.map(t => t.name).join(', '),'status')
    links.append(domain, stack)
  }
  if (host.includes('.') && !/^[\d.]+$/.test(host) && !/\.(local|localhost|internal)$/.test(host)) {
    for (const [enabled,label,url] of [
      [settings.dns,'DNS','https://dns.google/resolve?type=A&name='],
      [settings.certificates,'Certificates','https://crt.sh/?q=']
    ]) {
      if (!enabled) continue
      const link = node('button',label + ' ↗ ' + new URL(url).hostname)
      link.title = 'Share ' + host + ' with this external service'
      link.onclick = () => chrome.tabs.create({url:url + encodeURIComponent(host)})
      links.append(link)
    }
  }
}

function show(view) {
  for (const button of document.querySelectorAll('nav button')) {
    const selected = button.dataset.view === view
    button.setAttribute('aria-pressed',String(selected))
    el(button.dataset.view).hidden = !selected
  }
}
for (const button of document.querySelectorAll('nav button'))
  button.onclick = () => show(button.dataset.view)

const categoriesOf = t => t.categories ?? [t.category]
const groupsOf = t => t.groups ?? []

function populateFilters(items) {
  el('filters').hidden = items.length === 0
  el('search').value = ''
  for (const [id,label,values] of [
    ['group','All groups',items.flatMap(groupsOf)],
    ['category','All categories',items.flatMap(categoriesOf)]
  ]) {
    const select = el(id)
    select.replaceChildren(new Option(label,''))
    for (const value of [...new Set(values)].sort()) select.add(new Option(value,value))
    select.hidden = !values.length
  }
}

function selectedFindings(items) {
  const query = el('search').value.trim().toLowerCase()
  const group = el('group').value
  const category = el('category').value
  return items.filter(t => (!group || groupsOf(t).includes(group)) &&
    (!category || categoriesOf(t).includes(category)) && t.name.toLowerCase().includes(query))
    .sort((a,b)=>a.name.localeCompare(b.name))
}

function addTaxonomy(row,t) {
  if (categoriesOf(t).length>1) row.append(node('p','Categories · '+categoriesOf(t).join(', ')))
  if (groupsOf(t).length) row.append(node('p','Groups · '+groupsOf(t).join(', ')))
}

function filterResults() {
  if (!result) return
  const visible = selectedFindings(result.technologies)
  write('count',visible.length+' of '+result.technologies.length)
  const list = el('list')
  list.replaceChildren()
  if (!visible.length) list.append(node('p','No matching findings.'))
  for (const t of visible) {
    const details = document.createElement('details')
    const summary = node('summary',t.name+' · '+t.category)
    summary.append(node('small',t.confidence),node('span',versionLabel(t)))
    if (t.versions.length > 1) summary.className = 'conflict'
    details.append(summary,node('p',t.description))
    addTaxonomy(details,t)
    for (const e of t.evidence) details.append(node('code',e))
    list.append(details)
  }
}
el('search').oninput = el('category').onchange = el('group').onchange = filterResults

function showInferences(items) {
  el('inferences')?.remove()
  if (!items?.length) return
  const details = document.createElement('details')
  details.id = 'inferences'
  details.append(node('summary','Inferred only · '+items.length),
    node('p','Catalog associations for this scan. No direct page evidence or version. Excluded from the finding count and AI selection.'))
  for (const {name,from} of items) details.append(node('p',name+' — suggested by '+from.join(', ')))
  el('tools').prepend(details)
}

function render() {
  const items = result.technologies
  el('intro').hidden = true
  el('overview').hidden = el('exports').hidden = el('tools').hidden = false
  write('host',result.host)
  write('title',result.title || 'Untitled page')
  write('stamp',(result.partial ? 'Partial' : 'Complete') + ' · ' + new Date(result.timestamp).toLocaleString())
  showInferences(result.inferred)
  write('limits',result.limitations[0])
  write('reportHint','Reports include all findings, even when filters are active.')
  populateFilters(items)
  filterResults()
  if (el('stack')) el('stack').disabled = !items.length
  if (!el('note').value || el('note').value === draft) {
    draft = result.host + ' — ' + (items.map(t => t.name).join(', ') || 'No matches') + ' (unverified)'
    el('note').value = draft
  }
  write('status',result.gaps.join(' · '))
}

async function historyView(save=false) {
  const select = el('history')
  select.replaceChildren(new Option('Choose a snapshot',''))
  select.disabled = true
  write('diff','')
  try {
    const {snapshots=[]} = await chrome.storage.local.get('snapshots')
    const prior = snapshots.slice(0,save ? 19 : 20).filter(s => s.host === result.host && s.timestamp !== result.timestamp)
    if (save) {
      const updated = [snapshot(result),...snapshots].slice(0,20)
      await chrome.storage.local.set({snapshots:updated})
      write('saved','Saved locally. Clear history in Settings.')
    }
    prior.forEach((s,i) => select.add(new Option(new Date(s.timestamp).toLocaleString() + (s.partial ? ' · Partial' : ''),i)))
    select.disabled = !prior.length
    if (!prior.length) write('diff','No earlier snapshots for this host.')
    select.onchange = () => {
      const previous = prior[select.value]
      el('diff').replaceChildren()
      if (!previous) return
      const changes = compare(previous,result)
      if (previous.partial || result.partial) el('diff').append(node('p','Partial scan. Changes may reflect missing signals.'))
      for (const change of changes.length ? changes : ['No differences detected.'])
        el('diff').append(node('p',change))
    }
  } catch {
    write('saved','Local history unavailable. Try clearing it in Settings.')
    el('save').disabled = false
  }
}
el('save').onclick = async () => {
  el('save').disabled = el('scan').disabled = el('composer').disabled = true
  await historyView(true)
  el('scan').disabled = el('composer').disabled = false
}

for (const [key,[label]] of Object.entries(tasks)) el('task').add(new Option(label,key))
function resetPreview() {
  pending = null
  el('confirmation').hidden = true
  write('preview','')
  write('feedback','')
}
el('composer').oninput = resetPreview
el('composer').onchange = resetPreview
el('task').onchange = () => {
  resetPreview()
  el('ask').hidden = el('task').value !== 'question'
  el('versions').checked = el('task').value === 'versions'
}

function prepareAI() {
  el('choices').replaceChildren()
  el('composer').hidden = !ai?.ready || !result?.technologies.length
  write('ai',ai?.ready ? ai.provider : 'AI off')
  write('hint',!ai?.ready ? ai?.reason || 'Assistant unavailable. Notes work offline.' :
    el('composer').hidden ? 'Scan a page with matches to use AI.' : 'Only selected findings and your prompt are shared. Review before sending.')
  if (el('composer').hidden) return
  result.technologies.forEach((t,i) => {
    const label = node('label','')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.value = i
    label.append(box,t.name)
    el('choices').append(label)
  })
}

el('review').onclick = () => {
  resetPreview()
  const action = el('task').value
  const findings = Array.from(document.querySelectorAll('#choices input:checked'),box => {
    const {name,versions} = result.technologies[box.value]
    return {name,versions:el('versions').checked ? versions : []}
  })
  const request = {action,findings,provider:ai.provider,model:ai.model,
    question:action === 'question' ? el('question').value.trim() : ''}
  try {
    write('preview',preview(request))
    pending = request
    write('destination',new URL(providers[ai.provider]).hostname + ' · ' + ai.model +
      ' · Includes fixed safety instructions. A successful reply replaces the note.')
    el('confirmation').hidden = false
    el('send').focus()
  } catch (error) { write('feedback',error.message) }
}

el('send').onclick = async () => {
  if (!pending) return
  const message = pending
  resetPreview()
  const note = el('note')
  const saved = el('save').disabled
  el('save').disabled = el('composer').disabled = el('scan').disabled = note.readOnly = true
  write('feedback','Waiting for AI…')
  try {
    const reply = await chrome.runtime.sendMessage(message)
    if (!reply.note) return write('feedback',reply.error)
    note.value = reply.note
    note.rows = 8
    write('feedback','AI draft · verify before use')
    note.focus()
  } catch { write('feedback','AI unavailable. Reopen the popup.') }
  finally {
    el('save').disabled = saved
    el('composer').disabled = el('scan').disabled = note.readOnly = false
  }
}

const getAI = () => chrome.runtime.sendMessage({action:'status'}).catch(() => null)
el('scan').onclick = async () => {
  el('scan').disabled = true
  show('results')
  el('filters').hidden = true
  result = null
  resetPreview()
  prepareAI()
  el('overview').hidden = el('tools').hidden = el('exports').hidden = true
  el('intro').hidden = false
  el('save').disabled = false
  for (const id of ['list','links','saved','diff']) el(id).replaceChildren()
  write('reportHint','Scan a page to create a local report.')
  write('count','Awaiting scan')
  write('status','Reading page signals…')
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true})
    const host = hostname(tab?.url)
    if (!host) return write('status','Open a regular HTTP or HTTPS page and grant tab access.')
    result = await scan(tab.id,host)
    shortcuts(host,await readSettings().catch(()=>({})))
    render()
    await historyView()
    ai = await getAI()
    prepareAI()
  } catch { write('status','Cannot read this page. Check tab access or reopen on an unrestricted site.') }
  finally { el('scan').disabled = false }
}
ai = await getAI()
prepareAI()
