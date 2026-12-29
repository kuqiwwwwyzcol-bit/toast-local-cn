local fs=require("fs")
local m=require("millennium")
local json=require("json")
local function read(path)
 local f=io.open(path,"rb")
 if not f then return end
 local size=f:seek("end")
 if not size or size>16777216 then f:close();return end
 f:seek("set",0)
 local text=f:read("*a")
 f:close()
 return text
end
-- Read only achievement display fields from binary KeyValues.
local function parse(b)
 local i=1
 local function str()
  local j=assert(b:find("\0",i,true))
  local s=b:sub(i,j-1)
  i=j+1
  return s
 end
 local function object(depth)
  assert(depth<30)
  local o={}
  while i<=#b do
   local t=b:byte(i)
   i=i+1
   if t==8 then return o end
   local key=str()
   if t==0 then o[key]=object(depth+1)
   elseif t==1 then o[key]=str()
   elseif t==2 or t==3 or t==4 or t==6 then i=i+4
   elseif t==7 or t==10 then i=i+8
   else error("unsupported schema") end
  end
  return o
 end
 return object(0)
end
local http=require("http")
local queue,head={},1
local pages={}
local function pluginFile(name)
 return fs.join(m.steam_path(),"millennium","plugins",name)
end
local function offline()
 return fs.exists(pluginFile("toast-local-cn.offline"))
end
local function installed(base)
 local ids={}
 local function library(root)
  for _,e in ipairs(fs.list(fs.join(root,"steamapps")) or {}) do
   local id=e.name:match("^appmanifest_(%d+)%.acf$")
   if id then ids[id]=true end
  end
 end
 library(base)
 local vdf=read(fs.join(base,"steamapps","libraryfolders.vdf")) or ""
 for root in vdf:gmatch('"path"%s*"([^"]+)"') do
  root=root:gsub("\\\\","\\")
  if root:match("^%a:[/\\]") or root:sub(1,1)=="/" then pcall(library,root) end
 end
 return ids
end
local function clean(x)
 return x:match("^%s*(.-)%s*$")
end
local function cached()
 local out={}
 local f=io.open(pluginFile("toast-local-cn-cache.jsonl"),"rb")
 if f then
  for line in f:lines() do
   if line:match("^%s*{.*}%s*$") then
   local ok,part=pcall(json.decode,line)
   if ok and type(part)=="table" then
    for k,v in pairs(part) do
     if type(k)=="string" and type(v)=="string" then out[k]=v end
    end
   end
  end
  end
  f:close()
 end
 return out
end
---@ffi
---@return string
function localPairs()
 local base=m.steam_path()
 local stats=fs.join(base,"appcache","stats")
 local plugins=fs.join(base,"millennium","plugins")
 local ids=installed(base)
 local dict,missing={},{}
 -- Steam uses these English strings when no highlighted achievement is available.
 missing["won a race"]=true
 missing["You placed 1st!"]=true
 local function add(k,v)
  if type(k)=="string" and type(v)=="string" and #k>0 and #v>0 and #v<4000 and v~=k then dict[clean(k)]=v end
 end
 local function scan(dir,pattern,cb)
  if not fs.is_directory(dir) then return end
  for _,e in ipairs(fs.list(dir) or {}) do
   local id=e.name:match(pattern)
   if id and not e.is_symlink then pcall(function() cb(read(fs.join(dir,e.name)),id) end) end
  end
 end
 scan(stats,"^UserGameStatsSchema_(%d+)%.bin$",function(b,id)
  local root=parse(b)[id]
  for _,stat in pairs(root.stats) do
   for _,bit in pairs(stat.bits or {}) do
    for _,field in ipairs({"name","desc"}) do
     local v=(bit.display or {})[field]
     local en=type(v)=="table" and v.english or v
     if type(v)=="table" then add(en,v.schinese) end
     if ids[id] and type(en)=="string" and en:find("[A-Za-z]") and #en<=1200 then
      missing[clean(en)]=true
     end
    end
   end
  end
 end)
 scan(fs.join(plugins,"achievement-translator-cache"),"^(%d+)_schinese%.json$",function(b)
  for _,e in ipairs(json.decode(b).entries) do
   if not dict[e.name] then add(e.name,e.translatedName) end
   if not dict[e.description] then add(e.description,e.translatedDescription) end
  end
 end)
 pcall(function()
  local custom=json.decode(read(fs.join(plugins,"toast-local-cn.json")))
  for k,v in pairs(custom) do add(k,v) end
 end)
 local auto=cached()
 for k,v in pairs(auto) do if not dict[k] then add(k,v) end end
 queue,head={},1
 local total=0
 for k in pairs(missing) do
  total=total+1
  if not dict[k] and not auto[k] then queue[#queue+1]=k end
 end
 table.sort(queue)
 -- Bound each IPC response even with a large local library.
 pages={}
 local page,size={},0
 for k,v in pairs(dict) do
  page[k]=v
  size=size+#k+#v+10
  if size>=64000 then
   pages[#pages+1]=page
   page,size={},0
  end
 end
 return json.encode({pairs=page,remaining=#queue,more=#pages,total=total,offline=offline()})
end
---@ffi
---@return string
function localPage()
 local page=table.remove(pages)
 return json.encode({pairs=page or {},remaining=#queue,more=#pages})
end
local function escape(s)
 return (s:gsub("[^%w%.%-%_~]",function(c)return string.format("%%%02X",c:byte())end))
end
---@ffi
---@return string
function nextBatch()
 if offline() then return json.encode({offline=true,remaining=#queue-head+1}) end
 if not queue[head] then return '{"remaining":0}' end
 local url="https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=zh-CN"
 local n=0
 while n<40 and queue[head+n] do
  local part="&q="..escape(queue[head+n])
  if n>0 and #url+#part>5500 then break end
  url=url..part
  n=n+1
 end
 local ok,result=pcall(function()
  local res=http.get(url,{timeout=12,verify_ssl=true,user_agent="Mozilla/5.0"})
  assert(res and res.status==200)
  local list=json.decode(res.body)
  assert(type(list)=="table" and #list==n)
  local batch={}
  for i=1,n do
   local v=list[i]
   assert(type(v)=="string" and #v>0 and #v<4000)
   batch[queue[head+i-1]]=v
  end
  local data=json.encode(batch)
  local f=assert(io.open(pluginFile("toast-local-cn-cache.jsonl"),"ab"))
  local written=f:write(data,"\n")
  local closed=f:close()
  assert(written and closed)
  head=head+n
  return json.encode({pairs=batch,remaining=#queue-head+1})
 end)
 if not ok then return '{"retry":true}' end
 return result
end
---@ffi
---@param message string
---@return boolean
function saveProgress(message)
 if type(message)~="string" or #message>1000 then return false end
 local file=io.open(pluginFile("toast-local-cn-progress.txt"),"wb")
 if not file then return false end
 file:write(message)
 file:close()
 return true
end
return {on_load=function() m.ready() end,on_unload=function() end}
