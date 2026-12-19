const names='일월화수목금토', pad=n=>String(n).padStart(2,'0')
function today(){
 const d=new Date()
 return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
}
const day=s=>Date.parse(s+'T00:00:00Z')/86400000
const iso=n=>new Date(n*86400000).toISOString().split('T')[0]
const weekday=n=>new Date(n*86400000).getUTCDay()
const sum=a=>a.reduce((x,y)=>x+y,0)
const done=c=>c.base+sum(Object.values(c.log))
function plan(c,date){
 const start=Math.max(day(date),day(c.start||date)), diff=day(c.due)-day(date), count=done(c), now=c.log[date]||0
 const left=c.total-count, length=Math.max(0,day(c.due)-start+1)
 let slots=Math.floor(length/7)*c.days.length
 for(let i=0;i<length%7;i++) if(c.days.includes(weekday(start+i))) slots++
 const pace=Math.ceil((left+now)/Math.max(slots,1))
 const goal=start===day(date)&&c.days.includes(weekday(start))?pace:0
 return {diff,count,now,left,slots,pace,goal,remaining:Math.max(0,goal-now)}
}
function subtract(c,n){
 for(const k of Object.keys(c.log).sort().reverse()){
  const v=Math.min(n,c.log[k])
  c.log[k]-=v
  if(!c.log[k]) delete c.log[k]
  n-=v
  if(!n) return
 }
 c.base-=n
}
function valid(list){
 const date=s=>typeof s==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(day(s))&&iso(day(s))===s
 const num=n=>Number.isInteger(n)&&n>=0&&n<=999999
 return Array.isArray(list)&&list.every(c=>c&&typeof c.course==='string'&&c.course.trim()&&c.course.length<=80&&num(c.total)&&c.total&&num(c.base)&&date(c.due)&&(c.start===undefined||(date(c.start)&&c.start<=c.due))&&(c.book===undefined||typeof c.book==="boolean")&&Array.isArray(c.days)&&c.days.length&&new Set(c.days).size===c.days.length&&c.days.every(n=>num(n)&&n<7)&&c.log&&typeof c.log==='object'&&!Array.isArray(c.log)&&Object.entries(c.log).every(([k,v])=>date(k)&&num(v))&&done(c)<=c.total)
}
