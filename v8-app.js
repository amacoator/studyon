const $=id=>document.getElementById(id), key=storageKey, f=$('form').elements
let list=[], date=today(), selected=day(date), month=false,  editing=-1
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
let filter=0,book=false,logBook=false
function render(){
 date=today()
 $('date').textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'})
 const labels=['강의','문제집']
 $('stats').innerHTML='<div class="labels"><b></b><b>오늘 목표</b><b>오늘 완료</b><b>남은 양</b><b>진도율</b></div>'+labels.map((label,j)=>{
 const group=list.filter(c=>!!c.book===!!j),p=group.map(c=>plan(c,date))
 const rate=percent(sum(p.map(x=>x.count)),sum(group.map(c=>c.total)))
 const values=['goal','now','remaining'].map(field=>sum(p.map(x=>x[field])))
 return '<div class="metrics"><b>'+label+'</b>'+[...values,rate].map((n,i)=>'<strong>'+n+'<em>'+(i===3?'%':j?'쪽':'강')+'</em></strong>').join('')+'</div>'+bar(rate)
 }).join('')
 const filters=['전체','강의','문제집','완료']
 $('filters').innerHTML=filters.map((s,i)=>'<button aria-pressed="'+(filter===i)+'">'+s+'</button>').join('')
 Array.from($('filters').children).forEach((b,i)=>b.onclick=()=>{filter=i;render()})
 tabs('logs',labels,logBook,v=>logBook=v)
 tabs('views',['주간','달력'],month,v=>{month=v;selected=day(date)})
 const groups=[[],[]]
 list.forEach((c,i)=>{
 const book=!!c.book,unit=book?'쪽':'강'
 if(filter===1&&book||filter===2&&!book)return
 const {left,count,diff,slots,pace,goal,remaining,now}=plan(c,date)
 const future=c.start>date
 if((filter===3)!==!left)return
 const tag=!left?(book?'완료':'완강'):diff===0?'D-Day':diff>0?'D-'+diff:'D+'+(-diff)
 const info=!left?'학습 완료':!slots?'목표일 또는 학습 요일을 조정해 주세요':future?'시작 예정 · 학습일마다 '+pace+unit:!goal?'오늘은 휴식일 · 학습일마다 '+pace+unit:remaining?(book?'목표일까지 풀려면':'목표일까지 완강하려면')+'<br><mark>오늘 '+remaining+unit+(remaining<goal?' 더':'')+(book?' 풀기':' 수강')+'</mark>':'<mark>오늘 목표 달성!</mark>'
 const detail=left&&goal&&slots?'<small>오늘 목표 '+goal+unit+' 중 '+now+unit+' 완료'+(book&&remaining?' · '+(count+remaining)+'쪽까지':'')+'</small>':''
 groups[+book].push(`<article><div class="row"><b>${escapeName(c.course)}</b><button aria-label="계획 수정" data-edit="${i}">${icon('edit')}</button></div>
 <small>${c.start?c.start+' ~ ':''}${c.due} · <mark>${tag}</mark></small>
 <div class="row progress"><small>총 ${c.total}${unit} · 완료 ${count}${unit} · 남은 ${left}${unit}</small><mark>${percent(count,c.total)}%</mark></div>${bar(percent(count,c.total))}
 <div class="row controls ${book?"book":""}"><div class="daily">${info}${detail}</div><button data-minus="${i}" ${count?'':'disabled'}>−1${unit}</button>${book&&left?'<button data-page="'+i+'">쪽수 입력</button>':""}<button class="primary" data-plus="${i}" ${left?'':'disabled'}>+1${unit}</button></div></article>`)
 })
 $('courses').innerHTML=groups.map((items,j)=>items.length?'<div class="cluster"><h3>'+labels[j]+' <mark>'+items.length+'</mark></h3>'+items.join('')+'</div>':'').join('')||
 '<div class="empty"><div>'+icon(filter===3?'check':'play')+'</div><b>'+(filter===3?'완료한 학습이 없어요':'진행 중인 학습이 없어요')+'</b>'+(filter===3?'':'<button id="first">＋ 학습 추가하기</button>')+'</div>'
 if($('first'))$('first').onclick=chooseStudy
 historyView()
}
function historyView(){
 const group=list.filter(c=>!!c.book===logBook),u=logBook?'쪽':'강'
 const daily=n=>sum(group.map(c=>c.log[iso(n)]||0))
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
 return `<button data-day="${n}" class="${n===selected?'picked':''} ${iso(n)===date?'today':''}" aria-label="${iso(n)} ${v}${u}">${month?(i+1)+'<small>'+(v?v+u:'')+'</small>':'<small>'+v+'</small><div style="height:'+(5+v/max*78)+'px"></div><span>'+names[weekday(n)]+'</span>'}</button>`
 }).join('')+'</div>'
 $('history').innerHTML=html+'<div class="row summary">'+(month?'월간':'주간')+' 합계<mark>'+sum(nums) +u+'</mark></div><details '+(month||selected!==day(date)?'open':'')+'><summary>'+label(selected)+' 학습 기록 · '+daily(selected) +u+'</summary>'+ (group.filter(c=>c.log[iso(selected)]).map(c=>'<p>'+escapeName(c.course)+' · '+c.log[iso(selected)] +u+'</p>').join('')||'<p>학습 기록이 없어요.</p>')+'</details>'
 const move=v=>{selected=v?(month?Date.UTC(y,m+v,1)/86400000:selected+7*v):day(date);historyView()}
 $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('current').onclick=()=>move(0)
 document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{selected=+b.dataset.day;historyView();$('history').querySelector('details').open=true})
}
function edit(i){
 if(i<0&&!cloud&&!confirm('현재 기기 저장 모드입니다. 이 계획은 다른 기기와 동기화되지 않아요. 동기화하려면 취소 후 전용 링크를 열어 주세요. 이 기기에만 등록할까요?'))return
 if(i>=0)book=!!list[i].book
 editing=i
 const c=list[i]
 $('title').textContent=(book?'문제집':'강의')+(c?' 수정':' 추가')
 $('nameLabel').textContent=book?'문제집 이름':'강의 이름'
 f.course.placeholder=book?'문제집 이름을 입력하세요':'강의 이름을 입력하세요'
 $('totalLabel').textContent=book?'목표 쪽수':'전체 강의 수'
 $('baseLabel').textContent=book?'푼 쪽수 (어디까지)':'수강한 강의 수'
 $('dueLabel').textContent=book?'목표 완료일':'목표 완강일'
 f.start.value=c?.start||[today(),c?.due,...Object.keys(c?.log||{})].filter(Boolean).sort()[0]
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
 if(f.start.value>f.due.value)return alert("목표일은 시작일과 같거나 이후여야 해요.")
 const days=Array.from(document.querySelectorAll('#days :checked'),b=>+b.value)
 if(!days.length)return alert('학습 요일을 선택해 주세요.')
 const next=structuredClone(list), c=next[editing]||{base:0,log:{}}
 const change=+f.base.value-done(c)
 if(change<0)subtract(c,-change)
 else c.base+=change
 Object.assign(c,{book,start:f.start.value,days,total:+f.total.value,course:f.course.value.trim(),due:f.due.value})
 if(editing<0)next.push(c)
 if(done(c)===c.total)filter=3
 else if(filter===3||editing<0)filter=0
 if(await commit(next))$('editor').close()
}
$('remove').onclick=async()=>{
 if(!confirm('이 계획과 학습 기록을 모두 삭제할까요?'))return
 const next=list.slice();next.splice(editing,1)
 if(await commit(next))$('editor').close()
}
$('courses').onclick=async e=>{
 const b=e.target.closest('button')?.dataset
 if(!b)return
 if('edit'in b)return edit(+b.edit)
 const next=structuredClone(list),c=next[b.plus??b.minus??b.page]
 if(!c)return
 if('page'in b){
 const before=done(c),answer=prompt('몇 쪽까지 풀었나요? 현재 '+before+'쪽 / 목표 '+c.total+'쪽')
 if(answer===null)return
 const value=Number(answer)
 if(!Number.isInteger(value)||value<=before||value>c.total)return alert((before+1)+'부터 '+c.total+' 사이의 쪽수를 입력하세요.')
 const k=today();c.log[k]=(c.log[k]||0)+value-before
 }else if('plus'in b){const k=today();c.log[k]=(c.log[k]||0)+1}
 else subtract(c,1)
 if(done(c)===c.total)filter=3
 else if(filter===3)filter=0
 await commit(next)
}
function chooseStudy(){$('choose').showModal()}
$('add').onclick=chooseStudy
;['lecture','workbook'].forEach((id,i)=>$(id).onclick=()=>{$('choose').close();book=!!i;edit(-1)})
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
 if(confirm(data.length+'개 계획으로 현재 데이터를 모두 교체할까요?')){filter=0;if(await commit(data))$('prefs').close()}
 }catch{alert('올바른 뚜터디온 백업 파일을 선택하세요.')}
}
function refresh(){if(today()!==date){selected=day(today());render()}}
setInterval(refresh,15000);window.addEventListener('focus',refresh)
window.addEventListener('storage',e=>{if(!cloud&&e.key===key){$('editor').close();read();render()}})
boot()




