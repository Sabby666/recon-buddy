import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {extractCompany,companyExport} from '../extension/company.js'
import {snapshot,report} from '../extension/reports.js'
import {review,companyDraft,companyTasks} from '../extension/review.js'

function extract({schema=[],links=[],meta=[],regions=[]}={}) {
  const location=new URL('https://demo.example/about')
  const elements = links.map(([href,area=true,hidden=false,personal=false])=>({
    checkVisibility:()=>!hidden, getAttribute:()=>href,
    closest:s=>s.includes('Person') ? personal : area
  }))
  const document={
    querySelectorAll(s) {
      if (s.startsWith('script')) return schema.map(x=>({textContent:typeof x==='string'?x:JSON.stringify(x)}))
      if (s.startsWith('meta')) return meta.map(([property,content])=>({getAttribute:()=>property,content}))
      if (s==='a[href]') return elements
      return regions.map(lines=>({lines,closest:()=>null,checkVisibility:()=>true}))
    },
    createTreeWalker(area) {
      const nodes=area.lines.map(data=>({data,length:data.length,
        parentElement:{closest:()=>null,checkVisibility:()=>true}}))
      return {nextNode:()=>nodes.shift()}
    }
  }
  return structuredClone(runInNewContext('('+extractCompany.toString()+')()', {document,location,URL}))
}
const business = {'@type':'LocalBusiness',name:'Sample Cooperative',description:'Public library',
  email:'Hello@DEMO.example',telephone:'+1 (202) 555-0112',url:'https://demo.example/?tracking=secret',
  address:{'@type':'PostalAddress',streetAddress:'10 Example Road',addressLocality:'Example City'},
  sameAs:['https://www.linkedin.com/company/sample/?tracker=secret','https://github.com/sample','https://github.com/sample/repo'],
  employee:{'@type':'Person',email:'private@demo.example'},
  contactPoint:[{'@type':'Person',telephone:'55512341234'},{'@type':'ContactPoint',email:'support@demo.example'}]}
const result=extract({
  schema:[{'@graph':[business,{'@type':'Person',email:'personal@demo.example',address:'Private address'}]}],
  links:[['mailto:hello@demo.example?cc=private@demo.example'],['tel:+12025550112'],['https://linkedin.com/company/sample'],
    ['/contact?private=secret'],['javascript:alert(1)'],['https://other.example/contact'],['https://github.com.evil.example/sample'],
    ['https://user:pass@x.com/demo'],['https://twitter.com/sample'],['https://x.com/sample/'],['https://facebook.com/sharer.php?u=x'],
    ['mailto:hidden@demo.example',true,true],['mailto:person@demo.example',true,false,true],['mailto:individual@demo.example',false]],
  regions:[['Office: +1 202 555 0112','Contact info@demo.example','personal@demo.example']],
  meta:[['og:site_name','Sample Cooperative']]
})
const values=k=>result.fields.filter(f=>f.kind===k).map(f=>f.value)
assert.equal(result.partial,false)
assert.deepEqual(values('Email'),['hello@demo.example','support@demo.example','info@demo.example'])
assert.deepEqual(values('Phone'),['+12025550112'])
assert.deepEqual(values('Address'),['10 Example Road, Example City'])
assert.deepEqual(values('Website'),['https://demo.example'])
assert.deepEqual(values('Contact page'),['https://demo.example/contact'])
assert.deepEqual(values('Social'),['https://linkedin.com/company/sample','https://github.com/sample','https://x.com/sample'])
assert.equal(values('Name').length,1)
assert.ok(result.fields.every(f=>f.source))
assert.doesNotMatch(JSON.stringify(result),/private|personal|hidden|javascript|secret|individual|pass@/i)
assert.equal(extract({schema:['{', '[1,null,{}]', 'x'.repeat(65537)]}).partial,true)
assert.equal(extract({links:Array(351).fill(['mailto:info@demo.example'])}).partial,true)
assert.deepEqual(extract({schema:[{'@type':'Person',publisher:business},{'@type':'Product',author:business},
  {'@type':'Organization',email:'bad',telephone:'not a phone',url:'javascript:bad',
    name:'hidden@demo.example',address:{'@type':'Person',name:'Secret'}}]}).fields.map(f=>f.kind),['Type'])
const redacted=companyExport(result,['Email','Phone','Address','Social'])
assert.doesNotMatch(JSON.stringify(redacted),/@demo|555|Road|linkedin|github/)
const scan={host:'demo.example',company:result,technologies:[]}
for (const fn of [snapshot,report]) assert.doesNotMatch(JSON.stringify(fn(scan)),/Cooperative|@demo|555|Road|linkedin/)
const config={provider:'OpenAI',model:'fixture'}
for (const action of Object.keys(companyTasks)) {
  const fields=[{kind:'Name',value:'Sample Cooperative'}]
  const req={...config,action,fields}
  assert.throws(()=>review(config,{...req,fields:[]}))
  assert.throws(()=>review(config,{...req,fields:[result.fields[0]]}))
  assert.throws(()=>review(config,{...req,fields:[{kind:'HTML',value:'bad'}]}))
  assert.throws(()=>review(config,{...req,host:'demo.example'}))
  const exact=JSON.stringify(review(config,req))
  assert.match(exact,/Sample Cooperative/)
  assert.doesNotMatch(exact,/demo\.example|555|Road|JSON-LD/)
  const draft=companyDraft(req,'{"fields":[1],"category":"Retail"}')
  assert.match(draft,/Sample Cooperative/)
  assert.doesNotMatch(draft,/Retail/)
  assert.throws(()=>companyDraft(req,'{"fields":[2]}'))
  assert.throws(()=>companyDraft(req,'{"fields":[1],"email":"invented@demo.example"}'))
}
console.log('Company extraction, limits, exclusions, redaction, previews and constrained drafts passed.')
