export function versionLabel({versions}) {
  if (!versions.length) return 'Version not detected.'
  return versions.length === 1 ? versions[0] : 'Conflicting versions · ' + versions.join(' / ')
}

// Titles can contain personal information. Keep them in the popup only.
export function report({host,timestamp,partial,gaps,limitations,technologies,inferred=[]}) {
  return {host,timestamp,partial,gaps,limitations,inferred,technologies:technologies.map(t => ({
    ...t, versionStatus:versionLabel(t)
  }))}
}

export function markdown(scan) {
  const data = report(scan)
  const lines = ['# Recon Buddy · ' + data.host, '', data.timestamp,
    data.partial ? 'Partial scan — ' + data.gaps.join(', ') : 'Complete scan', '', '## Findings']
  if (!data.technologies.length) lines.push('No catalog matches.')
  for (const t of data.technologies) {
    lines.push('', '### ' + t.name.replaceAll('<','&lt;') + ' · ' + (t.categories ?? [t.category]).join(', '), '',
      ...(t.groups?.length ? ['- Groups — ' + t.groups.join(', ')] : []),
      '- Version — ' + t.versionStatus, '- Confidence — ' + t.confidence,
      '- ' + t.description, ...t.evidence.map(e => '- Evidence — `' + e + '`'))
  }
  if (data.inferred.length) {
    lines.push('', '## Inferred associations', '', 'No direct evidence or version was observed for these suggestions.')
    for (const {name,from} of data.inferred)
      lines.push('- ' + name.replaceAll('<','&lt;') + ' — suggested by ' + from.join(', ').replaceAll('<','&lt;'))
  }
  return [...lines, '', '## Limitations', ...data.limitations.map(l => '- ' + l)].join('\n')
}

export function snapshot({host,timestamp,partial,technologies}) {
  return {host,timestamp,partial,technologies:technologies.map(({name,versions,evidence,categories,groups}) =>
    ({name,versions,evidence,...(groups ? {categories,groups} : {})}))}
}

export function compare(previous,current) {
  if (previous.host !== current.host) throw Error('Different hosts')
  const changes = []
  for (const t of current.technologies) {
    const old = previous.technologies.find(x => x.name === t.name)
    if (!old) changes.push('Added · ' + t.name)
    else {
      const diff = []
      if (versionLabel(old) !== versionLabel(t)) diff.push(versionLabel(old) + ' → ' + versionLabel(t))
      for (const e of old.evidence) if (!t.evidence.includes(e)) diff.push('− ' + e)
      for (const e of t.evidence) if (!old.evidence.includes(e)) diff.push('+ ' + e)
      if (diff.length) changes.push('Changed · ' + t.name + '\n' + diff.join('\n'))
    }
  }
  for (const t of previous.technologies)
    if (!current.technologies.some(x => x.name === t.name)) changes.push('Removed · ' + t.name)
  return changes
}
