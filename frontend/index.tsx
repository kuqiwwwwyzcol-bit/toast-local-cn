import {definePlugin, Millennium} from "millennium";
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
function inspect(root){
 if(!root?.querySelectorAll)return;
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
 seen.add(doc);
 new (doc.defaultView.MutationObserver)(list=>{
 for(const m of list){
 if(m.type==="characterData"){if(m.target.parentElement?.closest(sel))inspect(m.target.parentElement);continue}
 for(const n of m.addedNodes)if(n.nodeType===1)inspect(n);else if(m.target.closest?.(sel))inspect(m.target)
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
   if(first)inspect(document);
   first=false;
   more=!!data.more;
   if(more)continue;
   if(!data.remaining){inspect(document);break;}
   await new Promise(r=>setTimeout(r,1200));
  }
 }catch{delay=60000;console.warn("Toast Local: refresh failed")}
 finally{running=false;setTimeout(refresh,delay)}
}
export default definePlugin(()=>{
 void refresh();
 watch(document);
 const attach=p=>{try{watch(p.window?.document??p.document)}catch{}};
 setInterval(()=>{try{for(const p of window.g_PopupManager.GetPopups())attach(p)}catch{}},600);
 Millennium.AddWindowCreateHook?.(p=>{try{watch(p.window?.document??p.document)}catch{}});
 return {title:"成就通知汉化",content:<div>默认通过 Google 在后台补译缺失的英文成就。跳杯只读本地词库。关闭联网请在 plugins 下创建 toast-local-cn.offline 并重启。</div>};
});
