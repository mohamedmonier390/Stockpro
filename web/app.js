(function(){
if(window.__stockproAppLoaded)return;window.__stockproAppLoaded=true;
const createClient=window.supabase?.createClient;
if(!createClient){const msg=document.getElementById('authMessage');if(msg)msg.textContent='تعذر تحميل مكتبة الاتصال (Supabase). تحقق من اتصال الإنترنت أو جرّب تحديث الصفحة.';throw new Error('Supabase CDN library unavailable');}
window.addEventListener('error',e=>{const msg='خطأ JavaScript: '+(e.message||'خطأ غير معروف')+' ('+(e.filename||'')+':'+(e.lineno||'')+')';const n=document.getElementById('authMessage'),s=document.getElementById('syncState');if(document.body.classList.contains('authenticated')){if(s)s.textContent=msg}else if(n)n.textContent=msg});
window.addEventListener('unhandledrejection',e=>{const msg='خطأ اتصال/تشغيل: '+(e.reason?.message||String(e.reason||'خطأ غير معروف'));const n=document.getElementById('authMessage'),s=document.getElementById('syncState');if(document.body.classList.contains('authenticated')){if(s)s.textContent=msg}else if(n)n.textContent=msg});
const supabase=createClient('https://bgebhdsahnlvpqogeovm.supabase.co','sb_publishable_W0QLKxSXWbF6GLFW4R2tfA_O3SEkkdd');
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=v=>Number(v||0),today=()=>new Date().toISOString().slice(0,10);
let user=null,company=null,payload={},revision=0,conflict=false,items=[],sites=[],warehouses=[],balances={},movements=[],meals=[],expenses=[],realtime=null;
$('dateLabel').textContent=new Intl.DateTimeFormat('ar-EG',{dateStyle:'full'});$('mealDate').value=today();$('expenseDate').value=today();
$('menuBtn').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');
function status(id,t,err=false){$(id).textContent=t;$(id).classList.toggle('error',err)}
function connect(v){document.body.classList.toggle('authenticated',v);$('authPanel').classList.toggle('hidden',v);$('accountPanel').classList.toggle('hidden',!v);$('connectionBadge').textContent=v?'متصل بالكلاود':'غير متصل';$('connectionBadge').classList.toggle('connected',v)}
function parse(k,def){let x=payload[k];if(typeof x==='string'){try{return JSON.parse(x)}catch{}}return x??def}
function opt(list,placeholder='اختر...'){return '<option value="">'+placeholder+'</option>'+list.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')}
function snapshotFromUI(){payload={...payload,app:'StockPro',schema:1,savedAt:new Date().toISOString(),items:JSON.stringify(items.map(x=>({n:x.name,c:x.code,u:x.unit,cost:num(x.cost),q:num(x.q),min:num(x.minimum_stock)}))),sites:JSON.stringify(sites.map(x=>({n:x.name,c:x.client_name,b:num(x.breakfast_price),l:num(x.lunch_price),d:num(x.dinner_price)}))),warehouses:JSON.stringify(warehouses.map(x=>({n:x.name,s:x.site_name||'',m:x.manager_name||'',main:!!x.is_main}))),stockBalances:JSON.stringify(balances),movements:JSON.stringify(movements.map(x=>({i:x.item_name,t:x.type,q:num(x.quantity),n:x.notes||'',d:x.timestamp||'',w:x.warehouse_name||'',ref:x.reference||'',cost:x.cost??null}))),days:JSON.stringify(meals.map(x=>({s:x.site_name,t:x.timestamp,b:num(x.breakfast),l:num(x.lunch),d:num(x.dinner),e:num(x.extra_meals),id:x.id}))),expenses:JSON.stringify(expenses.map(x=>({id:x.id,s:x.site_name||'',c:x.category,n:x.note||'',d:x.date,a:num(x.amount)}))) };
}
function normalize(){
 items=parse('items',[]).map(x=>({name:x.n||'',code:x.c||'',unit:x.u||'',cost:num(x.cost),q:num(x.q),minimum_stock:num(x.min)}));
 sites=parse('sites',[]).map(x=>({name:x.n||'',client_name:x.c||'',breakfast_price:num(x.b),lunch_price:num(x.l),dinner_price:num(x.d)}));
 warehouses=parse('warehouses',[]).map(x=>({name:x.n||'',site_name:x.s||'',manager_name:x.m||'',is_main:!!x.main}));
 balances=parse('stockBalances',{});movements=parse('movements',[]).map(x=>({item_name:x.i||'',type:x.t||'',quantity:num(x.q),notes:x.n||'',timestamp:x.d||'',warehouse_name:x.w||'',reference:x.ref||'',cost:x.cost}));
 meals=parse('days',[]).map(x=>({site_name:x.s||'',timestamp:x.t||'',date:(x.t||'').slice(0,10),breakfast:num(x.b),lunch:num(x.l),dinner:num(x.d),extra_meals:num(x.e),id:x.id||String(x.t||Math.random())}));
 expenses=parse('expenses',[]).map(x=>({id:x.id||String(Date.now()),site_name:x.s||'',category:x.c||'',note:x.n||'',date:(x.d||'').slice(0,10),amount:num(x.a)}));
}
async function loadSnapshot(){
 const {data,error}=await supabase.from('company_data_snapshots').select('payload,revision,updated_at').eq('company_id',company.id).maybeSingle();
 if(error)throw error;if(!data){payload={app:'StockPro',schema:1};revision=0;normalize();render();status('syncState','لا توجد نسخة مشتركة. لن يتم إنشاء نسخة جديدة إلا بعد الحفظ.');return}
 payload=data.payload||{};revision=num(data.revision);normalize();render();status('syncState','تم تحميل النسخة المشتركة Revision '+revision+' · '+new Date(data.updated_at).toLocaleString('ar-EG'));
}
async function saveSnapshot(){
 snapshotFromUI();status('syncState','جارٍ حفظ النسخة المشتركة...');
 const {data,error}=await supabase.rpc('save_company_snapshot',{target_company:company.id,snapshot:payload,expected_revision:revision});
 if(error){conflict=String(error.message).includes('REVISION_CONFLICT');status('syncState',conflict?'تعارض نسخة! حدّث البيانات من السيرفر ثم أعد التعديل.':'فشل الحفظ: '+error.message,true);return false}
 revision=num(data);status('syncState','تم الحفظ والمزامنة Revision '+revision);return true;
}
async function refresh(){if(company){['itemForm','siteForm','warehouseForm','mealForm','expenseForm','movementForm'].forEach(id=>$(id)?.reset());['itemId','siteId','warehouseId','mealId','expenseId'].forEach(id=>$(id).value='');$('itemCost').value=0;$('itemMinimum').value=0;$('mealDate').value=today();$('expenseDate').value=today();conflict=false;await loadSnapshot()}}
async function loadCompanies(){
 const {data:m,error}=await supabase.from('company_members').select('company_id,role').order('company_id');if(error)throw error;if(!m?.length)throw Error('الحساب غير مربوط بأي شركة.');
 const ids=[...new Set(m.map(x=>x.company_id))],{data:c,error:ce}=await supabase.from('companies').select('id,name').in('id',ids);if(ce)throw ce;
 const cs=m.map(x=>({id:x.company_id,name:c?.find(y=>y.id===x.company_id)?.name||'StockPro',role:x.role}));
 $('companySelect').innerHTML=cs.map(x=>'<option value="'+x.id+'">'+esc(x.name)+' — '+esc(x.role)+'</option>').join('');
 company=cs[0];$('companyLabel').textContent=company.name;
 $('companySelect').onchange=async()=>{company=cs.find(x=>x.id===$('companySelect').value);$('companyLabel').textContent=company.name;if(realtime)await supabase.removeChannel(realtime);await loadSnapshot();subscribe()};
}
function render(){
 renderItems();renderSites();renderWarehouses();fillMovementSelects();renderBalance();renderMeals();renderExpenses();renderMovements();renderCosts();
 $('sitesMetric').textContent=sites.length;$('itemsMetric').textContent=items.length;$('warehousesMetric').textContent=warehouses.length;$('movementsMetric').textContent=movements.length;
}
function renderItems(){
 $('itemsTable').innerHTML=items.length?items.map((x,i)=>'<tr><td>'+esc(x.code)+'</td><td>'+esc(x.name)+'</td><td>'+esc(x.unit)+'</td><td>'+num(x.cost).toLocaleString('ar-EG')+'</td><td>'+num(x.minimum_stock).toLocaleString('ar-EG')+'</td><td>نشط</td><td><button class="small-action" data-item-edit="'+i+'">تعديل</button> <button class="small-action danger" data-item-delete="'+i+'">حذف</button></td></tr>').join(''):'<tr><td colspan="7">لا توجد أصناف</td></tr>';
 document.querySelectorAll('[data-item-edit]').forEach(b=>b.onclick=()=>{const x=items[+b.dataset.itemEdit];$('itemId').value=b.dataset.itemEdit;$('itemCode').value=x.code;$('itemName').value=x.name;$('itemUnit').value=x.unit;$('itemCost').value=x.cost;$('itemMinimum').value=x.minimum_stock;$('items').scrollIntoView({behavior:'smooth'})});
 document.querySelectorAll('[data-item-delete]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.itemDelete,x=items[i],stock=Object.values(balances).reduce((s,w)=>s+num(w?.[x.name]),0);if(stock!==0||movements.some(m=>m.item_name===x.name)){alert('لا يمكن حذف الصنف لوجود رصيد أو حركة تاريخية؛ احتفظ به وعدّل بياناته عند الحاجة.');return}if(!confirm('حذف الصنف من القائمة؟ سيظل الاسم ظاهرًا في سجل الحركات التاريخي.'))return;items.splice(i,1);$('itemId').value='';if(await saveSnapshot()){normalize();render()}});
}
$('itemForm').onsubmit=async e=>{e.preventDefault();let idx=$('itemId').value,rec={name:$('itemName').value.trim(),code:$('itemCode').value.trim(),unit:$('itemUnit').value.trim(),cost:num($('itemCost').value),minimum_stock:num($('itemMinimum').value),q:0};if(!rec.name){status('itemsState','اسم الصنف مطلوب',true);return}if(idx!==''){const old=items[+idx];rec.q=old.q;if(old.name!==rec.name){for(const w in balances)if(balances[w]&&Object.hasOwn(balances[w],old.name)){balances[w][rec.name]=balances[w][old.name];delete balances[w][old.name]}movements.forEach(m=>{if(m.item_name===old.name)m.item_name=rec.name})}items[+idx]=rec}else{if(items.some(x=>x.name===rec.name||rec.code&&x.code===rec.code)){status('itemsState','اسم أو كود الصنف موجود بالفعل',true);return}items.push(rec)}if(await saveSnapshot()){normalize();render();e.target.reset();$('itemId').value='';$('itemCost').value='0';$('itemMinimum').value='0';status('itemsState','تم الحفظ')}};
$('itemCancel').onclick=()=>{$('itemForm').reset();$('itemId').value='';$('itemCost').value=0;$('itemMinimum').value=0};$('itemSearch').oninput=()=>{const q=$('itemSearch').value.trim().toLowerCase();document.querySelectorAll('#itemsTable tr').forEach(row=>row.hidden=q&&!row.textContent.toLowerCase().includes(q))};
function renderSites(){
 $('sitesRows').innerHTML=sites.map((s,i)=>'<tr><td>'+esc(s.name)+'</td><td>'+esc(s.client_name||'—')+'</td><td>إفطار '+s.breakfast_price+' / غداء '+s.lunch_price+' / عشاء '+s.dinner_price+'</td><td>نشط</td><td><button class="small-action" data-site-edit="'+i+'">تعديل</button> <button class="small-action danger" data-site-delete="'+i+'">حذف</button></td></tr>').join('')||'<tr><td colspan="5">لا توجد مواقع</td></tr>';
 const sitesOpt=sites.map((s,i)=>({id:String(i),name:s.name}));$('warehouseSite').innerHTML=opt(sitesOpt,'بدون موقع');$('mealSite').innerHTML=opt(sitesOpt);$('expenseSite').innerHTML=opt(sitesOpt,'مصروف عام');
 document.querySelectorAll('[data-site-edit]').forEach(b=>b.onclick=()=>{const s=sites[+b.dataset.siteEdit];$('siteId').value=b.dataset.siteEdit;$('siteName').value=s.name;$('siteClient').value=s.client_name;$('siteBreakfast').value=s.breakfast_price;$('siteLunch').value=s.lunch_price;$('siteDinner').value=s.dinner_price;$('sites').scrollIntoView({behavior:'smooth'})});
 document.querySelectorAll('[data-site-delete]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.siteDelete,s=sites[i];if(warehouses.some(w=>w.site_name===s.name)||meals.some(m=>m.site_name===s.name)||expenses.some(x=>x.site_name===s.name)){alert('الموقع مرتبط بمخزن أو وجبات أو مصروفات؛ استخدم تعديل الاسم بدل الحذف.');return}if(confirm('حذف الموقع؟')){sites.splice(i,1);await saveSnapshot();normalize();render()}});
}
$('siteForm').onsubmit=async e=>{e.preventDefault();const idx=$('siteId').value,rec={name:$('siteName').value.trim(),client_name:$('siteClient').value.trim(),breakfast_price:num($('siteBreakfast').value),lunch_price:num($('siteLunch').value),dinner_price:num($('siteDinner').value)};if(idx!==''){const old=sites[+idx].name;if(old!==rec.name){warehouses.forEach(w=>{if(w.site_name===old)w.site_name=rec.name});meals.forEach(m=>{if(m.site_name===old)m.site_name=rec.name});expenses.forEach(x=>{if(x.site_name===old)x.site_name=rec.name})}sites[+idx]=rec}else{if(sites.some(x=>x.name===rec.name)){alert('الموقع موجود بالفعل');return}sites.push(rec)}if(await saveSnapshot()){normalize();render();e.target.reset();$('siteId').value=''}};
$('siteCancel').onclick=()=>{$('siteForm').reset();$('siteId').value=''};
function renderWarehouses(){
 $('warehousesRows').innerHTML=warehouses.map((w,i)=>'<tr><td>'+esc(w.name)+'</td><td>'+esc(w.site_name||'—')+'</td><td>'+esc(w.manager_name||'—')+'</td><td>'+(w.is_main?'رئيسي':'فرعي')+'</td><td><button class="small-action" data-wh-edit="'+i+'">تعديل</button> <button class="small-action danger" data-wh-delete="'+i+'">حذف</button></td></tr>').join('')||'<tr><td colspan="5">لا توجد مخازن</td></tr>';
 document.querySelectorAll('[data-wh-edit]').forEach(b=>b.onclick=()=>{let w=warehouses[+b.dataset.whEdit];$('warehouseId').value=b.dataset.whEdit;$('warehouseName').value=w.name;$('warehouseSite').value=sites.findIndex(s=>s.name===w.site_name);if($('warehouseSite').value==='-1')$('warehouseSite').value='';$('warehouseManager').value=w.manager_name;$('warehouseMain').checked=w.is_main;$('warehouses').scrollIntoView({behavior:'smooth'})});
 document.querySelectorAll('[data-wh-delete]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.whDelete,w=warehouses[i],stock=Object.values(balances[w.name]||{}).reduce((a,x)=>a+num(x),0);if(stock!==0){alert('لا يمكن حذف المخزن وله رصيد '+stock);return}if(movements.some(m=>m.warehouse_name===w.name)){alert('المخزن له حركات تاريخية؛ لا يمكن حذفه حفاظًا على السجل.');return}if(confirm('حذف المخزن؟')){warehouses.splice(i,1);delete balances[w.name];if(await saveSnapshot()){normalize();render()}}});
}
$('warehouseForm').onsubmit=async e=>{e.preventDefault();const idx=$('warehouseId').value,siteIdx=$('warehouseSite').value,rec={name:$('warehouseName').value.trim(),site_name:siteIdx===''?'':sites[+siteIdx].name,manager_name:$('warehouseManager').value.trim(),is_main:$('warehouseMain').checked};if(idx!==''){const old=warehouses[+idx].name;if(old!==rec.name){balances[rec.name]=balances[old]||{};delete balances[old];movements.forEach(m=>{if(m.warehouse_name===old)m.warehouse_name=rec.name})}warehouses[+idx]=rec}else{if(warehouses.some(x=>x.name===rec.name)){alert('اسم المخزن موجود');return}warehouses.push(rec);balances[rec.name]=balances[rec.name]||{}}if(await saveSnapshot()){normalize();render();e.target.reset();$('warehouseId').value=''}};
$('warehouseCancel').onclick=()=>{$('warehouseForm').reset();$('warehouseId').value=''};
function renderBalance(){const rows=[];for(const [wh,stock] of Object.entries(balances||{}))for(const [name,q] of Object.entries(stock||{})){const item=items.find(i=>i.name===name),low=item&&num(item.minimum_stock)>0&&num(q)<=num(item.minimum_stock);rows.push({html:'<tr'+(low?' class="low-stock"':'')+'><td>'+esc(wh)+'</td><td>'+esc(name)+(low?' <span class="stock-warning">حد الطلب</span>':'')+'</td><td>'+esc(item?.unit||'')+'</td><td>'+num(q).toLocaleString('ar-EG')+'</td><td>'+(num(q)*num(item?.cost)).toLocaleString('ar-EG')+'</td></tr>',text:wh+' '+name+' '+(item?.unit||'')+' '+q})}$('balancesRows').innerHTML=rows.map(x=>x.html).join('')||'<tr><td colspan="5">لا توجد أرصدة</td></tr>';const q=($('balanceSearch')?.value||'').trim().toLowerCase();document.querySelectorAll('#balancesRows tr').forEach(row=>row.hidden=q&&!row.textContent.toLowerCase().includes(q))}
function renderMeals(){$('mealsRows').innerHTML=meals.map((m,i)=>{let sum=m.breakfast+m.lunch+m.dinner+m.extra_meals;return '<tr><td>'+esc(m.date)+'</td><td>'+esc(m.site_name)+'</td><td>'+m.breakfast+'</td><td>'+m.lunch+'</td><td>'+m.dinner+'</td><td>'+m.extra_meals+'</td><td>'+sum+'</td><td><button class="small-action" data-meal-edit="'+i+'">تعديل</button> <button class="small-action danger" data-meal-delete="'+i+'">حذف</button></td></tr>'}).join('')||'<tr><td colspan="8">لا توجد سجلات وجبات</td></tr>';
 document.querySelectorAll('[data-meal-edit]').forEach(b=>b.onclick=()=>{const m=meals[+b.dataset.mealEdit];$('mealId').value=b.dataset.mealEdit;$('mealSite').value=sites.findIndex(s=>s.name===m.site_name);$('mealDate').value=m.date;$('mealBreakfast').value=m.breakfast;$('mealLunch').value=m.lunch;$('mealDinner').value=m.dinner;$('mealExtra').value=m.extra_meals;$('meals').scrollIntoView({behavior:'smooth'})});
 document.querySelectorAll('[data-meal-delete]').forEach(b=>b.onclick=async()=>{if(confirm('حذف سجل الوجبات؟')){meals.splice(+b.dataset.mealDelete,1);if(await saveSnapshot()){normalize();render()}}});
}
$('mealForm').onsubmit=async e=>{e.preventDefault();const idx=$('mealId').value,site=sites[+$('mealSite').value],rec={site_name:site.name,date:$('mealDate').value,timestamp:new Date($('mealDate').value+'T12:00:00').toISOString(),breakfast:num($('mealBreakfast').value),lunch:num($('mealLunch').value),dinner:num($('mealDinner').value),extra_meals:num($('mealExtra').value),id:idx!==''?meals[+idx].id:String(Date.now())};if(idx!=='')meals[+idx]=rec;else meals.unshift(rec);if(await saveSnapshot()){normalize();render();e.target.reset();$('mealId').value='';$('mealDate').value=today()}};
function renderExpenses(){$('expensesRows').innerHTML=expenses.map((x,i)=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.site_name||'عام')+'</td><td>'+esc(x.category)+'</td><td>'+num(x.amount).toLocaleString('ar-EG')+'</td><td>'+esc(x.note)+'</td><td><button class="small-action" data-exp-edit="'+i+'">تعديل</button> <button class="small-action danger" data-exp-delete="'+i+'">حذف</button></td></tr>').join('')||'<tr><td colspan="6">لا توجد مصروفات</td></tr>';
 document.querySelectorAll('[data-exp-edit]').forEach(b=>b.onclick=()=>{let x=expenses[+b.dataset.expEdit];$('expenseId').value=b.dataset.expEdit;$('expenseSite').value=sites.findIndex(s=>s.name===x.site_name);if($('expenseSite').value==='-1')$('expenseSite').value='';$('expenseDate').value=x.date;$('expenseCategory').value=x.category;$('expenseAmount').value=x.amount;$('expenseNote').value=x.note;$('expenses').scrollIntoView({behavior:'smooth'})});
 document.querySelectorAll('[data-exp-delete]').forEach(b=>b.onclick=async()=>{if(confirm('حذف المصروف؟')){expenses.splice(+b.dataset.expDelete,1);if(await saveSnapshot()){normalize();render()}}});
}
$('expenseForm').onsubmit=async e=>{e.preventDefault();const idx=$('expenseId').value,siteidx=$('expenseSite').value,rec={id:idx!==''?expenses[+idx].id:String(Date.now()),site_name:siteidx===''?'':sites[+siteidx].name,date:$('expenseDate').value,category:$('expenseCategory').value.trim(),amount:num($('expenseAmount').value),note:$('expenseNote').value.trim()};if(idx!=='')expenses[+idx]=rec;else expenses.unshift(rec);if(await saveSnapshot()){normalize();render();e.target.reset();$('expenseId').value='';$('expenseDate').value=today()}};
function renderMovements(){$('movementsRows').innerHTML=movements.map(m=>'<tr><td>'+esc(m.timestamp?new Date(m.timestamp).toLocaleString('ar-EG'):'')+'</td><td>'+esc(m.item_name)+'</td><td>'+esc(m.warehouse_name)+'</td><td>'+esc(m.type)+'</td><td>'+num(m.quantity).toLocaleString('ar-EG')+'</td><td>'+esc(m.reference)+'</td><td>'+esc(m.notes)+'</td></tr>').join('')||'<tr><td colspan="7">لا توجد حركات</td></tr>';const q=($('movementSearch')?.value||'').trim().toLowerCase();document.querySelectorAll('#movementsRows tr').forEach(row=>row.hidden=q&&!row.textContent.toLowerCase().includes(q))}
function renderCosts(){let totals={meals:0,revenue:0,issue:0,expense:0,net:0};const rows=sites.map(s=>{const records=meals.filter(m=>m.site_name===s.name),meal=records.reduce((a,m)=>a+m.breakfast+m.lunch+m.dinner+m.extra_meals,0),revenue=records.reduce((a,m)=>a+num(m.breakfast)*num(s.breakfast_price)+num(m.lunch)*num(s.lunch_price)+num(m.dinner)*num(s.dinner_price),0),expense=expenses.filter(x=>x.site_name===s.name).reduce((a,x)=>a+num(x.amount),0),siteW=warehouses.filter(w=>w.site_name===s.name).map(w=>w.name),issue=movements.filter(m=>m.type==='صرف'&&siteW.includes(m.warehouse_name)).reduce((a,m)=>a+num(m.quantity)*num(m.cost??items.find(i=>i.name===m.item_name)?.cost),0),direct=issue+expense,net=revenue-direct;totals.meals+=meal;totals.revenue+=revenue;totals.issue+=issue;totals.expense+=expense;totals.net+=net;return '<tr><td>'+esc(s.name)+'</td><td>'+meal.toLocaleString('ar-EG')+'</td><td>'+revenue.toLocaleString('ar-EG')+'</td><td>'+issue.toLocaleString('ar-EG')+'</td><td>'+expense.toLocaleString('ar-EG')+'</td><td>'+direct.toLocaleString('ar-EG')+'</td><td>'+ (meal? (direct/meal).toLocaleString('ar-EG',{maximumFractionDigits:2}):'—')+'</td><td>'+net.toLocaleString('ar-EG')+'</td></tr>'});$('costRows').innerHTML=rows.join('')||'<tr><td colspan="8">لا توجد بيانات</td></tr>';if($('costTotals'))$('costTotals').textContent='إجمالي الإيرادات: '+totals.revenue.toLocaleString('ar-EG')+' | إجمالي التكاليف المباشرة: '+(totals.issue+totals.expense).toLocaleString('ar-EG')+' | صافي تقديري: '+totals.net.toLocaleString('ar-EG')+' | عدد الوجبات: '+totals.meals.toLocaleString('ar-EG')}
$('movementType').onchange=()=>{$('destinationWrap').classList.toggle('hidden',$('movementType').value!=='تحويل')};
function fillMovementSelects(){$('movementItem').innerHTML=opt(items.map((x,i)=>({id:String(i),name:x.name+' ['+x.unit+']'})));$('movementSource').innerHTML=opt(warehouses.map((x,i)=>({id:String(i),name:x.name})));$('movementDestination').innerHTML=opt(warehouses.map((x,i)=>({id:String(i),name:x.name})))}
$('movementForm').onsubmit=async e=>{e.preventDefault();const typ=$('movementType').value,item=items[+$('movementItem').value],source=warehouses[+$('movementSource').value],dest=typ==='تحويل'?warehouses[+$('movementDestination').value]:null,qty=num($('movementQuantity').value);if(!item||!source||qty<=0){status('movementState','حدد الصنف والمخزن وكمية صحيحة.',true);return}if(typ==='تحويل'&&(!dest||dest.name===source.name)){status('movementState','اختار مخزنين مختلفين.',true);return}const sourceStock=num(balances[source.name]?.[item.name]);if(typ!=='إضافة'&&sourceStock<qty){status('movementState','الرصيد غير كافٍ في المصدر. المتاح: '+sourceStock,true);return}const ts=new Date().toISOString(),ref=$('movementReference').value.trim(),note=$('movementNotes').value.trim();if(typ==='إضافة'){balances[source.name]=balances[source.name]||{};balances[source.name][item.name]=sourceStock+qty;movements.unshift({item_name:item.name,type:'استلام',quantity:qty,warehouse_name:source.name,timestamp:ts,reference:ref,notes:note,cost:item.cost})}else if(typ==='صرف'){balances[source.name][item.name]=sourceStock-qty;movements.unshift({item_name:item.name,type:'صرف',quantity:qty,warehouse_name:source.name,timestamp:ts,reference:ref,notes:note,cost:item.cost})}else{balances[source.name][item.name]=sourceStock-qty;balances[dest.name]=balances[dest.name]||{};balances[dest.name][item.name]=num(balances[dest.name][item.name])+qty;movements.unshift({item_name:item.name,type:'تحويل صادر',quantity:qty,warehouse_name:source.name,timestamp:ts,reference:ref,notes:'إلى '+dest.name+(note?' | '+note:''),cost:item.cost},{item_name:item.name,type:'تحويل وارد',quantity:qty,warehouse_name:dest.name,timestamp:ts,reference:ref,notes:'من '+source.name+(note?' | '+note:''),cost:item.cost})}if(await saveSnapshot()){normalize();render();e.target.reset();status('movementState','تم تسجيل الحركة وحفظ الرصيد في النسخة المشتركة');$('destinationWrap').classList.toggle('hidden',$('movementType').value!=='تحويل')}};
$('refreshBtn').onclick=refresh;$('balanceSearch').oninput=renderBalance;$('movementSearch').oninput=renderMovements;
$('retryLoadButton').onclick=async()=>{const b=$('retryLoadButton');b.disabled=true;b.textContent='جارٍ إعادة التحميل...';try{status('syncState','جارٍ إعادة تحميل عضوية الشركة...');await loadCompanies();status('syncState','جارٍ تحميل بيانات الشركة...');await loadSnapshot();await subscribe();status('syncState','نجح تحميل البيانات والمزامنة.');}catch(err){status('syncState','فشل التحميل: '+(err?.message||String(err)),true)}finally{b.disabled=false;b.textContent='إعادة تحميل بيانات الشركة'}};
async function subscribe(){if(!company)return;if(realtime)await supabase.removeChannel(realtime);realtime=supabase.channel('web-snapshot-'+company.id).on('postgres_changes',{event:'*',schema:'public',table:'company_data_snapshots',filter:'company_id=eq.'+company.id},async ev=>{const row=ev.new;if(row?.revision>revision){conflict=true;status('syncState','وصل تحديث من جهاز آخر. اضغط «تحديث البيانات» لمراجعته قبل أي حفظ.',true)}}).subscribe()}
async function finishLogin(authUser,loginPassword=''){
 user=authUser;
 $('accountEmail').textContent=user.email||'';
 $('userAvatar').textContent=(user.email||'S')[0].toUpperCase();
 // Authentication succeeded: show the account immediately. Company data loading
 // must never send a valid user back to the login form.
 connect(true);
 status('authMessage','تم تسجيل الدخول. جارٍ تحميل بيانات الشركة...');
 status('syncState','جارٍ تحميل عضوية الشركة وبياناتها...');
 let stage='تحميل عضوية الشركة';
 try{
  await loadCompanies();
  stage='تحميل بيانات الشركة';
  await loadSnapshot();
  stage='تشغيل المزامنة اللحظية';
  try{await subscribe();status('syncState','تم تحميل البيانات وتشغيل المزامنة اللحظية.')}
  catch(re){status('syncState','تم الدخول وتحميل البيانات، لكن المزامنة اللحظية تعذرت: '+(re?.message||re),true)}
  status('authMessage','تم تسجيل الدخول بنجاح.');
  return true;
 }catch(err){
  // Authentication is already valid: keep the account panel open and the
  // session intact. Loading company data is a separate retryable operation.
  connect(true);
  $('accountEmail').textContent=user?.email||'';
  const detail='تعذر '+stage+': '+(err?.message||String(err));
  status('syncState',detail+' — استخدم زر إعادة تحميل بيانات الشركة.',true);
  status('authMessage','تم تسجيل الدخول بنجاح، لكن تحميل بيانات الشركة تعذر. الجلسة محفوظة ويمكن إعادة التحميل دون تسجيل دخول مرة أخرى.',true);
  return false;
 }
}
let loginBusy=false;
window.stockProLogin=async e=>{
 e.preventDefault();if(loginBusy)return;loginBusy=true;const b=$('loginButton'),email=$('emailInput').value.trim(),password=$('passwordInput').value;
 b.disabled=true;b.textContent='جارٍ التحقق...';status('authMessage','جارٍ الاتصال والتحقق من الحساب...');
 try{const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;if(!data?.user)throw Error('لم يتم استرجاع بيانات المستخدم');await finishLogin(data.user,password)}
 catch(err){user=null;connect(false);$('emailInput').value=email;$('passwordInput').value=password;status('authMessage','تعذر تسجيل الدخول: '+(err?.message||String(err)),true);}
 finally{loginBusy=false;b.disabled=false;b.textContent='تسجيل الدخول'}
};
// Bind the login form to the SDK-based flow (no manual REST session/reload).
formLoginBind();
function formLoginBind(){const formEl=$('loginForm');if(formEl)formEl.onsubmit=window.stockProLogin;}
window.__stockproLoginReady=true;
$('logoutButton').onclick=async()=>{if(realtime)await supabase.removeChannel(realtime);realtime=null;await supabase.auth.signOut();user=null;company=null;connect(false);status('authMessage','تم تسجيل الخروج')};

connect(false);
// Prevent automatic session restoration and a manual login from racing each other.
(async()=>{const b=$('loginButton');try{const {data,error}=await supabase.auth.getSession();if(error)throw error;if(data?.session?.user){loginBusy=true;if(b){b.disabled=true;b.textContent='جارٍ استعادة الجلسة...'}$('emailInput').value=data.session.user.email||'';await finishLogin(data.session.user)}}catch(err){connect(false);status('authMessage','تعذر استعادة الجلسة: '+(err?.message||String(err)),true)}finally{loginBusy=false;if(b){b.disabled=false;b.textContent='تسجيل الدخول'}}})();

})();