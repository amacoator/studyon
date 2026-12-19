const $=id=>document.getElementById(id), key=storageKey, f=$('form').elements
let list=[], date=today(), selected=day(date), month=false, finished=false, editing=-1
const paths={clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',plus:'M12 5v14M5 12h14',gear:'M10 2h4l.8 2.6 2 .9 2.6-.9 2 3.6-2 2v3.6l2 2-2 3.6-2.6-.9-2 .9L14 22h-4l-.8-2.6-2-.9-2.6.9-2-3.6 2-2v-3.6l-2-2 2-3.6 2.6.9 2-.9Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',play:'M3 6Q3 4 5 4H19Q21 4 21 6V17Q21 19 19 19H5Q3 19 3 17Z M10 8.5l5 3-5 3Z',edit:'M4 16L17 3l4 4L8 20l-5 1Z M14 6l4 4',calendar:'M3 5h18v16H3Z M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',chart:'M4 20v-6m7 6V9m7 11V4'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('i').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const escapeName=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
function read(){
 try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(!valid(data))throw Error();list=data}
 catch{alert('저장된 데이터를 읽지 못했어요. 브라우저 저장 권한과 백업을 확인해 주세요.')}
}
async function commit(next){
 try{if(!valid(next))throw Error();if(cloud)return await pushData(next);localStorage.setItem(key,JSON.stringify(next))}
 catch{alert('저장하지 못했어요. 입력값과 브라우저 저장 공간을 확인하세요.');return false}
 list=next;render();return true
}
function tabs(id,labels,active,change){
 $(id).innerHTML=labels.map((s,i)=>'<button aria-pressed="'+(i===+active)+'">'+s+'</button>').join('')
 Array.from($(id).children).forEach((b,i)=>b.onclick=()=>{change(!!i);render()})
}
const percent=(a,b)=>b?(a===b?100:Math.floor(a*100/b)):0
const bar=n=>'<div class="track"><div style="width:'+n+'%"></div></div>'
function render(){
 date=today()
 const p=list.map(c=>plan(c,date)), total=sum(list.map(c=>c.total)), count=sum(p.map(x=>x.count)), rate=percent(count,total)
 $('date').textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'})
 $('stats').innerHTML=[['calendar','오늘 목표',sum(p.map(x=>x.goal)),'강'],['check','오늘 완료',sum(p.map(x=>x.now)),'강'],['clock','오늘 남은 강의',sum(p.map(x=>x.remaining)),'강'],['chart','전체 진도율',rate,'%']].map(([k,label,n,u])=>'<div><span>'+icon(k)+label+'</span><strong>'+n+'<em>'+u+'</em></strong></div>').join('')+bar(rate)
 const complete=p.filter(x=>!x.left).length
 tabs('filters',['수강 중 '+(list.length-complete),'완강 '+complete],finished,v=>finished=v)
 tabs('views',['주간','달력'],month,v=>{month=v;selected=day(date)})
 $('courses').innerHTML=list.map((c,i)=>{
 const {left,count,diff,slots,pace,goal,remaining}=p[i]
 if(finished!==!left)return ''
 const tag=!left?'완강':diff===0?'D-Day':diff>0?'D-'+diff:'D+'+(-diff)
 const info=!left?'수강 완료':!slots?'목표일 또는 학습 요일을 조정해 주세요':!goal?'오늘은 휴식일 · 학습일마다 '+pace+'강':remaining?'목표일까지 완강하려면<br><mark>오늘 '+remaining+'강'+(remaining<goal?' 더':'')+' 수강</mark>':'<mark>오늘 목표 달성!</mark>'
 const detail=left&&goal&&slots?'<small>오늘 목표 '+goal+'강 중 '+p[i].now+'강 완료</small>':''
 return `<article><div class="row"><b>${escapeName(c.course)}</b><button aria-label="강의 수정" data-edit="${i}">${icon('edit')}</button></div>
 <small>${c.due} · <mark>${tag}</mark></small>
 <div class="row progress"><small>총 ${c.total}강 · 완료 ${count}강 · 남은 ${left}강</small><mark>${percent(count,c.total)}%</mark></div>${bar(percent(count,c.total))}
 <div class="row controls"><div class="daily">${info}${detail}</div><button data-minus="${i}" ${count?'':'disabled'}>−1강</button><button class="primary" data-plus="${i}" ${left?'':'disabled'}>+1강</button></div></article>`
 }).join('')||`<div class="empty"><div>${icon(finished?'check':'play')}</div><b>${finished?'아직 완강한 강의가 없어요':list.length?'모든 강의를 완강했어요':'등록된 강의가 없어요'}</b>${finished?'':'<button id="first">'+icon('plus')+' 강의 추가하기</button>'}</div>`
 if($('first'))$('first').onclick=()=>edit(-1)
 historyView()
}
function historyView(){
 const daily=n=>sum(list.map(c=>c.log[iso(n)]||0))
 const d=new Date(selected*86400000),y=d.getUTCFullYear(),m=d.getUTCMonth()
 const start=month?Date.UTC(y,m,1)/86400000:selected-(weekday(selected)+6)%7
 const size=month?Date.UTC(y,m+1,1)/86400000-start:7
 const nums=Array.from({length:size},(_,i)=>daily(start+i)),max=Math.max(1,...nums)
 const label=n=>iso(n).slice(5).replace('-','.')
 const heading=month?y+'년 '+(m+1)+'월':label(start)+' – '+label(start+6)
 let html=`<div class="row period"><button id="prev" aria-label="이전">‹</button><button id="current" title="오늘로 이동">${heading}</button><button id="next" aria-label="다음">›</button></div>`
 if(month)html+='<div class="calendar">'+[...'월화수목금토일'].map(s=>'<small>'+s+'</small>').join('')+'<div></div>'.repeat((weekday(start)+6)%7)
 else html+='<div class="week">'
 html+=nums.map((v,i)=>{
 const n=start+i
 return `<button data-day="${n}" class="${n===selected?'picked':''} ${iso(n)===date?'today':''}" aria-label="${iso(n)} ${v}강">${month?(i+1)+'<small>'+(v?v+'강':'')+'</small>':'<small>'+v+'</small><div style="height:'+(5+v/max*78)+'px"></div><span>'+names[weekday(n)]+'</span>'}</button>`
 }).join('')+'</div>'
 $('history').innerHTML=html+'<div class="row summary">'+(month?'월간':'주간')+' 합계<mark>'+sum(nums)+'강</mark></div><details '+(month||selected!==day(date)?'open':'')+'><summary>'+label(selected)+' 수강 기록 · '+daily(selected)+'강</summary>'+ (list.filter(c=>c.log[iso(selected)]).map(c=>'<p>'+escapeName(c.course)+' · '+c.log[iso(selected)]+'강</p>').join('')||'<p>수강 기록이 없어요.</p>')+'</details>'
 const move=v=>{selected=v?(month?Date.UTC(y,m+v,1)/86400000:selected+7*v):day(date);historyView()}
 $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('current').onclick=()=>move(0)
 document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{selected=+b.dataset.day;historyView();$('history').querySelector('details').open=true})
}
function edit(i){
 if(i<0&&!cloud&&!confirm('현재 기기 저장 모드입니다. 이 강의는 다른 기기와 동기화되지 않아요. 동기화하려면 취소 후 전용 링크를 열어 주세요. 이 기기에만 등록할까요?'))return
 editing=i
 const c=list[i]
 $('title').textContent=c?'강의 수정':'강의 추가'
 $('remove').hidden=!c
 f.course.value=c?.course||''
 f.total.value=c?.total||''
 f.base.value=c?done(c):0
 f.base.max=f.total.value||999999
 f.due.value=c?.due||''
 $('days').innerHTML=[1,2,3,4,5,6,0].map(n=>'<label><input type="checkbox" value="'+n+'" '+(!c||c.days.includes(n)?'checked':'')+'><span>'+names[n]+'</span></label>').join('')
 $('editor').showModal()
}
f.total.oninput=()=>f.base.max=f.total.value||999999
$('form').onsubmit=async e=>{
 e.preventDefault()
 const days=Array.from(document.querySelectorAll('#days :checked'),b=>+b.value)
 if(!days.length)return alert('학습 요일을 선택해 주세요.')
 const next=structuredClone(list), c=next[editing]||{base:0,log:{}}
 const change=+f.base.value-done(c)
 if(change<0)subtract(c,-change)
 else c.base+=change
 Object.assign(c,{days,total:+f.total.value,course:f.course.value.trim(),due:f.due.value})
 if(editing<0)next.push(c)
 finished=done(c)===c.total
 if(await commit(next))$('editor').close()
}
$('remove').onclick=async()=>{
 if(!confirm('이 강의와 수강 기록을 모두 삭제할까요?'))return
 const next=list.slice();next.splice(editing,1)
 if(await commit(next))$('editor').close()
}
$('courses').onclick=e=>{
 const b=e.target.closest('button')?.dataset
 if(!b)return
 if('edit'in b)return edit(+b.edit)
 const next=structuredClone(list),c=next[b.plus??b.minus]
 if(!c)return
 if('plus'in b){const k=today();c.log[k]=(c.log[k]||0)+1}
 else subtract(c,1)
 finished=done(c)===c.total
 commit(next)
}
$('add').onclick=()=>edit(-1)
$('settings').onclick=()=>$('prefs').showModal()
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('backup').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(list)],{type:'application/json'}))
 a.download='studyon-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('restore').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
 const data=JSON.parse(await file.text())
 if(!valid(data))throw Error()
 if(confirm(data.length+'개 강의로 현재 데이터를 모두 교체할까요?')){finished=false;if(await commit(data))$('prefs').close()}
 }catch{alert('올바른 스터디온 백업 파일을 선택하세요.')}
}
function refresh(){if(today()!==date){selected=day(today());render()}}
setInterval(refresh,15000);window.addEventListener('focus',refresh)
window.addEventListener('storage',e=>{if(!cloud&&e.key===key){$('editor').close();read();render()}})
boot()


