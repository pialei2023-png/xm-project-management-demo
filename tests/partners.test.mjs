import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../src/model.mjs';
import {withPartners,saveParty,saveProjectParty,assignSupplier,partyProjects} from '../src/partners.mjs';
const base=()=>withPartners(seed());
const draft=(extra={})=>({name:'示例测试公司',shortName:'测试公司',kind:'company',roles:['customer'],creditCode:'',address:'',note:'',contacts:[{name:'示例联系人',phone:'',job:'商务'}],...extra});
test('单位新增双角色、编辑保留ID，联系人信息可以待补，不改变资金',()=>{
 const s=base(),n=saveParty(s,draft({roles:['customer','supplier']}),'manager');const p=n.parties.at(-1);
 assert.deepEqual(p.roles,['customer','supplier']);assert.equal(p.contacts[0].phone,'');assert.deepEqual(n.cash,s.cash);
 const edited=saveParty(n,{...p,name:'示例测试公司更名'},'manager');assert.equal(edited.parties.length,n.parties.length);assert.equal(edited.parties.at(-1).id,p.id);assert.equal(s.parties.length,3);
});
test('拒绝空名称、重复名称或信用代码、坏号码和未知ID；个人无需信用代码',()=>{
 const s=base();for(const d of [draft({name:'  '}),draft({name:s.parties[0].name}),draft({creditCode:'123'}),draft({contacts:[{name:'示例',phone:'abc'}]}),draft({id:999}),draft({roles:[]})])assert.throws(()=>saveParty(s,d,'manager'));
 const n=saveParty(s,draft({creditCode:'000000000000000001'}),'manager');assert.throws(()=>saveParty(n,draft({name:'另一个示例',creditCode:'000000000000000001'}),'manager'));
 assert.equal(saveParty(s,draft({kind:'person',roles:['supplier']}),'manager').parties.at(-1).kind,'person');
});
test('公司常用联系人与项目联系人独立，同单位不同项目不会互相覆盖',()=>{
 const s=base();const first=s.projectParties.find(l=>l.project===1&&l.partyId===1);
 const n=saveProjectParty(s,{...first,contacts:[{name:'示例现场甲',phone:'',job:'收货'}]},'manager');
 assert.equal(n.projectParties.find(l=>l.id===first.id).contacts[0].name,'示例现场甲');
 assert.deepEqual(n.projectParties.filter(l=>l.project!==1),s.projectParties.filter(l=>l.project!==1));assert.deepEqual(n.parties,s.parties);
 const changed=saveParty(n,{...n.parties[0],contacts:[{name:'示例常用乙',phone:'',job:'业务'}]},'manager');assert.equal(changed.projectParties.find(l=>l.id===first.id).contacts[0].name,'示例现场甲');
});
test('项目关系校验：有效项目、单位角色、重复关联和每项目唯一甲方',()=>{
 const s=base();const d={project:3,partyId:1,role:'supplier',contacts:[],note:''};
 assert.equal(saveProjectParty(s,d,'manager').projectParties.at(-1).project,3);
 for(const patch of [{project:999},{partyId:999},{role:'customer'},{project:1},{id:999}])assert.throws(()=>saveProjectParty(s,{...d,...patch},'manager'));
 const n=saveParty(s,draft(),'manager');assert.throws(()=>saveProjectParty(n,{...d,project:1,role:'customer',partyId:n.parties.at(-1).id},'manager'));
});
test('供应商更名和新分配均保持编号关系，项目统计去重，不更改历史发票名称',()=>{
 const s=base(),n=saveParty(s,{...s.parties[0],shortName:'更名示例厂'},'manager');
 assert.equal(n.products[0].supplierId,1);assert.equal(n.products[0].supplier,'更名示例厂');assert.equal(partyProjects(n,1).length,2);assert.deepEqual(n.invoices,s.invoices);
 assert.throws(()=>assignSupplier(n,3,[3],1,'manager'));
});
test('新建供应商可分配产品，随后出现在项目对接人中；现场视角不可编辑',()=>{
 const s=base(),n=saveParty(s,draft({roles:['supplier']}),'manager'),id=n.parties.at(-1).id;
 const a=assignSupplier(n,1,[1],id,'manager');assert.equal(a.products[0].supplierId,id);assert.ok(a.projectParties.some(l=>l.project===1&&l.partyId===id));
 assert.throws(()=>assignSupplier(n,2,[1],id,'manager'));assert.throws(()=>assignSupplier(n,1,[1],3,'manager'));
 assert.throws(()=>saveParty(s,draft(),'field'));assert.throws(()=>assignSupplier(n,1,[1],id,'field'));assert.throws(()=>saveProjectParty(s,{project:3,partyId:1,role:'supplier',contacts:[]},'field'));
});
