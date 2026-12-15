/* Version 1.9.0 — synthetic Google Workspace adapter preview.
 * This module makes NO network requests and accepts NO Google credentials.
 * Do not enable real OAuth, Gmail API, or Calendar API calls on this site
 * without approved account/data scope and institutional security review.
 */
(function(root){
  'use strict';
  const MAX=20;
  const clean=(s,n=180)=>typeof s==='string'?s.slice(0,n):'';
  const isoDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
  function calendarEvent(raw){
    if(!raw||typeof raw!=='object')return null;
    const start=raw.start||{},rawDate=clean(start.date||start.dateTime,64);
    const date=rawDate.slice(0,10);
    if(!isoDate(date)||!clean(raw.summary).trim())return null;
    const time=typeof start.dateTime==='string'&&/T\d{2}:\d{2}/.test(start.dateTime)
      ?start.dateTime.match(/T(\d{2}:\d{2})/)[1]:'';
    return {id:clean(raw.id,128),title:clean(raw.summary),date,time,
      allDay:!time,source:'Google Calendar synthetic preview'};
  }
  function gmailMetadata(raw){
    if(!raw||typeof raw!=='object')return null;
    const hs=Array.isArray(raw.payload?.headers)?raw.payload.headers:[];
    const header=key=>clean(hs.find(h=>typeof h?.name==='string'&&h.name.toLowerCase()===key)?.value);
    const id=clean(raw.id,128);
    if(!id)return null;
    return {id,threadId:clean(raw.threadId,128),
      from:header('from'),subject:header('subject')||'(No subject)',
      unread:Array.isArray(raw.labelIds)&&raw.labelIds.includes('UNREAD'),
      source:'Gmail synthetic preview'};
  }
  function normalizeCalendar(items){
    if(!Array.isArray(items))return [];
    return items.slice(0,MAX).map(calendarEvent).filter(Boolean)
      .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title));
  }
  function normalizeMail(items){
    if(!Array.isArray(items))return [];
    return items.slice(0,MAX).map(gmailMetadata).filter(Boolean);
  }
  function relativeDate(days){
    const pacificToday=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const d=new Date(pacificToday+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  const syntheticCalendar=()=>normalizeCalendar([
    {id:'synthetic-cal-1',summary:'Synthetic project check-in',start:{date:relativeDate(0)}},
    {id:'synthetic-cal-2',summary:'Synthetic planning meeting',start:{date:relativeDate(1)}},
    {id:'synthetic-cal-3',summary:'Synthetic milestone review',start:{date:relativeDate(3)}}
  ]);
  // Fixed fictional schedule anchored to the current Pacific week; no API calls.
  function syntheticWeekCalendar(){
    const current=relativeDate(0), d=new Date(current+'T12:00:00Z');
    d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
    const day=n=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
    return [
      {id:'week-today',title:'Sample planning meeting',date:current,time:'09:00',endTime:'10:00'},
      {id:'week-monday',title:'Sample project check-in',date:day(0),time:'11:00',endTime:'11:30'},
      {id:'week-wednesday',title:'Sample teaching workshop',date:day(2),time:'13:00',endTime:'14:00'},
      {id:'week-friday',title:'Sample all-day commitment',date:day(4),time:'',endTime:'',allDay:true}
    ].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
  }
  const syntheticMail=()=>normalizeMail([
    {id:'synthetic-mail-1',threadId:'synthetic-thread-1',labelIds:['INBOX','UNREAD'],
      payload:{headers:[{name:'From',value:'Alex Example <alex@example.test>'},{name:'Subject',value:'Synthetic review requested'}]}},
    {id:'synthetic-mail-2',threadId:'synthetic-thread-2',labelIds:['INBOX'],
      payload:{headers:[{name:'From',value:'Taylor Sample <taylor@example.test>'},{name:'Subject',value:'Synthetic meeting follow-up'}]}}
  ]);
  // Offline demonstration of a structured morning briefing. These are never real events.
  // A later authorized connector can supply a separately reviewed, validated source.
  function syntheticMorningBriefing(){
    return {
      kind:'synthetic-morning-briefing',date:relativeDate(0),
      headline:'Synthetic day: prepare, review and schedule focused work.',
      priorities:['Review a fictional project milestone','Prepare a sample teaching activity','Organize a synthetic research work block'],
      items:[
        {date:relativeDate(0),time:'09:00',type:'event',title:'Sample planning meeting'},
        {date:relativeDate(0),time:'13:00',type:'focus',title:'Sample teaching preparation'},
        {date:relativeDate(1),time:'10:00',type:'event',title:'Synthetic project check-in'},
        {date:relativeDate(2),time:'14:00',type:'focus',title:'Synthetic research focus block'},
        {date:relativeDate(3),time:'11:00',type:'task',title:'Review a fictional project milestone'}
      ]
    };
  }
  const api=Object.freeze({mode:'synthetic-only',calendarEvent,gmailMetadata,
    normalizeCalendar,normalizeMail,syntheticCalendar,syntheticWeekCalendar,syntheticMail,syntheticMorningBriefing});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GoogleWorkspacePreview=api;
})(typeof globalThis!=='undefined'?globalThis:this);

