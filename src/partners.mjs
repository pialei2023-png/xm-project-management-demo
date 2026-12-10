// Local fictional prototype only; these guards are not server-side authorization.
const nextId=rows=>Math.max(0,...rows.map(r=>r.id))+1;
const editRole=role=>{if(role!=='manager')throw Error('当前视角不能编辑单位或项目对接人');};
const text=(value,max,label)=>{const s=String(value??'').trim();if(s.length>max)throw Error(`${label}最多 ${max} 字`);return s;};
export const partyName=p=>p?.shortName||p?.name||'未设置';
function contacts(rows=[]){
 if(!Array.isArray(rows)||rows.length>20)throw Error('每次最多登记 20 位联系人');
 return rows.map(r=>{const name=text(r.name,40,'联系人姓名'),phone=text(r.phone,40,'联系电话'),job=text(r.job,40,'职责');
  if(!name)throw Error('请填写联系人姓名，或移除空白联系人');
  if(phone&&(!/^[+\d\s()（）#-]+$/.test(phone)||phone.replace(/\D/g,'').length<3))throw Error('联系电话请填写数字，可带区号、分机或加号');
  return{name,phone,job};
 });
}
export function withPartners(state){
 const parties=[
  {id:1,name:'示例木作厂',shortName:'',kind:'company',roles:['supplier'],creditCode:'',address:'',note:'',contacts:[{name:'示例木作业务',phone:'',job:'业务'}]},
  {id:2,name:'示例软体厂',shortName:'',kind:'company',roles:['supplier'],creditCode:'',address:'',note:'',contacts:[{name:'示例软体业务',phone:'',job:'业务'}]},
  {id:3,name:'示例甲方公司',shortName:'',kind:'company',roles:['customer'],creditCode:'',address:'',note:'',contacts:[{name:'示例甲方商务',phone:'',job:'商务'}]},
 ];
 const products=state.products.map(p=>({...p,supplierId:parties.find(s=>s.name===p.supplier)?.id??null}));
 const projectParties=state.projects.map((p,i)=>({id:i+1,project:p.id,partyId:3,role:'customer',contacts:[{name:p.id===1?'示例酒店对接人':'示例项目对接人',phone:'',job:'现场'}],note:''}));
 for(const p of products){if(p.supplierId&&!projectParties.some(l=>l.project===p.project&&l.partyId===p.supplierId))projectParties.push({id:nextId(projectParties),project:p.project,partyId:p.supplierId,role:'supplier',contacts:[],note:''});}
 return{...state,products,parties,projectParties};
}
export function saveParty(state,draft,role){
 editRole(role);const old=draft.id?state.parties.find(p=>p.id===draft.id):null;
 if(draft.id&&!old)throw Error('单位不存在，请重新打开');
 const name=text(draft.name,128,'单位名称');if(!name)throw Error('请填写单位名称');
 const kind=draft.kind;if(!['company','person'].includes(kind))throw Error('请选择单位类型');
 const roles=[...new Set(draft.roles||[])];if(!roles.length||roles.some(r=>!['customer','supplier'].includes(r)))throw Error('至少选择客户或供应商一种身份');
 const creditCode=text(draft.creditCode,18,'信用代码').toUpperCase();
 if(creditCode&&!/^[0-9A-Z]{18}$/.test(creditCode))throw Error('信用代码应为 18 位字母或数字；资料未齐可先留空');
 if(state.parties.some(p=>p.id!==draft.id&&p.name===name))throw Error('已有同名单位，请编辑已有档案');
 if(creditCode&&state.parties.some(p=>p.id!==draft.id&&p.creditCode===creditCode))throw Error('信用代码已存在，请使用已有单位');
 if(old&&state.projectParties.some(l=>l.partyId===old.id&&!roles.includes(l.role)))throw Error('该身份已被项目使用，不能取消');
 const party={id:old?.id??nextId(state.parties),name,shortName:text(draft.shortName,40,'简称'),kind,roles,creditCode,address:text(draft.address,200,'地址'),note:text(draft.note,300,'备注'),contacts:contacts(draft.contacts)};
 return{...state,parties:old?state.parties.map(p=>p.id===party.id?party:p):[...state.parties,party],products:state.products.map(p=>p.supplierId===party.id?{...p,supplier:partyName(party)}:p)};
}
export function saveProjectParty(state,draft,role){
 editRole(role);const old=draft.id?state.projectParties.find(l=>l.id===draft.id):null;
 if(draft.id&&!old)throw Error('项目关联不存在');
 if(!state.projects.some(p=>p.id===draft.project)||old&&old.project!==draft.project)throw Error('项目不存在或关联不属于该项目');
 const party=state.parties.find(p=>p.id===draft.partyId);
 if(!party||!party.roles.includes(draft.role))throw Error('请选择对应类型的往来单位');
 if(old&&(old.partyId!==draft.partyId||old.role!==draft.role))throw Error('已有单位关联不能直接替换，请另行添加');
 if(state.projectParties.some(l=>l.id!==draft.id&&l.project===draft.project&&l.partyId===draft.partyId&&l.role===draft.role))throw Error('该单位已在项目中，请编辑其对接人');
 if(draft.role==='customer'&&state.projectParties.some(l=>l.id!==draft.id&&l.project===draft.project&&l.role==='customer'))throw Error('本项目已有甲方，请编辑已有甲方对接人');
 const link={id:old?.id??nextId(state.projectParties),project:draft.project,partyId:draft.partyId,role:draft.role,contacts:contacts(draft.contacts),note:text(draft.note,300,'项目对接备注')};
 return{...state,projectParties:old?state.projectParties.map(l=>l.id===link.id?link:l):[...state.projectParties,link]};
}
export function assignSupplier(state,project,ids,partyId,role){
 editRole(role);const party=state.parties.find(p=>p.id===partyId&&p.roles.includes('supplier'));
 if(!party)throw Error('请选择名录中的供应商');
 if(!ids.length||ids.some(id=>!state.products.some(p=>p.id===id&&p.project===project)))throw Error('请先选择当前项目的产品');
 let next={...state,products:state.products.map(p=>p.project===project&&ids.includes(p.id)?{...p,supplierId:partyId,supplier:partyName(party)}:p)};
 if(!next.projectParties.some(l=>l.project===project&&l.partyId===partyId&&l.role==='supplier'))next=saveProjectParty(next,{project,partyId,role:'supplier',contacts:[],note:''},role);
 return next;
}
export const partyProjects=(state,id)=>state.projects.filter(p=>state.projectParties.some(l=>l.project===p.id&&l.partyId===id));
