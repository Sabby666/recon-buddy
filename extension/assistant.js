import {catalog,validVersion} from './catalog.js'

import {importedNames} from './fingerprints.js'

const allowedNames = new Set([...catalog.map(t=>t.name),...importedNames])
export const tasks = {
  summary:['Summarize findings','Summarize the observations in plain language.'],
  relationships:['Explain the stack','Explain each role and label possible relationships as guesses.'],
  checks:['Suggest manual checks','Suggest only manual review of public headers or vendor support dates.'],
  versions:['Explain version clues','Explain the reported version clues, gaps and conflicts without choosing a winner.'],
  report:['Draft Markdown report','Write a short Markdown report with observations, uncertainties and manual review ideas.'],
  question:['Ask a follow-up','Answer only from the selected observations. Decline unrelated or unsafe requests.']
}
const exact = (obj,keys) => obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).length === keys.length && keys.every(k=>Object.hasOwn(obj,k))

export function preview({action,findings,question,provider,model,...other}) {
  if (Object.keys(other).length || typeof action !== 'string' || !Object.hasOwn(tasks,action) ||
      typeof provider !== 'string' || typeof model !== 'string') throw Error('Invalid request.')
  if (!Array.isArray(findings) || !findings.length || findings.length > 50)
    throw Error('Select between 1 and 50 findings.')
  const seen = new Set()
  for (const item of findings) {
    if (!exact(item,['name','versions']) || seen.has(item.name) ||
        !allowedNames.has(item.name) || !Array.isArray(item.versions) ||
        item.versions.length > 12 || !item.versions.every(validVersion))
      throw Error('Invalid finding or too many version clues.')
    seen.add(item.name)
  }
  if (typeof question !== 'string' || (action === 'question' ? !question.trim() : question !== '') ||
      question.length > 300 || /\b(?:sk-|gsk_)|\b(?:\d{1,3}\.){3}\d{1,3}\b/i.test(question) || /[@/:\\]|[a-z0-9]\.[a-z]{2,}|[\x00-\x1f]/i.test(question.replace(/\b(?:Next|Chart|Alpine)\.js\b/gi,'')))
    throw Error('Enter a short question without addresses, URLs or private data.')
  return tasks[action][1] + (question ? '\nQuestion — ' + question : '') + '\n' +
    findings.map(({name,versions}) => name + (versions.length ? ' · ' + versions.join(', ') : '')).join('\n')
}

// Prefer the longest catalog name so "Google Analytics 4" stays one observation.
const names = catalog.map(t => t.name).sort((a,b)=>b.length-a.length)
const mentioned = new RegExp('\\b(?:' + names.map(n=>n.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|') + ')\\b','gi')

export function grounded(note, findings) {
  const selected = new Set(findings.map(f=>f.name.toLowerCase()))
  const versions = new Set(findings.flatMap(f=>f.versions))
  return (note.match(mentioned) || []).every(name=>selected.has(name.toLowerCase())) &&
    (note.match(/\d+(?:\.\d+)+/g) || []).every(v=>versions.has(v)) &&
    !/\b(?:nginx|node\.js|apache http server|vulnerabilit(?:y|ies)|CVE-\d+)\b/i.test(note)
}
