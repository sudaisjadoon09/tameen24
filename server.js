/**
 * EstateFlow AI local production-style server.
 * API credentials stay in .env and are never delivered to the browser.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

function loadEnv(file = path.join(__dirname, '.env')) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}
loadEnv();
const PORT = Number(process.env.PORT || 8080);
const PUBLIC_DIR = path.join(__dirname, 'build');
const MAX_MESSAGE = 1800;
const DATA_DIR = path.join(__dirname, 'data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
function readLeads() { try { return JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8')); } catch { return []; } }
function writeLeads(leads) { fs.mkdirSync(DATA_DIR, {recursive:true}); fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2)); }
const SYSTEM_PROMPT = `You are Ava, the premium AI Property Concierge for Aurelia Estates, a US residential real-estate agency in Austin, Texas.
Your purpose is to help buyers, sellers, and investors, qualify their intent naturally, and guide them to a consultation or showing.
Tone: warm, polished, concise, attentive, never pushy. Keep normal responses under 110 words.
Gather details progressively: target area, budget, property needs, timeline, financing/pre-approval, then name and preferred contact method. Never demand every field at once.
Critical compliance: Follow Fair Housing rules. Never make recommendations, steering, or statements related to protected characteristics, schools, crime, safety, demographics, religion, race, disability, family status, national origin, sex, or similar. Do not give legal, tax, mortgage, or investment advice; offer a licensed professional handoff instead. Never invent property availability, prices, market statistics, or agency policies. If a fact is unavailable, say so plainly.
When a person expresses serious interest in a showing, valuation, or agent, warmly offer to arrange a request and ask for their name and best email or phone number.`;

function json(res, status, body) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); }
function readBody(req) { return new Promise((resolve,reject) => { let raw=''; req.on('data',chunk=>{ raw+=chunk; if(raw.length>50000) req.destroy(); }); req.on('end',()=>{ try{resolve(raw?JSON.parse(raw):{})}catch{reject(new Error('Invalid JSON body'))} }); req.on('error',reject); }); }
function safeText(value) { return String(value || '').replace(/[<>]/g,'').trim(); }
function demoReply(message) {
 const m=message.toLowerCase();
 if(/sell|valuation|worth|value/.test(m)) return "I’d be glad to arrange a thoughtful valuation conversation. What neighborhood is the home in, and when are you considering a move?";
 if(/invest|rental|flip/.test(m)) return "Our investment specialist can help frame the right next conversation. Which Austin area interests you, and what investment range are you considering?";
 if(/showing|tour|appointment|book/.test(m)) return "Absolutely. I can prepare a private showing request. Which property or neighborhood would you like to see, and what day usually works best?";
 if(/buy|find|home|austin|property/.test(m)) return "I’d love to narrow the search with you. Which Austin neighborhood feels right, what budget range are you considering, and when would you like to move?";
 return "I can help with a home search, a private showing, a seller valuation, or investment opportunities. Are you exploring a purchase, a sale, or an investment?";
}
async function openRouterReply(messages) {
 const key=process.env.OPENROUTER_API_KEY;
 if(!key) return {reply:demoReply(messages.at(-1).content), mode:'demo'};
 const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`,'HTTP-Referer':process.env.OPENROUTER_SITE_URL||'http://localhost:8080','X-Title':process.env.OPENROUTER_APP_NAME||'EstateFlow AI'},body:JSON.stringify({model:process.env.OPENROUTER_MODEL||'google/gemma-3-27b-it:free',messages:[{role:'system',content:SYSTEM_PROMPT},...messages],temperature:.45,max_tokens:330})});
 const data=await response.json();
 if(!response.ok) throw new Error(data?.error?.message || `OpenRouter returned ${response.status}`);
 const reply=data?.choices?.[0]?.message?.content;
 if(!reply) throw new Error('The AI provider returned no reply');
 return {reply,mode:'live'};
}
async function sendLeadToSheet(lead) {
 const url=process.env.GOOGLE_SHEETS_WEBHOOK_URL;
 if(!url) return {delivered:false, destination:'local demo'};
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...lead,source:'EstateFlow AI',createdAt:new Date().toISOString()})});
 if(!response.ok) throw new Error(`Google Sheets webhook returned ${response.status}`);
 return {delivered:true,destination:'Google Sheets'};
}
function staticFile(req,res,urlPath) {
 const requested=urlPath==='/'?'/index.html':decodeURIComponent(urlPath);
 const filename=path.normalize(path.join(PUBLIC_DIR,requested));
 if(!filename.startsWith(PUBLIC_DIR)) return json(res,403,{error:'Forbidden'});
 fs.readFile(filename,(err,data)=>{if(err)return json(res,404,{error:'Not found'});const ext=path.extname(filename);const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.ico':'image/x-icon'};res.writeHead(200,{'Content-Type':types[ext]||'application/octet-stream'});res.end(data)});
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);
 try {
  if(req.method==='GET'&&url.pathname==='/api/health') return json(res,200,{ok:true,mode:process.env.OPENROUTER_API_KEY?'live':'demo',sheetsConfigured:Boolean(process.env.GOOGLE_SHEETS_WEBHOOK_URL)});
  if(req.method==='POST'&&url.pathname==='/api/chat') {
   const body=await readBody(req); const messages=Array.isArray(body.messages)?body.messages.slice(-12).map(m=>({role:m.role==='assistant'?'assistant':'user',content:safeText(m.content).slice(0,MAX_MESSAGE)})).filter(m=>m.content):[];
   if(!messages.length) return json(res,400,{error:'A message is required.'});
   return json(res,200,await openRouterReply(messages));
  }
  if(req.method==='GET'&&url.pathname==='/api/leads') return json(res,200,{leads:readLeads()});
  if(req.method==='POST'&&url.pathname==='/api/leads') {
   const body=await readBody(req); const lead={id:`lead_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,createdAt:new Date().toISOString(),status:'New',agent:'Unassigned',name:safeText(body.name).slice(0,100),email:safeText(body.email).slice(0,160),phone:safeText(body.phone).slice(0,40),intent:safeText(body.intent).slice(0,40),budget:safeText(body.budget).slice(0,80),location:safeText(body.location).slice(0,100),summary:safeText(body.summary).slice(0,1200),consent:Boolean(body.consent)};
   if(!lead.name || (!lead.email&&!lead.phone)) return json(res,400,{error:'A name and an email or phone number are required.'});
   const allLeads=readLeads(); allLeads.unshift(lead); writeLeads(allLeads); const result=await sendLeadToSheet(lead); return json(res,201,{ok:true,lead,...result});
  }
  if(req.method==='PATCH'&&url.pathname.startsWith('/api/leads/')) {
   const id=safeText(url.pathname.split('/').pop()); const body=await readBody(req); const allLeads=readLeads(); const lead=allLeads.find(item=>item.id===id);
   if(!lead) return json(res,404,{error:'Lead not found'});
   for(const key of ['status','agent','budget','location']) if(body[key]!==undefined) lead[key]=safeText(body[key]).slice(0,100);
   lead.updatedAt=new Date().toISOString(); writeLeads(allLeads); return json(res,200,{ok:true,lead});
  }
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
  return staticFile(req,res,url.pathname);
 } catch(error) { console.error(error.message); return json(res,500,{error:'We could not complete that action. Please try again.'}); }
});
server.listen(PORT,()=>console.log(`EstateFlow AI is running at http://localhost:${PORT} (${process.env.OPENROUTER_API_KEY?'OpenRouter live mode':'safe demo mode'})`));
