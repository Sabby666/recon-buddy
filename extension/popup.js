import {companyExport} from './company.js'
import {companyTasks,review} from './review.js'
import {api, allowLookup, companyAccess} from './platform.js'
import {tasks} from './assistant.js'
import {report,markdown,versionLabel,snapshot,compare} from './reports.js'
import {readSettings, hostname} from './settings.js'
import {scan} from './scan.js'

const el = id => document.getElementById(id)
const write = (id,value) => { el(id).textContent = value }
const node = (tag,text) => {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}
let result, ai, pending, draft = ''
el('settings').onclick = () => api.runtime.openOptionsPage()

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
      link.onclick = async () => {
        try {
          if (!await allowLookup()) return write('status','Hostname sharing declined.')
          await api.tabs.create({url:url + encodeURIComponent(host)})
        } catch { write('status','Could not open lookup. Check browser permissions.') }
      }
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
  const items = result.technologies
  const visible = selectedFindings(items)
  const list = el('list')
  list.replaceChildren()
  list.scrollTop = 0
  write('count',visible.length === items.length ? items.length + ' found' : visible.length + ' of ' + items.length)
  if (!visible.length) {
    list.append(node('p',items.length ? 'No matches for these filters.' : 'No catalog matches. Try again once the page has finished loading.'))
    if (items.length) {
      const clear = node('button','Clear filters')
      clear.onclick = () => {
        el('search').value = el('category').value = el('group').value = ''
        filterResults()
        el('search').focus()
      }
      list.append(clear)
    }
  }
  for (const t of visible) {
    const row = document.createElement('details')
    const summary = document.createElement('summary')
    const identity = node('span','')
    identity.append(node('strong',t.name),node('span',t.category))
    const info = node('span','')
    info.append(node('span',versionLabel(t)),node('small',t.confidence))
    summary.append(identity,info)
    if (t.versions.length > 1) summary.className = 'conflict'
    row.append(summary,node('p',t.description))
    addTaxonomy(row,t)
    for (const e of t.evidence) row.append(node('code',e))
    list.append(row)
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

function companyView(company) {
  el('contacts').replaceChildren()
  write('copiedCompany','')
  for (const box of document.querySelectorAll('#redact input')) box.checked=false
  const fields=company?.fields ?? []
  el('companyData').hidden=!fields.length
  write('companyCount',company?.error ? 'Unavailable' : (company?.partial?'Partial · ':'')+fields.length+' fields')
  write('companyStatus',company?.error ? 'Company extraction failed. Refresh this page and retry.' :
    (company?.partial?'Partial sample. Some markup was invalid or exceeded limits. ':'') +
    (fields.length ? 'Page evidence only. Details may be stale or incomplete and are not independently verified.' :
      'No public organization details found on this page.'))
  for (const {kind,value,source} of fields) {
    const row=node('div','')
    row.append(node('strong',kind),node('span',value),node('p',source))
    el('contacts').append(row)
  }
}
function copyCompany(json) {
  const excluded=Array.from(document.querySelectorAll('#redact input:not(:checked)'),box=>box.value)
  const data=companyExport(result.company,excluded)
  if (!data.fields.length) return write('copiedCompany','Select a field to include.')
  return copy(json ? JSON.stringify(data,null,2) : [data.notice,...data.fields.map(f=>f.kind+' — '+f.value+' ('+f.source+')')].join('\n'),'copiedCompany')
}
el('copyCompany').onclick=()=>copyCompany(false)
el('exportCompany').onclick=()=>copyCompany(true)
el('companyAI').onclick=()=>{
  show('assistant')
  el('task').value='organization'
  el('task').onchange()
  if (!el('composer').hidden) el('task').focus()
}

function render() {
  companyView(result.company)
  const items = result.technologies
  el('intro').hidden = true
  el('overview').hidden = el('exports').hidden = el('tools').hidden = false
  write('host',result.host)
  write('title',result.title || 'Untitled page')
  write('stamp',(result.partial ? 'Partial' : 'Complete') + ' · ' + new Date(result.timestamp).toLocaleString())
  write('scan','Rescan')
  showInferences(result.inferred)
  write('limits',result.limitations[0])
  write('reportHint','Reports include all findings, even when filters are active.')
  populateFilters(items)
  filterResults()
  if (el('stack')) el('stack').disabled = !items.length
  if (!el('note').value || el('note').value === draft) {
    write('noteLabel','Editable note')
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
    const {snapshots=[]} = await api.storage.local.get('snapshots')
    const prior = snapshots.slice(0,save ? 19 : 20).filter(s => s.host === result.host && s.timestamp !== result.timestamp)
    if (save) {
      const updated = [snapshot(result),...snapshots].slice(0,20)
      await api.storage.local.set({snapshots:updated})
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

for (const [key,[label]] of Object.entries({...tasks,...companyTasks})) el('task').add(new Option(label,key))
function resetPreview() {
  pending = null
  el('confirmation').hidden = true
  write('preview','')
  write('feedback','')
}
el('composer').oninput = resetPreview
el('composer').onchange = resetPreview
el('cancel').onclick=()=>{ resetPreview(); el('review').focus() }
const companyMode = ()=>Object.hasOwn(companyTasks,el('task').value)
el('task').onchange = () => {
  resetPreview()
  el('ask').hidden = el('task').value !== 'question'
  el('versions').checked = el('task').value === 'versions'
  el('versionChoice').hidden=companyMode()
  fillChoices()
}

function fillChoices() {
  const company=companyMode()
  const items=company ? result?.company?.fields : result?.technologies
  const choices=el('choices')
  choices.replaceChildren()
  choices.classList.toggle('fields',company)
  write('choose',company?'Select exact values to share · no sources included':'Choose findings')
  if (!items?.length) return choices.append(node('p','No fields for this task.'))
  items.forEach((t,i)=>{
    const label=node('label','')
    const box=document.createElement('input')
    box.type='checkbox'
    box.value=i
    label.append(box,company?t.kind+' · '+t.value:t.name)
    choices.append(label)
  })
}

function prepareAI() {
  el('choices').replaceChildren()
  el('composer').hidden = !ai?.ready || !(result?.technologies.length || result?.company?.fields.length)
  write('ai',ai?.ready ? ai.provider : 'AI off')
  write('hint',!ai?.ready ? ai?.reason || 'Assistant unavailable. Notes work offline.' :
    el('composer').hidden ? 'Scan a page with matches to use AI.' : 'Select only public information. Preview before sending.')
  if (el('composer').hidden) return
  if (!result.technologies.length) el('task').value='organization'
  else if (!result.company?.fields.length && companyMode()) el('task').value='summary'
  el('task').onchange()
}

el('review').onclick = () => {
  resetPreview()
  const action=el('task').value
  const selected=Array.from(document.querySelectorAll('#choices input:checked'),box=>Number(box.value))
  const request={action,provider:ai.provider,model:ai.model}
  if (companyMode()) {
    request.fields=selected.map(i=>{
      const {kind,value}=result.company.fields[i]
      return {kind,value}
    })
  } else {
    request.question=action==='question'?el('question').value.trim():''
    request.findings=selected.map(i=>{
      const {name,versions}=result.technologies[i]
      return {name,versions:el('versions').checked?versions:[]}
    })
  }
  try {
    const exact=review(ai,request)
    const confirmed=JSON.stringify(exact,null,2)
    write('preview',confirmed)
    pending={action:'send',request,confirmed}
    write('destination',ai.provider+' · '+new URL(exact.url).hostname+' · '+ai.model+
      ' · Exact URL and body below. Authentication is hidden. A reply replaces the current note.')
    el('confirmation').hidden=false
    el('cancel').focus()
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
    const grant=companyAccess(message.request)
    if (grant && !await api.permissions.request(grant)) return write('feedback','Sharing permission declined. Nothing sent.')
    const reply = await api.runtime.sendMessage(message)
    if (!reply.note) return write('feedback',reply.error)
    note.value = reply.note
    write('noteLabel','AI-generated draft · editable')
    note.rows = 8
    write('feedback','AI draft · verify before use')
    note.focus()
  } catch { write('feedback','AI unavailable. Reopen the popup.') }
  finally {
    el('save').disabled = saved
    el('composer').disabled = el('scan').disabled = note.readOnly = false
  }
}

const getAI = () => api.runtime.sendMessage({action:'status'}).catch(() => null)
el('scan').onclick = async () => {
  el('scan').disabled = true
  write('scan','Scanning…')
  el('filters').hidden = true
  if (el('company').hidden) show('results')
  companyView(null)
  write('companyStatus','Reading public organization details…')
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
    const [tab] = await api.tabs.query({active:true,currentWindow:true})
    const host = hostname(tab?.url)
    if (!host) return write('status','Open a regular HTTP or HTTPS page and grant tab access.')
    result = await scan(tab.id,host)
    shortcuts(host,await readSettings().catch(()=>({})))
    render()
    await historyView()
    ai = await getAI()
    prepareAI()
  } catch { write('status','Cannot read this page. Check tab access or reopen on an unrestricted site.') }
  finally {
    el('scan').disabled = false
    if (!result) {
      write('scan','Scan current tab')
      write('companyCount','Unavailable')
      write('companyStatus',el('status').textContent)
    }
  }
}
ai = await getAI()
prepareAI()
