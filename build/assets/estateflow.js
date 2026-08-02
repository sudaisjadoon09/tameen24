const $ = s => document.querySelector(s); const $$ = s => [...document.querySelectorAll(s)];
const seed=[
 {name:'Jordan Mitchell',initials:'JM',email:'jordan.mitchell@email.com',intent:'Seller',budget:'$1.2M est.',status:'Qualified',agent:'Jordan Mitchell',time:'4 min ago'},
 {name:'Sarah Kim',initials:'SK',email:'sarah.k@email.com',intent:'Buyer',budget:'$750k–$900k',status:'Appointment',agent:'Sarah Kim',time:'12 min ago'},
 {name:'Ryan Davis',initials:'RD',email:'ryan.d@email.com',intent:'Investor',budget:'$500k–$750k',status:'New',agent:'Ryan Davis',time:'28 min ago'}
];
let leads=JSON.parse(localStorage.getItem('estateflow-leads')||'null')||seed;
function initials(name){return String(name||'New Lead').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()}
async function loadServerLeads(){try{const r=await fetch('/api/leads');if(!r.ok) return;const data=await r.json();if(data.leads?.length){leads=data.leads.map(l=>({...l,initials:l.initials||initials(l.name),email:[l.email,l.phone].filter(Boolean).join(' · '),budget:l.budget||'To be qualified',agent:l.agent==='Unassigned'?(l.intent==='Seller'?'Jordan Mitchell':l.intent==='Investor'?'Ryan Davis':'Sarah Kim'):l.agent,time:l.createdAt?'Saved lead':'Just now'}));renderLeads()}}catch{}}
let flow='general';
let chatHistory=[];
const conversation=$('#conversation');
function stamp(){return new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}
function esc(value){return String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function message(text,role='ava'){const el=document.createElement('div');el.className='message '+(role==='user'?'user':'');el.innerHTML=`<span class="avatar ${role==='user'?'':'ava'}">${role==='user'?'YOU':'✦'}</span><div><div class="bubble">${esc(text)}</div><small>${role==='user'?'You':'Ava'} · ${stamp()}</small></div>`;conversation.append(el);conversation.scrollTop=conversation.scrollHeight}
function welcome(){conversation.innerHTML='';flow='general';chatHistory=[];const text="Welcome to Aurelia Estates—I’m Ava, your private property concierge. Whether you’re buying, selling, or investing in Austin, I can make your next step simple. What brings you here today?";message(text);chatHistory.push({role:"assistant",content:text})}
async function answer(input){let t=input.toLowerCase();if(/sell|valuation|value/.test(t)){flow='seller';return "I’d love to help you understand your home’s potential. To prepare a useful valuation consultation, what is the property address or neighborhood?"}if(/invest|rental|flip/.test(t)){flow='investor';return "Great—our investment specialist can help with rental and value-add opportunities. Which Austin area are you considering, and what investment range feels comfortable?"}if(/showing|book|appointment|tour/.test(t)){flow='buyer';return "Absolutely. Ava can arrange a private showing request in minutes. Which property or neighborhood would you like to tour, and what day works best?"}if(/buy|find|home|austin|bedroom|property/.test(t)){flow='buyer';return "I can help narrow that down. What neighborhood do you prefer, what is your approximate budget, and when are you hoping to move?"}if(/@|\d{7,}/.test(t)) return await captureLead(input);if(flow!=='general'&&input.trim().length>3)return "That’s helpful. To have the right specialist follow up, may I have your name, best email or phone number? We only use it for your requested property conversation.";return "I can help with home searches, private showings, seller valuations, and investment opportunities. Are you looking to buy, sell, or invest?"}
async function captureLead(input){let email=(input.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)||[])[0]||'Contact details captured';let phone=(input.match(/[+\d][\d\s().-]{7,}/)||[])[0]||'';let intent=flow==='general'?'Buyer':flow[0].toUpperCase()+flow.slice(1);let lead={name:'New concierge lead',initials:'NL',email:email+(phone?' · '+phone:''),intent,budget:'To be qualified',status:'New',agent:intent==='Seller'?'Jordan Mitchell':intent==='Investor'?'Ryan Davis':'Sarah Kim',time:'Just now'};leads.unshift(lead);save();renderLeads();
  try { const result=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:lead.name,email,phone,intent,summary:'Captured by Ava during a '+intent.toLowerCase()+' conversation.',consent:true})}); if(!result.ok) throw new Error('offline'); const info=await result.json(); showToast(info.delivered?'Lead saved to Google Sheets and routed to '+lead.agent:'Lead captured and routed to '+lead.agent); } catch { showToast('Lead captured locally and routed to '+lead.agent); }
  return `Perfect—thank you. I’ve created your private request and routed it to ${lead.agent}, our ${intent.toLowerCase()} specialist. They’ll have the context from this conversation. Would you like to share a preferred time for a quick call?`}
