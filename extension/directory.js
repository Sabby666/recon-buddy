import {directory,groups,categories} from './fingerprints.js'

const el = id => document.getElementById(id)
const pageSize = 20
let offset = 0
const records = [...directory.values()].sort((a,b)=>a.source.localeCompare(b.source))
const coverage = t => t.blocked || !t.active ? (t.shared ? 'Shared clue only' : 'Catalog only') :
  (t.requires.length || t.requiredCategories.length || t.excludes.length) ? 'Conditional rule' : 'Direct rule'
for (const name of [...groups.values()].sort()) el('findGroup').add(new Option(name,name))
for (const {id,name} of [...categories].map(([id,c])=>({id,name:c.name})).sort((a,b)=>a.name.localeCompare(b.name)))
  el('findCategory').add(new Option(name,String(id)))

function entry(t) {
  const row = document.createElement('details')
  const add = (text,tag='p') => {
    const line = document.createElement(tag)
    line.textContent = text
    row.append(line)
  }
  add(t.source+' · '+coverage(t),'summary')
  add(t.categories.join(', ')+' — '+t.groups.join(', '))
  add(t.file+' · part '+t.batch+' · '+t.active+' direct · '+t.shared+' shared')
  if (t.name!==t.source) add('Reported as '+t.name)
  if (t.blocked) add('A prerequisite has no available direct detection path.')
  if (t.related.length) add('Possible associations only · '+t.related.join(', '))
  if (t.requires.length) add('Requires '+t.requires.join(', '))
  if (t.requiredCategories.length) add('Required categories · '+t.requiredCategories.map(id=>categories.get(id).name).join(', '))
  if (t.excludes.length) add('Excluded when observed · '+t.excludes.join(', '))
  if (t.shared) add('A shared clue needs independent confirmation of the product.')
  if (t.converted>t.active+t.shared) add('An overly broad rule was disabled.')
  const reasons = Object.entries(t.skipped).map(([reason,count])=>count+' '+reason.replace('unsupported:', 'unsupported '))
  if (reasons.length) add('Skipped · '+reasons.join(', '))
  if (!t.converted && !reasons.length) add('No direct condition in the source record.')
  return row
}

function render() {
  const query = el('findTech').value.trim().toLowerCase()
  const group = el('findGroup').value
  const category = Number(el('findCategory').value)
  const filter = el('findCoverage').value
  const visible = records.filter(t=>
    (!group || t.groups.includes(group)) && (!category || t.cats.includes(category)) &&
    (!filter || coverage(t)===filter) &&
    (t.source.toLowerCase().includes(query) || t.name.toLowerCase().includes(query)))
  const page = visible.slice(offset,offset+pageSize)
  el('libraryStatus').textContent = page.length ?
    (offset+1)+'–'+(offset+page.length)+' of '+visible.length+' records' : 'No matching records.'
  el('records').replaceChildren(...page.map(entry))
  el('previousPage').disabled = offset===0
  el('nextPage').disabled = offset+page.length>=visible.length
}
for (const id of ['findTech','findGroup','findCategory','findCoverage'])
  el(id).oninput = () => { offset=0; render() }
for (const [id,step] of [['previousPage',-1],['nextPage',1]])
  el(id).onclick = () => { offset+=pageSize*step; render(); el('libraryStatus').scrollIntoView({block:'nearest'}) }
render()
