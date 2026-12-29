import {definePlugin, Millennium, beforePatch, findModuleByExport} from "millennium";
const seen=new WeakSet();
const sel=".g8jFtJeCsLM-,.yscNxE-rhhU-";
const dictionary=new Map<string,string>();
function replace(el){
 if(!el||el.children.length)return;
 const s=el.textContent.trim();
 if(!s||/[一-鿿]/.test(s))return;
 const zh=dictionary.get(s);
 if(zh&&el.isConnected)el.textContent=zh;
}
const summarySelector=".wbX1SNFc-dk-,.ZwALGlXkFIw-,._2OfsOk14b-E-,.yierbQ6Y0bU-";
const rowSelector=".AchievementRow,.FG2fskqwjdY-";
const documents=new Set<WeakRef<Document>>();
const originals=new WeakMap<Element,{english:string,translated:string}>();

// Steam reuses rows when the user scrolls. Ignore our own writes.
function translateRow(row){
 if(row.matches(".jAdOiQfiTMg-,[aria-hidden=true]"))return;
 for(const field of row.querySelectorAll("h1,.Title,.AchievementTitle,.Description,.AchievementDescription,.Text,div,span,p")){
  if(field.children.length||!field.isConnected||field.closest("button,[role=progressbar],time,[aria-hidden=true]"))continue;
  const text=field.textContent.trim();
  const previous=originals.get(field);
  const english=previous?.translated===text?previous.english:text;
  if(!/[a-z]/i.test(english)||/[一-鿿]/.test(english))continue;
  const translated=dictionary.get(english);
  if(!translated||translated===text)continue;
  originals.set(field,{english,translated});
  field.textContent=translated;
 }
}
function updateOpenViews(){
 for(const ref of documents){
  const doc=ref.deref();
  if(!doc||doc.defaultView?.closed){documents.delete(ref);continue}
  try{inspect(doc)}catch{}
 }
}

// A Shift+Tab panel can be mounted in a separate React portal.
function watchOverlayRows(){
 const runtime=findModuleByExport((value,key)=>key==="jsx"&&typeof value==="function");
 if(!runtime)return;
 const remember=(el:HTMLElement|null)=>{if(el)watch(el.ownerDocument)};
 for(const key of ["jsx","jsxs"]){
  if(typeof runtime[key]!=="function")continue;
  beforePatch(runtime,key,(args)=>{
   const props=args[1];
   if(typeof props?.className!=="string"||!/(^|\s)(AchievementRow|FG2fskqwjdY-)(\s|$)/.test(props.className))return;
   if(!props.children)return;
   args[1]={...props,children:[props.children,<span key="toast-local-anchor" hidden aria-hidden="true" ref={remember}/>]};
  });
 }
}
function inspect(root){
 if(!root?.querySelectorAll)return;
 if(root.matches?.(summarySelector))replace(root);
 for(const field of root.querySelectorAll(summarySelector))replace(field);
 const parent=root.closest?.(rowSelector);
 if(parent)translateRow(parent);
 for(const row of root.querySelectorAll(rowSelector))translateRow(row);
 const blocks=[...root.querySelectorAll(sel)];
 const self=root.closest?.(sel);if(self)blocks.push(self);
 for(const block of blocks){
 if(block.matches(".yscNxE-rhhU-"))replace(block);
 for(const el of block.querySelectorAll(".vrYocdQ3Vas-,.ZgqLrqmkqtg-,.yscNxE-rhhU-"))replace(el);
 replace(block.closest(".vjeKRorxqWY-")?.querySelector(".RZ1644uUH-k-"));
 }
}
function watch(doc){
 if(!doc||seen.has(doc))return;
 if(!doc.defaultView)return;
 seen.add(doc);
 documents.add(new WeakRef(doc));
 new (doc.defaultView.MutationObserver)(list=>{
 for(const m of list){
 if(m.type==="characterData"){if(m.target.parentElement?.closest(sel+","+rowSelector+","+summarySelector))inspect(m.target.parentElement);continue}
 for(const n of m.addedNodes)if(n.nodeType===1)inspect(n);else if(m.target.closest?.(sel+","+rowSelector+","+summarySelector))inspect(m.target)
 }
 }).observe(doc,{childList:true,subtree:true,characterData:true});
 inspect(doc);
}
let running=false;
let scheduled;
let statusText="正在扫描本机成就";
let total=0, remaining=0;
let updated="";
const panels=new Set<HTMLElement>();

