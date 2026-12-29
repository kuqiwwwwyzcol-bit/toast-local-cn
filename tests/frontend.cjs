// Node 24+. No Steam, account, network or achievement APIs required.
const { readFileSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = readFileSync('frontend/index.tsx','utf8');
const code=source.slice(source.indexOf('const seen'),source.indexOf('export default'));
const js=stripTypeScriptTypes(code.slice(0,code.indexOf('function watchOverlayRows'))+code.slice(code.indexOf('function inspect(root)')));
async function scenario(remaining) {
  const timers=[];
  let calls=0;
  const context={
    console, document:{}, backend:{
      localPairs: async()=>({pairs:{'Known':'已有译文'},remaining}),
      nextBatch: async()=>{
        calls++;
        if(calls===1) return '{"retry":true}';
        return JSON.stringify({pairs:{'New':'新增译文'},remaining:0});
      }
    },
    setTimeout(fn,ms){timers.push(ms);if(ms<60000)queueMicrotask(fn)}
  };
  vm.runInNewContext(js,context);
  await context.refresh();
  assert.equal(calls,remaining?2:0);
  assert.equal(timers.at(-1),600000);
  assert.equal(vm.runInContext('remaining',context),0);
  assert.match(vm.runInContext('statusText',context),/本轮完成/);
  const parts={};
  context.drawProgress({querySelector:key=>parts[key]??={style:{}}});
  if(remaining)assert.equal(parts['[data-percent]'].textContent,'100%');
  function render(textContent,isConnected=true){
    const el={textContent,isConnected,children:[]};
    context.replace(el);
    return el.textContent;
  }
  const field={textContent:'Known',isConnected:true,children:[],closest:()=>null};
  const row={matches:()=>false,querySelectorAll:()=>[field]};
  context.translateRow(row);
  assert.equal(field.textContent,'已有译文');
  field.textContent='New';
  context.translateRow(row);
  assert.equal(field.textContent,remaining?'新增译文':'New');
  field.textContent='Known';
  context.translateRow({...row,matches:()=>true});
  assert.equal(field.textContent,'Known');
  assert.equal(render('Known'),'已有译文');
  assert.equal(render('New'),remaining?'新增译文':'New');
  assert.equal(render('Unknown'),'Unknown');
  assert.equal(render('Known',false),'Known');
  assert.equal(render('已有中文'),'已有中文');
  assert.equal(calls,remaining?2:0);
}
Promise.all([scenario(0),scenario(1)]).then(()=>console.log('PASS: offline, retry, background update, local-only rendering'));
