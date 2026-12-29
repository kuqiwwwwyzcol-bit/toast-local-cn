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
export default definePlugin(()=>{
 backend.localPairs().then(raw=>{
 for(const [k,v] of Object.entries(typeof raw==="string"?JSON.parse(raw):raw))if(typeof v==="string")dictionary.set(k.trim(),v);
 inspect(document);
 }).catch(()=>console.warn("Toast Local: dictionary unavailable"));
 watch(document);
 const attach=p=>{try{watch(p.window?.document??p.document)}catch{}};
 setInterval(()=>{try{for(const p of window.g_PopupManager.GetPopups())attach(p)}catch{}},600);
 Millennium.AddWindowCreateHook?.(p=>{try{watch(p.window?.document??p.document)}catch{}});
 return {title:"成就通知汉化",content:<div>自动读取本地 Steam 词库。未收录的成就保留原文。</div>};
});
