import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, cents, moneyText, periodBounds, summarize, projectTotals, filterProjects, assignProducts, recordMoney, upcoming, dashboardItems } from '../src/model.mjs';

test('十进制金额解析拒绝负数、超精度和浮点输入', () => {
  assert.equal(cents('100.05'), 10005n);
  for (const v of ['1.001', '-2', 'NaN', 'Infinity', 1.2]) assert.throws(() => cents(v));
  assert.equal(moneyText(10005n), '100.05');
});
test('月份、最近7天和30天包含当天；全部不限制；自选反向日期拒绝', () => {
  assert.deepEqual(periodBounds('本月', '2026-10'), ['2026-10-01','2026-10-31']);
  assert.deepEqual(periodBounds('最近7天'), ['2026-10-07','2026-10-13']);
  assert.deepEqual(periodBounds('最近30天'), ['2026-09-14','2026-10-13']);
  assert.deepEqual(periodBounds('全部'), ['', '']);
  assert.throws(() => periodBounds('自选日期', '', '2026-10-14','2026-10-01'));
});
test('本月签约、已收、已付和净流入分别按来源重算', () => {
  const v = summarize(seed(), ['2026-10-01','2026-10-31']);
  assert.equal(v.signed, 180000000n); assert.equal(v.received,62000000n);
  assert.equal(v.paid,38000000n); assert.equal(v.net,24000000n);
});
test('项目金额不限月；搜索和状态可叠加；空结果不回退全部', () => {
  assert.equal(projectTotals(seed(),1).received,60000000n);
  assert.equal(projectTotals(seed(),1).due,40000000n);
  assert.equal(filterProjects(seed().projects,'酒店','安装中').length,1);
  assert.equal(filterProjects(seed().projects,'不存在','全部状态').length,0);
});
test('供应商和到货批量分配仅影响当前项目勾选产品', () => {
  const state=seed(); const next=assignProducts(state,1,[1,2],{supplier:'示例软体厂',date:'2026-10-20'});
  assert.equal(next.products.find(p=>p.id===1).supplier,'示例软体厂');
  assert.equal(next.products.find(p=>p.id===3).date,'2026-10-16');
  assert.equal(state.products.find(p=>p.id===1).supplier,'示例木作厂');
  assert.throws(()=>assignProducts(state,2,[1],{supplier:'示例软体厂'}));
  assert.throws(()=>assignProducts(state,1,[],{supplier:'示例软体厂'}));
});
test('已收与申请独立：记费用及付款申请不增加实际支出，收款不能超过欠款',()=>{
  const state=seed(); const next=recordMoney(state,1,'expense','120.30','差旅费','field');
  assert.equal(summarize(next,['','']).paid,summarize(state,['','']).paid);
  assert.equal(next.requests.at(-1).amount,'120.30');
  assert.throws(()=>recordMoney(state,1,'receipt','1','首款','field'));
  assert.throws(()=>recordMoney(state,1,'receipt','400001','尾款','manager'));
  assert.throws(()=>recordMoney(state,1,'expense','0','差旅费','manager'));
  const received=recordMoney(state,1,'receipt','200000','进度款','manager');
  assert.equal(projectTotals(received,1).due,20000000n);
});
test('项目概览排期从当前清单重算，不保留修改前的到货日期',()=>{
 const next=assignProducts(seed(),1,[1,2],{date:'2026-10-20'});
 const rows=upcoming(next,1);
 assert.equal(rows.some(r=>r.date==='2026-10-13'),false);
 assert.ok(rows.find(r=>r.date==='2026-10-20'&&r.label.includes('床头柜')));
 assert.ok(rows.find(r=>r.label==='安装验收'));
});
test('总览节点汇总未来7天，排除已完成项目及已到货产品，并指向所属项目',()=>{
 const state=seed();const rows=dashboardItems(state,'manager').nodes;
 assert.deepEqual(rows.map(r=>r.date),['2026-10-13','2026-10-15','2026-10-16','2026-10-18']);
 assert.equal(rows.at(-1).project,2);
 assert.ok(rows.every(r=>r.projectName&&r.date>='2026-10-13'));
 const changed=assignProducts(state,1,[1,2],{date:'2026-10-20'});
 assert.equal(dashboardItems(changed,'manager').nodes.some(r=>r.label.includes('床头柜')),false);
 state.projects[0].status='已完成';
 assert.ok(dashboardItems(state,'manager').nodes.every(r=>r.project!==1));
});
test('总览待处理仅含待审批，现场员工只见自己的申请，空态不补造记录',()=>{
 const state=seed();state.requests.push({id:2,project:1,owner:'示例负责人',status:'待审批'},{id:3,project:1,owner:'示例员工',status:'已完成'});
 assert.equal(dashboardItems(state,'manager').requests.length,2);
 assert.deepEqual(dashboardItems(state,'field').requests.map(r=>r.id),[1]);
 state.requests=[];assert.deepEqual(dashboardItems(state,'manager').requests,[]);
});
