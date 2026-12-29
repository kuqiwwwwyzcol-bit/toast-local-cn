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
local encoded
---@ffi
---@return string
function localPairs()
 if encoded then return encoded end
 local dict={["won a race"]="赢得一场比赛",["You placed 1st!"]="你排名第一！"}
 local function add(k,v)
  if type(k)=="string" and type(v)=="string" and #k>0 and #v>0 and #v<4000 and v~=k then dict[k]=v end
 end
 local base=m.steam_path()
 local stats=fs.join(base,"appcache","stats")
 local plugins=fs.join(base,"millennium","plugins")
 local function scan(dir,pattern,cb)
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
     if type(v)=="table" then add(v.english,v.schinese) end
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
 encoded=json.encode(dict)
 return encoded
end
return {on_load=function() m.ready() end,on_unload=function() end}
