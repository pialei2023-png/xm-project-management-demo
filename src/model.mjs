export const TODAY='2026-10-13';
export function cents(v){if(typeof v!=='string'||!/^\d{1,12}(\.\d{1,2})?$/.test(v))throw Error('请输入有效金额，最多两位小数'); const [a,b='']=v.split('.');return BigInt(a)*100n+BigInt(b.padEnd(2,'0'));}
export function moneyText(v){const neg=v<0n;v=neg?-v:v;return `${neg?'-':''}${v/100n}${v%100n?'.'+String(v%100n).padStart(2,'0'):''}`;}
export function wan(v){return Number(v)/1000000;}
export function periodBounds(period,month='2026-10',start='',end=''){
 if(period==='全部')return ['',''];
 if(period==='本月'){if(!/^\d{4}-\d{2}$/.test(month))throw Error('请选择月份');const [y,m]=month.split('-').map(Number);if(m<1||m>12)throw Error('月份无效');return [`${month}-01`,`${month}-${new Date(Date.UTC(y,m,0)).getUTCDate()}`];}
 if(period==='自选日期'){if(!start||!end||start>end)throw Error('请选择有效的起止日期');return[start,end];}
 const d=new Date(TODAY+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(period==='最近7天'?6:29));return[d.toISOString().slice(0,10),TODAY];
}
export const within=(date,[start,end])=>(!start||date>=start)&&(!end||date<=end);
export const filterProjects=(projects,q,status)=>projects.filter(p=>p.name.includes(q.trim())&&(status==='全部状态'||p.status===status));
export function summarize(state,bounds){const sum=(rows)=>rows.reduce((a,r)=>a+cents(r.amount),0n);const received=sum(state.cash.filter(r=>r.type==='in'&&within(r.date,bounds)));const paid=sum(state.cash.filter(r=>r.type==='out'&&within(r.date,bounds)));return{signed:sum(state.projects.filter(r=>within(r.signed,bounds))),received,paid,net:received-paid};}
export function projectTotals(state,id){const project=state.projects.find(p=>p.id===id);const cash=state.cash.filter(r=>r.project===id);const received=cash.filter(r=>r.type==='in').reduce((a,r)=>a+cents(r.amount),0n);const paid=cash.filter(r=>r.type==='out').reduce((a,r)=>a+cents(r.amount),0n);return{contract:cents(project.amount),received,paid,due:cents(project.amount)-received};}
export function assignProducts(state,project,ids,patch){if(!ids.length||ids.some(id=>!state.products.find(p=>p.id===id&&p.project===project)))throw Error('请先选择当前项目的产品');return{...state,products:state.products.map(p=>p.project===project&&ids.includes(p.id)?{...p,...patch}:p)};}
export function upcoming(state,project){
 const groups=new Map();
 for(const p of state.products.filter(p=>p.project===project&&p.date&&p.status!=='已到货')){if(!groups.has(p.date))groups.set(p.date,[]);groups.get(p.date).push(p);}
 const arrivals=[...groups].map(([date,items])=>({id:'arrival-'+date,date,label:items.map(p=>p.name).join('、')+'到货',detail:items.map(p=>`${p.qty}${p.unit}`).join(' + ')+' · '+[...new Set(items.map(p=>p.supplier))].join('、'),status:items.every(p=>p.status==='待到货')?'待到货':'待确认'}));
 return [...arrivals,...state.milestones.filter(m=>m.project===project&&m.label.includes('验收'))].sort((a,b)=>a.date.localeCompare(b.date));
}
export function dashboardItems(state,role){
 const end=new Date(TODAY+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+6);
 const nodes=state.projects.filter(p=>p.status!=='已完成').flatMap(p=>upcoming(state,p.id).map(n=>({...n,project:p.id,projectName:p.name}))).filter(n=>within(n.date,[TODAY,end.toISOString().slice(0,10)])).sort((a,b)=>a.date.localeCompare(b.date));
 const requests=state.requests.filter(r=>r.status==='待审批'&&(role==='manager'||r.owner==='示例员工'));
 return{nodes,requests};
}
export function recordMoney(state,project,type,amount,label,role){const value=cents(amount);if(value<=0n)throw Error('金额需大于 0');if(type==='receipt'&&role!=='manager')throw Error('当前角色不能登记收款');if(type==='receipt'&&value>projectTotals(state,project).due)throw Error('收款金额不能超过待收款');if(type==='receipt')return{...state,cash:[...state.cash,{id:Date.now(),project,date:TODAY,type:'in',amount,label,owner:'示例负责人'}]};return{...state,requests:[...state.requests,{id:Date.now(),project,kind:type,amount,label,owner:role==='field'?'示例员工':'示例负责人',status:'待审批',date:TODAY}]};}
export function seed(){return{
 projects:[{id:1,name:'云栖酒店家具项目',city:'杭州',status:'安装中',amount:'1000000',signed:'2026-10-01',next:'10月15日 安装验收',owner:'示例负责人'},{id:2,name:'南苑办公楼项目',city:'南京',status:'生产中',amount:'600000',signed:'2026-09-02',next:'10月18日 首批到货',owner:'示例负责人'},{id:3,name:'湖畔公寓项目',city:'苏州',status:'待发货',amount:'300000',signed:'2026-09-08',next:'10月14日 首批发货',owner:'示例负责人'},{id:4,name:'城西接待中心',city:'杭州',status:'已完成',amount:'800000',signed:'2026-10-02',next:'10月30日 质保金',owner:'示例负责人'}],
 cash:[...[[1,'380000'],[3,'30000'],[4,'620000']].map(([project,amount],i)=>({id:i+1,project,amount,date:'2026-09-28',type:'in',label:'合同定金',owner:'示例财务'})),...[[1,'220000'],[2,'180000'],[3,'120000'],[4,'100000']].map(([project,amount],i)=>({id:i+4,project,amount,date:'2026-10-09',type:'in',label:'进度款',owner:'示例财务'})),...[[1,'140000'],[2,'120000'],[3,'60000'],[4,'60000']].map(([project,amount],i)=>({id:i+8,project,amount,date:'2026-10-10',type:'out',label:'供应商定金',owner:'示例财务'}))],
 products:[{id:1,project:1,name:'标准客房床头柜',spec:'500 × 400 × 550 mm · 胡桃木',qty:40,unit:'件',supplier:'示例木作厂',date:'2026-10-13',status:'待到货',image:'nightstand'},{id:2,project:1,name:'客房书桌',spec:'1200 × 600 × 750 mm · 胡桃木',qty:20,unit:'件',supplier:'示例木作厂',date:'2026-10-13',status:'待到货',image:'desk'},{id:3,project:1,name:'接待区沙发',spec:'1800 × 850 × 800 mm · 布艺',qty:4,unit:'组',supplier:'示例软体厂',date:'2026-10-16',status:'生产中',image:'sofa'},{id:4,project:1,name:'餐厅木椅',spec:'450 × 480 × 820 mm · 胡桃木',qty:60,unit:'把',supplier:'示例木作厂',date:'2026-10-12',status:'已到货',image:'chair'},{id:5,project:2,name:'办公书桌',spec:'1200 × 600 × 750 mm',qty:30,unit:'件',supplier:'示例木作厂',date:'2026-10-18',status:'生产中',image:'desk'}],
 schedule:[{id:1,project:1,date:'2026-10-15',label:'收进度款',amount:'200000',type:'in'},{id:2,project:2,date:'2026-10-16',label:'付供应商发货款',amount:'120000',type:'out'},{id:3,project:4,date:'2026-10-30',label:'收质保金',amount:'80000',type:'in'}],
 milestones:[{id:1,project:1,date:'2026-10-13',label:'床头柜、书桌到货',detail:'60 件 · 示例木作厂',status:'待到货'},{id:2,project:1,date:'2026-10-15',label:'安装验收',detail:'示例现场负责人',status:'待确认'},{id:3,project:2,date:'2026-10-18',label:'首批到货',detail:'30 件 · 示例木作厂',status:'生产中'}],
 photos:[{id:1,project:1,title:'客房床头柜到货检查',owner:'示例员工',time:'10月12日 14:20',image:'nightstand'}],
 invoices:[{id:1,project:1,label:'向甲方开票',amount:'600000',date:'2026-10-10',party:'示例甲方公司',status:'已登记'}],
 requests:[{id:1,project:1,kind:'expense',amount:'380',label:'差旅费',date:'2026-10-12',owner:'示例员工',status:'待审批'}]
};}