function drawProgress(panel:HTMLElement){
 const done=Math.max(0,total-remaining);
 const percent=total?Math.floor(done*100/total):0;
 panel.querySelector("[data-phase]").textContent=statusText;
 panel.querySelector("[data-count]").textContent=total?
  "已处理 "+done+" / "+total+" 条 · 剩余 "+remaining+" 条":
  "正在读取本地数据";
 panel.querySelector("[data-bar]").style.width=percent+"%";
 panel.querySelector("[data-percent]").textContent=total?percent+"%":"—";
 panel.querySelector("[data-time]").textContent=updated?"最近更新 "+updated:"";
 panel.querySelector("button").disabled=running;
}
function updateToolbar(doc:Document){
 const row=doc.querySelector<HTMLElement>(rowSelector);
 let bar=doc.getElementById("toast-local-rescan");
 if(!row||!row.getClientRects().length){bar?.remove();return}
 if(!bar){
  bar=doc.createElement("div");
  bar.id="toast-local-rescan";
  bar.style.cssText="position:fixed;right:24px;bottom:62px;display:flex;align-items:center;gap:12px;padding:8px 12px;background:#162332;color:#e2efff;border:1px solid #45627c;border-radius:6px;box-shadow:0 3px 14px #0006;font:14px sans-serif;z-index:10001;pointer-events:auto";
  const label=doc.createElement("span");
  const button=doc.createElement("button");
  button.type="button";
  button.style.cssText="display:block;padding:6px 12px;color:white;border:0;border-radius:4px;background:#146fa0;font:14px sans-serif;cursor:pointer";
  button.textContent="重新扫描";
  button.onclick=event=>{event.stopPropagation();void refresh()};
  bar.append(label,button);
  doc.body.appendChild(bar);
 }
 const label=bar.querySelector("span");
 const button=bar.querySelector("button");
 const message=total?"补译 "+(total-remaining)+" / "+total+" · "+Math.floor(100*(total-remaining)/total)+"%":statusText;
 if(label.textContent!==message)label.textContent=message;
 bar.title=statusText+" · "+updated;
 button.disabled=running;
 button.style.opacity=running?"0.65":"1";
 const caption=running?"扫描中…":"重新扫描";
 if(button.textContent!==caption)button.textContent=caption;
}
function syncToolbars(){
 for(const ref of documents){
  const doc=ref.deref();
  if(!doc||doc.defaultView?.closed){documents.delete(ref);continue}
  try{updateToolbar(doc)}catch{}
 }
}
function report(message:string){
 statusText=message;
 syncToolbars();
 updated=new Date().toLocaleTimeString("zh-CN",{hour12:false});
 if(message!=="正在加载本地词库"&&typeof backend.saveProgress==="function"){
  const done=Math.max(0,total-remaining);
  const detail=total?"已处理 "+done+" / "+total+" 条，剩余 "+remaining+" 条（"+Math.floor(done*100/total)+"%）":"";
  void backend.saveProgress([message,detail,"最近更新 "+new Date().toLocaleString("zh-CN")].join("\n")).catch(()=>{});
 }
 for(const panel of panels){
  if(panel.isConnected)drawProgress(panel);
  else panels.delete(panel);
 }
}
async function refresh(){
 if(running)return;
 if(scheduled)clearTimeout(scheduled);
 running=true;
 report("正在扫描本机成就");
 let delay=600000;
 try{
  let first=true,errors=0,more=false,offline=false;
  for(;;){
   const raw=first?await backend.localPairs():more?await backend.localPage():await backend.nextBatch();
   const data=typeof raw==="string"?JSON.parse(raw):raw;
   if(data.retry){
    if(++errors>=3){report("补译暂停 · 10 分钟后重试");break}
    report("请求或保存失败 · "+errors*10+" 秒后重试");
    await new Promise(r=>setTimeout(r,errors*10000));
    continue;
   }
   errors=0;
   if(first){
    dictionary.clear();
    total=data.total??data.remaining;
   }
   remaining=data.remaining;
   offline=offline||!!data.offline;
   for(const [k,v] of Object.entries(data.pairs||{}))
    if(typeof v==="string"&&k!==v)dictionary.set(k.trim(),v);
   first=false;
   more=!!data.more;
   if(more){report("正在加载本地词库");continue}
   updateOpenViews();
   if(offline){report("纯离线模式 · 已暂停联网补译");break}
   if(!remaining){report("本轮完成 · 约 10 分钟后重新扫描");break}
   report("后台补译中");
   await new Promise(r=>setTimeout(r,1200));
  }
 }catch{delay=60000;report("词库加载失败 · 1 分钟后重试")}
 finally{
  running=false;
  report(statusText);
  scheduled=setTimeout(refresh,delay);
 }
}
export default definePlugin(()=>{
 void refresh();
 watch(document);
 setInterval(syncToolbars,900);
 try{watchOverlayRows()}catch{console.warn("Toast Local: overlay hook unavailable")}
 const attach=p=>{try{watch(p.window?.document??p.document)}catch{}};
 setInterval(()=>{try{for(const p of window.g_PopupManager.GetPopups())attach(p)}catch{}},600);
 Millennium.AddWindowCreateHook?.(p=>{try{watch(p.window?.document??p.document)}catch{}});
 return {title:"Steam 成就汉化",content:
  <div style={{padding:"16px",fontSize:"14px",lineHeight:"1.7",maxWidth:"580px"}}
   ref={panel=>{if(panel){panels.add(panel);drawProgress(panel)}}}>
   <div style={{fontSize:"18px",fontWeight:600}}>补译进度 · v1.2.2</div>
   <div style={{display:"flex",justifyContent:"space-between",marginTop:"14px"}}>
    <span data-phase=""/><strong data-percent="" style={{color:"#72dfca"}}/>
   </div>
   <div style={{height:"8px",background:"#445363",borderRadius:"6px",margin:"10px 0"}}>
    <div data-bar="" style={{height:"100%",background:"#65d8c1",borderRadius:"6px"}}/>
   </div>
   <div data-count=""/><div data-time="" style={{opacity:0.75}}/>
   <button type="button" onClick={()=>void refresh()} style={{margin:"14px 0",padding:"7px 16px",cursor:"pointer"}}>重新扫描</button>
   <div>统计本机成就文本和两条模拟通知。名称与描述分开计数，相同文字合并。专名可能保留英文。</div>
   <p>默认使用 Google 后台补译。仅使用本地词库时，在 plugins 下创建 toast-local-cn.offline 并重启。</p>
  </div>};
});
