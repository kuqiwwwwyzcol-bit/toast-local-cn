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
async function refresh(){
 if(running)return;
 running=true;
 let delay=600000;
 try{
  let first=true,errors=0,more=false;
  for(;;){
   const raw=first?await backend.localPairs():more?await backend.localPage():await backend.nextBatch();
   const data=typeof raw==="string"?JSON.parse(raw):raw;
   if(data.retry){
    if(++errors>=3)break;
    await new Promise(r=>setTimeout(r,errors*10000));
    continue;
   }
   errors=0;
   if(first)dictionary.clear();
   for(const [k,v] of Object.entries(data.pairs||{}))
    if(typeof v==="string"&&k!==v)dictionary.set(k.trim(),v);
   if(!data.more)updateOpenViews();
   first=false;
   more=!!data.more;
   if(more)continue;
   if(!data.remaining)break;
   await new Promise(r=>setTimeout(r,1200));
  }
 }catch{delay=60000;console.warn("Toast Local: refresh failed")}
 finally{running=false;setTimeout(refresh,delay)}
}
export default definePlugin(()=>{
 void refresh();
 watch(document);
 try{watchOverlayRows()}catch{console.warn("Toast Local: overlay hook unavailable")}
 const attach=p=>{try{watch(p.window?.document??p.document)}catch{}};
 setInterval(()=>{try{for(const p of window.g_PopupManager.GetPopups())attach(p)}catch{}},600);
 Millennium.AddWindowCreateHook?.(p=>{try{watch(p.window?.document??p.document)}catch{}});
 return {title:"Steam 成就汉化",content:<div>游戏库成就列表、Shift + Tab 和跳杯通知共用本地词库。默认通过 Google 在后台补译缺失的英文成就。跳杯只读本地词库。关闭联网请在 plugins 下创建 toast-local-cn.offline 并重启。</div>};
});
