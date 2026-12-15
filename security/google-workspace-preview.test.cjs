'use strict';
// Tests only locally generated examples; no Google account, OAuth token, API
// call, network request, or production workspace data is used.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const google=require('../integration/google-workspace-preview.js');
test('synthetic dates follow Pacific calendar days across midnight and daylight saving',()=>{
  const source=fs.readFileSync('integration/google-workspace-preview.js','utf8');
  for(const [instant,expected,next] of [
    ['2026-12-11T04:30:00Z','2026-12-10','2026-12-11'],
    ['2026-03-08T07:30:00Z','2026-03-07','2026-03-08'],
    ['2026-03-08T08:30:00Z','2026-03-08','2026-03-09'],
    ['2026-11-01T07:30:00Z','2026-11-01','2026-11-02']
  ]){
    class Clock extends Date { constructor(...args){super(...(args.length?args:[instant]));} }
    const ctx={Date:Clock,Intl,module:{exports:{}}};
    vm.runInNewContext(source,ctx);
    const preview=ctx.module.exports.syntheticMorningBriefing();
    assert.equal(preview.date,expected);
    assert.equal(preview.items[0].date,expected);
    assert.equal(preview.items[2].date,next);
    assert.equal(ctx.module.exports.syntheticCalendar()[0].date,expected);
  }
});
test('preview is explicitly synthetic-only',()=>{
  assert.equal(google.mode,'synthetic-only');
  assert.ok(Object.isFrozen(google));
});
test('synthetic events normalize to calendar records',()=>{
  const rows=google.syntheticCalendar();
  assert.equal(rows.length,3);
  assert.ok(rows.every(x=>x.source.includes('synthetic')&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)));
  assert.equal(google.calendarEvent({id:'1',summary:'All-day',start:{date:'2026-12-12'}}).allDay,true);
  assert.equal(google.calendarEvent({id:'1',summary:'Timed',start:{dateTime:'2026-12-12T13:30:00-08:00'}}).time,'13:30');
});
test('invalid calendar entries are rejected',()=>{
  assert.equal(google.calendarEvent({summary:'No date',start:{}}),null);
  assert.equal(google.calendarEvent({summary:'',start:{date:'2026-12-10'}}),null);
  assert.deepEqual(google.normalizeCalendar(null),[]);
});
test('synthetic Gmail preview uses header metadata and not content',()=>{
  const rows=google.syntheticMail();
  assert.equal(rows.length,2);
  assert.equal(rows[0].unread,true);
  const raw={id:'test1',threadId:'thread1',snippet:'PRIVATE CONTENT',payload:{
    body:{data:'PRIVATE BODY'},headers:[{name:'Subject',value:'Header only'},{name:'From',value:'Tester <tester@example.test>'}]}};
  const cleaned=google.gmailMetadata(raw);
  assert.equal(cleaned.subject,'Header only');
  assert.equal(cleaned.from,'Tester <tester@example.test>');
  assert.doesNotMatch(JSON.stringify(cleaned),/PRIVATE/);
  assert.equal(google.gmailMetadata({}),null);
});
test('adapter input caps prevent unlimited preview records',()=>{
  const raw={id:'1',summary:'X',start:{date:'2026-12-10'}};
  assert.equal(google.normalizeCalendar(Array(100).fill(raw)).length,20);
  assert.equal(google.calendarEvent({id:'x',summary:'x'.repeat(300),start:{date:'2026-12-10'}}).title.length,180);
});
test('no Google credential, network, or persistence paths are introduced',()=>{
  const preview=fs.readFileSync('integration/google-workspace-preview.js','utf8');
  const app=fs.readFileSync('app.js','utf8');
  const html=fs.readFileSync('index.html','utf8');
  assert.doesNotMatch(preview,/\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|\.from\(['"]workspaces/);
  assert.match(app,/function googleWorkspacePreview\(\)/);
  assert.match(app,/SIMULATED DATA ONLY/);
  assert.match(html,/<script src="integration\/google-workspace-preview\.js"><\/script>/);
  assert.match(html,/script-src 'self';/);
  assert.doesNotMatch(html,/accounts\.google\.com\/gsi\/client|https:\/\/www\.googleapis\.com/);
});

test('ChatGPT Option A is a copy-only, privacy-scoped prompt with no Google event transfer',()=>{
  const app=fs.readFileSync('app.js','utf8');
  assert.match(app,/const chatgptCalendarPrompt=/);
  assert.match(app,/if\(a==='google-copy-prompt'\)/);
  assert.match(app,/btn\('Copy ChatGPT calendar briefing request','google-copy-prompt'\)/);
  assert.match(app,/only if that use is permitted by my institution/);
  assert.match(app,/Do not copy calendar events into Chief of Staff/);
  assert.match(app,/Do not paste real university calendar details/);
  assert.doesNotMatch(app,/GoogleWorkspacePreview\.syntheticMail\(\)\s*\.forEach\([^]*state\./);
});

test('Option A weekly planning uses copy-only generic instructions with no sync',()=>{
  const app=fs.readFileSync('app.js','utf8');
  assert.match(app,/const chatgptWeeklyPlannerPrompt=/);
  assert.match(app,/if\(a==='google-copy-weekly'\)/);
  assert.match(app,/btn\('Copy ChatGPT weekly plan request','google-copy-weekly'\)/);
  assert.match(app,/Do not create, update, move or delete Google Calendar events/);
  assert.match(app,/Do not send email, call outside services, or automatically store anything in Chief of Staff or Supabase/);
  assert.match(app,/If the institutional permission for using connected calendar data is unclear/);
  assert.match(app,/Direct read-only Google Calendar synchronization is proposed for Version 2\.0/);
});

test('synthetic morning briefing fixture has no live account data and finite structured items',()=>{
  const example=google.syntheticMorningBriefing();
  assert.equal(example.kind,'synthetic-morning-briefing');
  assert.ok(example.items.length>0 && example.items.length<=12);
  assert.ok(example.items.every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date) && /^\d{2}:\d{2}$/.test(x.time)));
  assert.ok(example.priorities.every(x=>!/@/.test(x)));
  assert.doesNotMatch(JSON.stringify(example),/humboldt\.edu|token|attendee|oauth/i);
});
test('synthetic preview remains separate from workspace cloud data and expires on lock',()=>{
  const app=fs.readFileSync('app.js','utf8');
  assert.match(app,/let briefingPreviewEnabled=false/);
  assert.match(app,/function syntheticBriefingPreview\(\)/);
  assert.match(app,/GoogleWorkspacePreview\.syntheticMorningBriefing\(\)/);
  assert.match(app,/if\(a==='briefing-demo-on'\)/);
  assert.match(app,/if\(a==='briefing-demo-off'\)/);
  assert.match(app,/function lock\(\)\{briefingPreviewEnabled=false/);
  assert.match(app,/SIMULATED — NOT SAVED/);
  assert.doesNotMatch(app,/state\.briefs\.push\(syntheticBriefingPreview/);
});

test('sample calendar stays within the current Pacific Monday–Sunday week',()=>{
  const source=fs.readFileSync('integration/google-workspace-preview.js','utf8');
  for(const [instant,first,last,today] of [
    ['2026-03-08T08:30:00Z','2026-03-02','2026-03-08','2026-03-08'],
    ['2026-12-14T12:00:00Z','2026-12-14','2026-12-20','2026-12-14']
  ]){
    class Clock extends Date {constructor(...args){super(...(args.length?args:[instant]));}}
    const ctx={Date:Clock,Intl,module:{exports:{}}};vm.runInNewContext(source,ctx);
    const events=ctx.module.exports.syntheticWeekCalendar();
    assert.ok(events.every(e=>e.date>=first&&e.date<=last));
    assert.ok(events.some(e=>e.id==='week-today'&&e.date===today));
    assert.ok(events.some(e=>e.allDay));
  }
});
