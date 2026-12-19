const slot='studyon.link.'+location.pathname.replace(/index\.html$/,'')
const token=location.hash.slice(1)||localStorage.getItem(slot)||''
const cloud=!!token, storageKey=cloud?slot+'.'+token:'studyon.v1'
const endpoint=databaseURL.replace(/\/$/,'')+'/plans/'+token+'.json'
let version='',busy=false,serial=0
const state=s=>$('state').textContent=s
function accept(data,v){
 if(!valid(data)||!v)throw Error()
 version=v
 list=data
 try{localStorage.setItem(storageKey,JSON.stringify(data));localStorage.setItem(slot,token)}catch{}
 state('동기화됨')
 render()
}
async function pull(){
 if(busy||document.hidden||$('editor').open||$('prefs').open)return
 const id=++serial
 try{
 const r=await fetch(endpoint,{headers:{'X-Firebase-ETag':'true'},cache:'no-store',signal:AbortSignal.timeout(9000)})
 if(!r.ok)throw Error()
 const raw=await r.json(),v=r.headers.get('etag')
 if(id!==serial||$('editor').open||$('prefs').open)return
 if(v!==version||!version)accept(raw===null?[]:JSON.parse(raw),v)
 else state('동기화됨')
 }catch{if(id===serial)state('연결 확인 필요')}
}
async function pushData(next){
 if(!version||busy){alert('연결을 확인하고 동기화 후 다시 시도하세요.');return false}
 busy=true;serial++;state('저장 중')
 document.body.inert=true
 try{
 const r=await fetch(endpoint,{method:'PUT',headers:{'If-Match':version,'Content-Type':'application/json','X-Firebase-ETag':'true'},body:JSON.stringify(JSON.stringify(next)),signal:AbortSignal.timeout(12000)})
 if(r.status===412){
 $('editor').close();$('prefs').close()
 alert('다른 기기에서 먼저 저장했어요. 최신 기록을 확인한 뒤 다시 입력해 주세요.')
 return false
 }
 if(!r.ok)throw Error()
 accept(next,r.headers.get('etag')||'refresh')
 return true
 }catch{state('저장 확인 필요');alert('저장을 확인하지 못했어요. 새로고침해서 기록을 확인해 주세요.');return false}
 finally{busy=false;document.body.inert=false;setTimeout(pull,100)}
}
function boot(){
 read();render()
 window.addEventListener('hashchange',()=>location.reload())
 function connect(){
 const raw=prompt('카카오톡 메시지 전체를 복사해 붙여넣으세요. 기존 기기 기록은 그대로 남고 자동으로 합쳐지지 않아요.')
 if(!raw)return
 const code=raw.match(/(?:#|%23|^)([a-f0-9]{64})(?![a-f0-9])/i)
 if(!code)return alert('전용 코드가 없어요. 보내는 분에게 설정에서 비밀 링크를 다시 복사해 달라고 해 주세요.')
 location.hash=code[1].toLowerCase()
 }
 $('connect').onclick=connect
 if(!cloud){
 state('기기 저장')
 $('connect').hidden=false
 $('notice').textContent='이 기기에만 저장 중이에요. 다른 기기와 동기화하려면 전용 링크로 연결하세요.'
 return
 }
 $('notice').textContent='링크를 가진 사람은 누구나 기록을 읽고 변경할 수 있어요. 개인 기기에서만 사용하세요.'
 if(!/^[a-f0-9]{64}$/.test(token)||!/^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(databaseURL)){
 state('연결 설정 필요');connect.hidden=false;return
 }
 $('copy').hidden=false
 $('copy').onclick=async()=>{
 const url=location.href.split('#')[0]+'#'+token
 try{await navigator.clipboard.writeText(url);$('copy').textContent='복사했어요'}catch{prompt('비밀 링크',url)}
 }
 state('연결 중');pull()
 setInterval(pull,15000)
 document.addEventListener('visibilitychange',pull)
 window.addEventListener('focus',pull)
}

