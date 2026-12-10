import React,{useEffect,useRef,useState} from 'react';
import {saveParty,saveProjectParty,partyName,partyProjects} from './partners.mjs';
import './partners.css';
const roleName=r=>r==='customer'?'客户':'供应商';
const emptyContact=()=>({name:'',phone:'',job:''});
const blankParty=role=>({name:'',shortName:'',kind:'company',roles:[role],creditCode:'',address:'',note:'',contacts:[]});
function Editor({title,onClose,onSubmit,error,children}){
 const ref=useRef();useEffect(()=>{ref.current.showModal();},[]);
 return <dialog className="party-dialog" ref={ref} onCancel={onClose} aria-label={title}><form onSubmit={onSubmit}>
  <div className="modal-title"><h2>{title}</h2><button className="icon-button" type="button" onClick={onClose} aria-label="关闭">×</button></div>
  <div className="modal-body">{children}{error&&<p role="alert" className="error">{error}</p>}</div>
  <footer><button className="button" type="button" onClick={onClose}>取消</button><button className="button primary" type="submit">保存</button></footer>
 </form></dialog>;
}
function ContactFields({value,onChange}){
 const change=(i,k,v)=>onChange(value.map((c,j)=>j===i?{...c,[k]:v}:c));
 return <div className="contact-fields">{value.map((c,i)=><fieldset key={i}><legend>联系人 {i+1}{i===0?' · 首选':''}</legend>
  <div className="contact-inputs"><label>姓名<input aria-label={`联系人${i+1}姓名`} required maxLength={40} value={c.name} onChange={e=>change(i,'name',e.target.value)}/></label>
  <label>联系电话<input aria-label={`联系人${i+1}电话`} type="tel" maxLength={40} value={c.phone} placeholder="可稍后补充" onChange={e=>change(i,'phone',e.target.value)}/></label>
  <label>职责<input aria-label={`联系人${i+1}职责`} maxLength={40} value={c.job} placeholder="如商务、现场、财务" onChange={e=>change(i,'job',e.target.value)}/></label></div>
  <button className="text-button" type="button" onClick={()=>onChange(value.filter((_,j)=>j!==i))}>移除联系人 {i+1}</button>
 </fieldset>)}<button className="button" type="button" disabled={value.length>=20} onClick={()=>onChange([...value,emptyContact()])}>＋ 添加联系人</button></div>;
}
function Contacts({rows}){return rows.length?<ul className="contact-lines">{rows.map((c,i)=><li key={i}><span>{c.name}{c.job&&<small> · {c.job}</small>}</span>{c.phone?<a href={'tel:'+c.phone.replace(/[^+\d#]/g,'')}>{c.phone}</a>:<small>电话待补充</small>}</li>)}</ul>:<p className="scope-note">对接人待设置</p>;}
function PartyEditor({data,initial,defaultRole='customer',onClose,onSave}){
 const [draft,setDraft]=useState(()=>structuredClone(initial||blankParty(defaultRole))),[error,setError]=useState('');
 const field=(key,value)=>setDraft(d=>({...d,[key]:value}));
 const submit=e=>{e.preventDefault();try{const next=saveParty(data,draft,'manager');onSave(next,next.parties.find(p=>p.id===draft.id)||next.parties.at(-1));}catch(e){setError(e.message);}};
 return <Editor title={initial?'编辑单位':'新建'+roleName(defaultRole)} onClose={onClose} onSubmit={submit} error={error}>
  <p className="form-help">仅虚构资料预览，刷新还原。公司常用联系人与项目对接人分别保存。</p>
  <label>单位名称<input required maxLength={128} value={draft.name} onChange={e=>field('name',e.target.value)} placeholder="填写全称"/></label>
  <div className="form-pair"><label>简称（可选）<input maxLength={40} value={draft.shortName} onChange={e=>field('shortName',e.target.value)}/></label><label>单位类型<select value={draft.kind} onChange={e=>field('kind',e.target.value)}><option value="company">企业</option><option value="person">个人 / 班组</option></select></label></div>
  <fieldset className="party-roles"><legend>合作身份（可多选）</legend>{['customer','supplier'].map(r=><label key={r}><input type="checkbox" checked={draft.roles.includes(r)} onChange={e=>field('roles',e.target.checked?[...draft.roles,r]:draft.roles.filter(v=>v!==r))}/>{roleName(r)}</label>)}</fieldset>
  <label>统一社会信用代码（可选）<input maxLength={18} autoCapitalize="characters" value={draft.creditCode} onChange={e=>field('creditCode',e.target.value)}/></label>
  <small>资料未齐可留空；仅检查基本格式，不代表工商核验。</small>
  <h3>常用联系人</h3><ContactFields value={draft.contacts} onChange={v=>field('contacts',v)}/>
  <details className="party-more"><summary>地址与备注</summary><label>地址<input maxLength={200} value={draft.address} onChange={e=>field('address',e.target.value)}/></label><label>备注<textarea maxLength={300} rows={2} value={draft.note} onChange={e=>field('note',e.target.value)}/></label></details>
 </Editor>;
}
export function PartnerDirectory({data,setData,manager,openProject}){
 const [kind,setKind]=useState('customer'),[query,setQuery]=useState(''),[editing,setEditing]=useState(undefined),[notice,setNotice]=useState('');
 const rows=data.parties.filter(p=>p.roles.includes(kind)&&[p.name,p.shortName,p.creditCode,...p.contacts.flatMap(c=>[c.name,c.phone])].some(s=>s.includes(query.trim())));
 return <><div className="page-title"><h1>客户与供应商</h1>{manager&&<button className="button primary" onClick={()=>setEditing(null)}>＋ 新建{roleName(kind)}</button>}</div>
  <div className="partner-toolbar"><div className="segments">{['customer','supplier'].map(r=><button key={r} aria-pressed={kind===r} className={kind===r?'active':''} onClick={()=>{setKind(r);setQuery('')}}>{roleName(r)}</button>)}</div><label className="search"><input aria-label="搜索往来单位" placeholder="搜索名称、联系人或电话" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
  <p className="scope-note">共 {rows.length} 家 · 点开查看资料和合作项目。项目对接人可单独设置。</p>{notice&&<p className="partner-notice" role="status">{notice}</p>}
  <div className="party-directory">{rows.map(p=>{const projects=partyProjects(data,p.id),first=p.contacts[0];return <details className="party-item" key={p.id}>
   <summary><div><strong>{partyName(p)}</strong><small>{first?first.name+(first.phone?' · '+first.phone:' · 电话待补充'):'联系人待补充'}</small></div><span>{projects.length} 个项目</span><span className="party-chevron">⌄</span></summary>
   <div className="party-detail"><div className="section-heading"><h3>单位资料</h3>{manager&&<button className="button" onClick={()=>setEditing(p)}>编辑资料</button>}</div>
    <dl className="party-facts"><dt>全称</dt><dd>{p.name}</dd><dt>信用代码</dt><dd>{p.creditCode||'待补充'}</dd><dt>类型 / 身份</dt><dd>{p.kind==='company'?'企业':'个人 / 班组'} · {p.roles.map(roleName).join('、')}</dd><dt>地址</dt><dd>{p.address||'未填写'}</dd>{p.note&&<><dt>备注</dt><dd>{p.note}</dd></>}</dl>
    <h3>常用联系人</h3><Contacts rows={p.contacts}/><h3>合作项目</h3>{projects.length?projects.map(proj=><button className="list-link" key={proj.id} onClick={()=>openProject(proj.id,'资料')}>{proj.name}<span>查看对接人 ›</span></button>):<p className="scope-note">暂无关联项目，可在项目“资料”中添加。</p>}
   </div></details>})}{!rows.length&&<p className="empty">没有匹配的{roleName(kind)}，可调整搜索{manager?'或新建档案':''}。</p>}</div>
  <p className="scope-note">金额与发票仍在项目中按权限查看；此名录不把项目总额当成供应商采购额。</p>
  {manager&&editing!==undefined&&<PartyEditor data={data} initial={editing} defaultRole={kind} onClose={()=>setEditing(undefined)} onSave={(next,p)=>{setData(next);setEditing(undefined);setQuery('');setNotice(`${partyName(p)}已保存；刷新还原。`);}}/>}
 </>;
}
function ProjectPartyEditor({data,projectId,initial,onClose,onSave}){
 const [draft,setDraft]=useState(()=>structuredClone(initial||{project:projectId,partyId:'',role:'supplier',contacts:[],note:''})),[error,setError]=useState(''),[choice,setChoice]=useState('');
 const party=data.parties.find(p=>p.id===Number(draft.partyId));
 const field=(k,v)=>setDraft(d=>({...d,[k]:v}));
 return <Editor title={initial?.id?'编辑项目对接人':'添加往来单位'} onClose={onClose} error={error} onSubmit={e=>{e.preventDefault();try{onSave(saveProjectParty(data,{...draft,partyId:Number(draft.partyId)},'manager'));}catch(e){setError(e.message);}}}>
  <p className="form-help">{data.projects.find(p=>p.id===projectId)?.name} · 只修改本项目，不改变公司常用联系人或其他项目。</p>
  <label>项目合作身份<select disabled={!!initial?.id} value={draft.role} onChange={e=>{setDraft({...draft,role:e.target.value,partyId:'',contacts:[]});setChoice('')}}><option value="customer">甲方客户</option><option value="supplier">供应商</option></select></label>
  <label>往来单位<select required disabled={!!initial?.id} value={draft.partyId} onChange={e=>{setDraft({...draft,partyId:Number(e.target.value),contacts:[]});setChoice('')}}><option value="">请选择单位</option>{data.parties.filter(p=>p.roles.includes(draft.role)).map(p=><option key={p.id} value={p.id}>{partyName(p)}</option>)}</select></label>
  <h3>本项目对接人</h3>
  {party?.contacts.length>0&&<div className="contact-copy"><label>从常用联系人带入<select value={choice} onChange={e=>setChoice(e.target.value)}><option value="">请选择联系人</option>{party.contacts.map((c,i)=><option key={i} value={i}>{c.name}{c.job?' · '+c.job:''}</option>)}</select></label><button className="button" type="button" disabled={choice===''||draft.contacts.length>=20} onClick={()=>{field('contacts',[...draft.contacts,{...party.contacts[Number(choice)]}]);setChoice('')}}>带入</button></div>}
  <ContactFields value={draft.contacts} onChange={v=>field('contacts',v)}/>
  <label>项目对接备注<textarea maxLength={300} rows={2} value={draft.note} onChange={e=>field('note',e.target.value)} placeholder="如：到货前一天联系现场收货"/></label>
 </Editor>;
}
export function ProjectPartners({data,setData,projectId,manager}){
 const [editor,setEditor]=useState(null),[notice,setNotice]=useState('');const links=data.projectParties.filter(l=>l.project===projectId);
 return <section className="section project-partners"><div className="section-heading"><h2>往来单位与对接人</h2>{manager&&<div className="actions"><button className="button" onClick={()=>setEditor({kind:'link',value:null})}>添加单位</button><button className="text-button" onClick={()=>setEditor({kind:'party'})}>新建单位</button></div>}</div>
  <p className="scope-note">外部联系人，不开通登录账号；内部负责人在“基本信息与分工”查看。</p>{notice&&<p role="status" className="partner-notice">{notice}</p>}
  {links.map(l=>{const p=data.parties.find(p=>p.id===l.partyId);return <div className="project-party" key={l.id}><div className="section-heading"><div><small>{l.role==='customer'?'甲方客户':'供应商'}</small><h3>{partyName(p)}</h3></div>{manager&&<button className="button" onClick={()=>setEditor({kind:'link',value:l})}>设置对接人</button>}</div><Contacts rows={l.contacts}/>{l.note&&<p className="scope-note">{l.note}</p>}</div>})}
  {!links.length&&<p className="empty">尚未关联客户或供应商</p>}
  {manager&&editor?.kind==='party'&&<PartyEditor data={data} defaultRole="supplier" onClose={()=>setEditor(null)} onSave={(next,p)=>{setData(next);setEditor({kind:'link',value:{project:projectId,partyId:p.id,role:p.roles[0],contacts:[],note:''}});}}/>}
  {manager&&editor?.kind==='link'&&<ProjectPartyEditor data={data} projectId={projectId} initial={editor.value} onClose={()=>setEditor(null)} onSave={next=>{setData(next);setEditor(null);setNotice('本项目对接信息已保存；其他项目不变。刷新还原。');}}/>}
 </section>;
}