function save(){localStorage.setItem('estateflow-leads',JSON.stringify(leads));$('#lead-count').textContent=leads.length;$('#all-count').textContent=leads.length}
function renderLeads(query=''){const rows=leads.filter(x=>JSON.stringify(x).toLowerCase().includes(query.toLowerCase())).map(l=>`<div class="lead-row"><div class="lead-person"><span class="priority-avatar ${l.intent==='Seller'?'gold':l.intent==='Investor'?'purple':'blue'}">${esc(l.initials||initials(l.name))}</span><div><b>${esc(l.name)}</b><small>${esc(l.email)}</small></div></div><span class="badge ${l.intent.toLowerCase()}">${l.intent}</span><span>${l.budget}</span><span class="lead-status ${l.status==='New'?'new':l.status==='Appointment'?'appt':''}">${l.status}</span><span>${l.agent}</span><button class="row-menu">•••</button></div>`).join('');$('#lead-table').innerHTML=`<div class="lead-head"><span>LEAD</span><span>INTENT</span><span>BUDGET</span><span>STATUS</span><span>ASSIGNED TO</span><span></span></div>${rows||'<div class="lead-row">No matching leads</div>'}`;save()}
function showToast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800)}
$$('.nav-item,[data-page]').forEach(btn=>btn.addEventListener('click',()=>{let page=btn.dataset.page;if(!page)return;$$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===page));$$('.page').forEach(p=>p.classList.toggle('active',p.id===page+'-page'));$('#crumb').textContent=btn.textContent.replace(/\s+/g,' ').trim().replace(/✦|◉|⌁|◫|✧|♙|⚙/g,'').trim()||'AI Concierge';$('#sidebar').classList.remove('open')}));
async function respond(val){
 message(val,'user'); chatHistory.push({role:'user',content:val});
 let reply;
 try {
   if(/@|\d{7,}/.test(val)) reply=await captureLead(val);
   else { const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:chatHistory.slice(-12)})}); if(!r.ok)throw new Error(); reply=(await r.json()).reply; }
 } catch { reply=await answer(val); }
 message(reply); chatHistory.push({role:'assistant',content:reply});
}
$('#chat-form').addEventListener('submit',e=>{e.preventDefault();let input=$('#chat-input');if(!input.value.trim())return;let val=input.value;input.value='';respond(val)});
$('#quick-prompts').addEventListener('click',e=>{if(e.target.tagName!=='BUTTON')return;respond(e.target.textContent)});
$('#new-chat').onclick=()=>{welcome();showToast('New private conversation started')};
$('#lead-search').addEventListener('input',e=>renderLeads(e.target.value));
$('#add-demo-lead').onclick=()=>{leads.unshift({name:'Morgan Reeves',initials:'MR',email:'morgan.reeves@email.com',intent:'Buyer',budget:'$650k–$800k',status:'New',agent:'Sarah Kim',time:'Just now'});renderLeads();showToast('Demo lead added to inbox')};
$('.menu-toggle').onclick=()=>$('#sidebar').classList.toggle('open');
welcome();renderLeads();loadServerLeads();
