import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://bgebhdsahnlvpqogeovm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_W0QLKxSXWbF6GLFW4R2tfA_O3SEkkdd';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);
const sidebar = document.querySelector('.sidebar');
$('menuBtn').addEventListener('click', () => sidebar.classList.toggle('open'));
$('dateLabel').textContent = new Intl.DateTimeFormat('ar-EG', {dateStyle:'full'}).format(new Date());

let selectedCompany = null;
let activeUserId = null;
let realtimeChannel = null;
let payloadCache = null;
let english = false;
let liveItems = [];
let editingItemId = null;

function message(el, text, isError=false) {
  el.textContent = text;
  el.classList.toggle('error', isError);
}
function setConnected(connected) {
  $('authPanel').classList.toggle('hidden', connected);
  $('accountPanel').classList.toggle('hidden', !connected);
  $('connectionBadge').textContent = connected ? 'متصل بالكلاود' : 'غير متصل';
  $('connectionBadge').classList.toggle('connected', connected);
}
function parseValue(value) {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return value; }
  }
  return value;
}
function arr(payload, key) {
  const value = parseValue(payload?.[key]);
  return Array.isArray(value) ? value : [];
}
function showNoSnapshot() {
  payloadCache = null;
  ['sitesMetric','itemsMetric','warehousesMetric','movementsMetric'].forEach(id => $(id).textContent='—');
  $('revisionMetric').textContent='—';
  $('updatedMetric').textContent='—';
  $('snapshotStatus').textContent='لا توجد نسخة مشتركة';
  $('sitesTable').innerHTML='<tr><td colspan="4" class="empty-cell">لا توجد نسخة مشتركة على السيرفر. افتح تطبيق Android وتأكد من تفعيل مزامنة الشركة، ثم أعد تحميل الصفحة.</td></tr>';
  $('costChart').textContent='بيانات الشركة المشتركة لم يتم رفعها بعد. تحليل التكلفة سيظهر بعد المزامنة ومراجعة الحركات.';
}
function renderSnapshot(row) {
  const payload = row?.payload;
  if (!payload || payload.app !== 'StockPro' || Number(payload.schema) !== 1) {
    showNoSnapshot();
    return;
  }
  payloadCache = payload;
  const sites=arr(payload,'sites'), items=arr(payload,'items'), warehouses=arr(payload,'warehouses'), movements=arr(payload,'movements');
  $('sitesMetric').textContent=sites.length.toLocaleString('ar-EG');
  $('itemsMetric').textContent=items.length.toLocaleString('ar-EG');
  $('warehousesMetric').textContent=warehouses.length.toLocaleString('ar-EG');
  $('movementsMetric').textContent=movements.length.toLocaleString('ar-EG');
  $('revisionMetric').textContent=String(row.revision ?? '—');
  $('updatedMetric').textContent=row.updated_at ? new Date(row.updated_at).toLocaleString('ar-EG') : '—';
  $('snapshotStatus').textContent='تم تحميل البيانات';
  $('sitesTable').innerHTML=sites.length ? sites.map(site=> {
    const meals=arr(payload,'days').filter(d=>d.s===site.n).reduce((sum,d)=>sum+(Number(d.b)||0)+(Number(d.l)||0)+(Number(d.d)||0)+(Number(d.e)||0),0);
    return '<tr><td>'+escapeHtml(site.n||'—')+'</td><td>'+escapeHtml(site.c||'—')+'</td><td>'+meals.toLocaleString('ar-EG')+'</td><td>بيانات سحابية</td></tr>';
  }).join('') : '<tr><td colspan="4" class="empty-cell">لا توجد مواقع مسجلة في النسخة المشتركة.</td></tr>';
  $('costChart').textContent='تم تحميل بيانات الشركة. تحليل التكلفة التفصيلي سيُفعّل بعد مراجعة قواعد الصرف والتحويلات والتكلفة التاريخية.';
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
async function loadCompanySnapshot() {
  if (!selectedCompany) return;
  message($('syncState'),'جارٍ تحميل النسخة المشتركة...');
  const {data,error}=await supabase.from('company_data_snapshots').select('company_id,payload,revision,updated_at,updated_by').eq('company_id',selectedCompany.company_id).limit(1);
  if (error) {
    showNoSnapshot();
    message($('syncState'),'تعذر قراءة بيانات الشركة: '+error.message,true);
    return;
  }
  const row=Array.isArray(data)&&data.length?data[0]:null;
  if (!row) {
    showNoSnapshot();
    message($('syncState'),'لا توجد نتيجة للنسخة المشتركة. Company ID: '+selectedCompany.company_id+' | نتيجة الاستعلام: '+(Array.isArray(data)?data.length:'غير قائمة'));
  } else {
    renderSnapshot(row);
    message($('syncState'),'تم تحميل النسخة المشتركة رقم '+row.revision+' بنجاح.');
  }
}
async function attachRealtime() {
  if (realtimeChannel) await supabase.removeChannel(realtimeChannel);
  if (!selectedCompany) return;
  realtimeChannel=supabase.channel('web-company-'+selectedCompany.company_id)
    .on('postgres_changes',{event:'*',schema:'public',table:'company_data_snapshots',filter:'company_id=eq.'+selectedCompany.company_id},()=>loadCompanySnapshot())
    .subscribe(status=> {
      if(status==='SUBSCRIBED') message($('syncState'),'الاتصال اللحظي مفعّل. '+$('syncState').textContent);
    });
}
async function loadCompanies() {
  // Use existing RLS-protected tables instead of an RPC that isn't deployed.
  const {data:members,error:memberError}=await supabase
    .from('company_members')
    .select('company_id,role')
    .order('company_id');
  if(memberError) throw memberError;
  if(!members?.length) throw new Error('هذا الحساب غير مرتبط بأي شركة StockPro (لا توجد عضوية ظاهرة بصلاحيات الحساب).');
  const ids=[...new Set(members.map(m=>m.company_id))];
  const {data:companies,error:companyError}=await supabase
    .from('companies')
    .select('id,name')
    .in('id',ids);
  if(companyError) throw companyError;
  const data=members.map(m=>{
    const company=companies?.find(c=>c.id===m.company_id);
    return {company_id:m.company_id,company_name:company?.name||'StockPro',member_role:m.role};
  });
  const select=$('companySelect');
  select.innerHTML=data.map(c=>'<option value="'+escapeHtml(c.company_id)+'">'+escapeHtml(c.company_name)+' — '+escapeHtml(c.member_role)+'</option>').join('');
  selectedCompany=data[0];
  $('companyLabel').textContent=data[0].company_name;
  select.onchange=async()=>{
    selectedCompany=data.find(c=>c.company_id===select.value);
    $('companyLabel').textContent=selectedCompany?.company_name||'StockPro';
    await loadCompanySnapshot();
    await loadItems();
    await attachRealtime();
  };
}
async function afterLogin(user) {
  if (activeUserId === user.id) return;
  activeUserId = user.id;
  setConnected(true);
  $('accountEmail').textContent=user.email||'حساب StockPro';
  $('userAvatar').textContent=(user.email||'S').slice(0,1).toUpperCase();
  try {
    await loadCompanies();
    await loadCompanySnapshot();
    await loadItems();
    await attachRealtime();
  } catch(error) {
    message($('syncState'),error.message||String(error),true);
    showNoSnapshot();
  }
}

async function loadItems() {
  if(!selectedCompany) return;
  message($('itemsState'),'جارٍ تحميل الأصناف...');
  const {data,error}=await supabase.from('inventory_items').select('id,company_id,code,name,unit,cost,minimum_stock,archived').eq('company_id',selectedCompany.company_id).order('name');
  if(error){liveItems=[];renderItems();message($('itemsState'),'تعذر تحميل الأصناف: '+error.message,true);return;}
  liveItems=data||[];renderItems();message($('itemsState'),'تم تحميل '+liveItems.length+' صنف.');
}
function renderItems(){
  const q=($('itemSearch')?.value||'').trim().toLowerCase();
  const rows=liveItems.filter(x=>[x.code,x.name,x.unit].some(v=>String(v||'').toLowerCase().includes(q)));
  $('itemsTable').innerHTML=rows.length?rows.map(x=>'<tr><td>'+escapeHtml(x.code||'')+'</td><td>'+escapeHtml(x.name||'')+'</td><td>'+escapeHtml(x.unit||'')+'</td><td>'+Number(x.cost||0).toLocaleString('ar-EG')+'</td><td>'+Number(x.minimum_stock||0).toLocaleString('ar-EG')+'</td><td><button class="small-action" data-edit-item="'+x.id+'">تعديل</button></td></tr>').join(''):'<tr><td colspan="6" class="empty-cell">لا توجد أصناف مطابقة.</td></tr>';
  document.querySelectorAll('[data-edit-item]').forEach(btn=>btn.onclick=()=>beginItemEdit(btn.dataset.editItem));
}
function resetItemForm(){
  editingItemId=null;$('itemCode').value='';$('itemName').value='';$('itemUnit').value='';$('itemCost').value='0';$('itemMinimum').value='0';$('saveItemBtn').textContent='حفظ الصنف';
}
function beginItemEdit(id){
  const item=liveItems.find(x=>x.id===id);if(!item)return;
  editingItemId=id;$('itemCode').value=item.code||'';$('itemName').value=item.name||'';$('itemUnit').value=item.unit||'';$('itemCost').value=item.cost??0;$('itemMinimum').value=item.minimum_stock??0;$('saveItemBtn').textContent='حفظ التعديلات';
  $('items').scrollIntoView({behavior:'smooth',block:'start'});
}
$('itemSearch').addEventListener('input',renderItems);
$('cancelItemBtn').addEventListener('click',resetItemForm);
$('saveItemBtn').addEventListener('click',async()=>{
  if(!selectedCompany){message($('itemsState'),'سجّل الدخول أولاً.',true);return;}
  const name=$('itemName').value.trim();if(!name){message($('itemsState'),'اسم الصنف مطلوب.',true);return;}
  const cost=Number($('itemCost').value||0),minimum_stock=Number($('itemMinimum').value||0);
  if(cost<0||minimum_stock<0){message($('itemsState'),'القيم لا يمكن أن تكون سالبة.',true);return;}
  const record={company_id:selectedCompany.company_id,code:$('itemCode').value.trim(),name,unit:$('itemUnit').value.trim(),cost,minimum_stock};
  const button=$('saveItemBtn');button.disabled=true;message($('itemsState'),'جارٍ الحفظ...');
  const result=editingItemId?await supabase.from('inventory_items').update(record).eq('id',editingItemId).eq('company_id',selectedCompany.company_id):await supabase.from('inventory_items').insert(record);
  button.disabled=false;
  if(result.error){message($('itemsState'),'فشل الحفظ (قد تكون الصلاحية غير متاحة): '+result.error.message,true);return;}
  resetItemForm();await loadItems();message($('itemsState'),'تم الحفظ بنجاح.');
});

$('loginForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const button=$('loginButton');
  button.disabled=true;button.textContent='جارٍ تسجيل الدخول...';
  message($('authMessage'),'جارٍ التحقق من الحساب...');
  const {data,error}=await supabase.auth.signInWithPassword({email:$('emailInput').value.trim(),password:$('passwordInput').value});
  button.disabled=false;button.textContent='تسجيل الدخول';
  if(error){message($('authMessage'),error.message,true);return;}
  message($('authMessage'),'تم تسجيل الدخول.');
  await afterLogin(data.user);
});
$('logoutButton').addEventListener('click',async()=>{
  if(realtimeChannel){await supabase.removeChannel(realtimeChannel);realtimeChannel=null;}
  await supabase.auth.signOut();
  selectedCompany=null;activeUserId=null;showNoSnapshot();setConnected(false);
  $('companyLabel').textContent='لم يتم تسجيل الدخول';
  message($('authMessage'),'تم تسجيل الخروج.');
});
supabase.auth.onAuthStateChange((event)=>{
  if(event==='SIGNED_OUT'){activeUserId=null;selectedCompany=null;setConnected(false);}
});
// Start with an explicit login screen. Clear any saved browser session so the user is prompted to authenticate.
await supabase.auth.signOut({scope:'local'}).catch(()=>{});
setConnected(false);

$('langBtn').addEventListener('click',()=>{
  english=!english;
  document.documentElement.lang=english?'en':'ar';
  document.documentElement.dir=english?'ltr':'rtl';
  $('langBtn').textContent=english?'العربية':'English';
  // Full translation is intentionally deferred; language toggle remains a visual prototype.
});
