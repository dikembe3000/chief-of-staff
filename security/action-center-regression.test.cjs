'use strict';
// Offline, synthetic-only regression tests. Executes selected production functions
// in a Node VM without a browser, Supabase credentials, or network access.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const app = fs.readFileSync('app.js','utf8');
function segment(start,end) {
  const a=app.indexOf(start),b=app.indexOf(end,a+start.length);
  assert.ok(a>=0 && b>a, 'Production source anchors exist: '+start);
  return app.slice(a,b);
}
const production = segment('function taskOrigin(', 'const recurrenceTypes=')+
  '\n'+segment('// V1.9.3: synthetic-only in-memory demonstration', 'function calendar(full)')+
  '\n'+segment('function weekDates(){', 'function analytics(full)')+
  '\n'+segment('// V1.7.3: view-only filters', 'function render(){document.body.className');

function fixture() {
  let nextId=0, renderCount=0;
  const state={
    tasks: [
      {id:'t-over',name:'Overdue item',cat:'Teaching',due:'2026-12-09',high:false,done:false},
      {id:'t-today',name:'Urgent today',cat:'Research',due:'2026-12-10',high:true,done:false},
      {id:'t-week',name:'Upcoming item',cat:'Research',due:'2026-12-15',high:false,done:false},
      {id:'t-later',name:'Later item',cat:'Teaching',due:'2027-01-10',high:false,done:false},
      {id:'t-unscheduled',name:'Undated item',cat:'Service',due:'',high:false,done:false},
      {id:'t-complete',name:'Completed task',cat:'Service',due:'2026-12-10',high:false,done:true}
    ],
    follows:[{id:'f1',name:'Synthetic person',topic:'Follow up on example',due:'2026-12-11',done:false}],
    grants:[{id:'g1',name:'Sample grant',due:'2026-12-12'}],
    meetings:[{id:'m1',name:'Synthetic meeting',actions:[
      {id:'a1',task:'Meeting recommendation',cat:'Administration',due:'2026-12-13',high:true,transferred:false}
    ]}],
    projectReports:[{id:'r1',title:'Progress example',deadline:'2026-12-16',actions:'First report action\nSecond report action',converted:[]}],
    events:[{id:'e1',name:'Calendar example',date:'2026-12-10',time:'09:30'}],
    blocks:[{id:'b1',name:'Focus block',date:'2026-12-10',time:'11:00'}],
    categories:['Teaching','Administration','Research','Service']
  };
  const context={
    state,ready:true,blocked:false,meetingSelected:'',reportSelected:'',view:'',weekOffset:0,
    GoogleWorkspacePreview:{mode:'synthetic-only',syntheticMorningBriefing:()=>({headline:'Synthetic morning',priorities:['Sample work'],items:[]})},
    // Same escaping and navigation serialization contract as app.js.
    esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
    btn:(label,action,id='')=>'<button data-action="'+action+'" data-id="'+String(id)+'">'+label+'</button>',
    panel:(title,body)=>'<section><h2>'+title+'</h2>'+body+'</section>',
    navlink:(name)=>'<button data-action="nav" data-id="'+name+'">View all</button>',
    fmt:d=>d || 'No deadline',today:()=> '2026-12-10',
    uid:()=> 'synthetic-task-'+(++nextId),
    render:()=>{renderCount++},
    confirm:()=>true,
    alert:(msg)=>{throw new Error('Unexpected alert: '+msg)}
  };
  vm.createContext(context);
  vm.runInContext(production,context,{filename:'production-app-functions.js'});
  return {
    ctx:context,state,
    html:()=>vm.runInContext('actionCenter()',context),
    set:(expression)=>vm.runInContext(expression,context),
    renders:()=>renderCount
  };
}
test('date categories use stored ISO dates, without moving everything to No deadline',()=>{
  const f=fixture(),h=f.html();
  assert.match(h,/<h2>Overdue<\/h2>[\s\S]*Overdue item/);
  assert.match(h,/<h2>Today<\/h2>[\s\S]*Urgent today/);
  assert.match(h,/<h2>Next 7 days<\/h2>[\s\S]*Upcoming item/);
  assert.match(h,/<h2>Later<\/h2>[\s\S]*Later item/);
  assert.match(h,/<h2>No deadline<\/h2>[\s\S]*Undated item/);
  assert.doesNotMatch(h,/Completed task/);
});
test('daily scheduling defaults overdue and undated tasks to today and preserves future deadlines',()=>{
  const f=fixture();
  f.state.tasks.find(x=>x.id==='t-unscheduled').high=true;
  const h=f.set('dailyPriorities()');
  assert.match(h,/data-action="week-plan" data-id="t-over:2026-12-10"/);
  assert.match(h,/data-action="week-plan" data-id="t-unscheduled:2026-12-10"/);
  assert.match(h,/data-action="week-plan" data-id="t-week:2026-12-15"/);
  assert.equal(f.state.tasks.find(x=>x.id==='t-over').due,'2026-12-09');
});
test('project reporting escapes untrusted report content and identifiers',()=>{
  const f=fixture(),payload='</textarea><img src=x onerror=alert(1)>',id='id" autofocus onfocus="alert(1)';
  f.state.reportingProjects=[{id,name:payload,category:payload,instructions:payload}];
  f.state.projectReports=[{id,projectId:id,date:'2026-12-10',title:payload,progress:payload,milestones:payload,deadline:'',decisions:payload,actions:payload,converted:[]}];
  f.ctx.reportCategories=[];
  vm.runInContext(segment('function reportHub(){','function hubDialog('),f.ctx);
  // Use the production button serializer to exercise attribute escaping as well.
  vm.runInContext(segment('function btn(', 'function navlink('),f.ctx);
  const html=f.set('reportHub()');
  assert.doesNotMatch(html,/<img src=x|data-id="id" autofocus/);
  assert.match(html,/&lt;\/textarea&gt;&lt;img/);
  assert.match(html,/id&quot; autofocus onfocus=&quot;alert\(1\)/);
});
test('meeting rendering escapes attributes, textareas, raw notes and action content',()=>{
  const f=fixture(),payload='</textarea><img src=x onerror=alert(1)>',id='meeting" autofocus onfocus="alert(1)';
  f.state.categories=[payload];
  f.state.meetings=[{id,name:payload,date:'2026-12-10',agenda:payload,prep:[{text:payload,done:false}],summary:payload,discussion:payload,decisions:payload,unresolved:payload,nextAgenda:payload,actions:[{task:payload,owner:payload,due:'',status:'Suggested',cat:payload,high:false,transferred:false}]}];
  f.state.meetingTemplates=[{id,name:payload}];
  f.ctx.meetingSelected=id;f.ctx.meetingRaw={summary:payload,chat:payload};
  f.ctx.meetingFields=['summary','discussion','decisions','unresolved','nextAgenda'];
  vm.runInContext(segment('function meetingPanel(){','function meetingNew('),f.ctx);
  const html=f.set('meetingPanel()');
  assert.doesNotMatch(html,/<img src=x|value="meeting" autofocus/);
  assert.match(html,/&lt;\/textarea&gt;&lt;img/);
  assert.match(html,/meeting&quot; autofocus onfocus=&quot;alert\(1\)/);
});
test('deadline filter excludes all other sections and leaves workspace state unchanged',()=>{
  const f=fixture(),before=JSON.stringify(f.state);
  f.set("actionWindow='Today'");
  const h=f.html();
  assert.match(h,/Urgent today/);
  assert.doesNotMatch(h,/Overdue item|Upcoming item|Undated item/);
  assert.equal(JSON.stringify(f.state),before);
});
test('combined source, high priority, and search filter',()=>{
  const f=fixture();
  f.set("actionSource='Task manager';actionHighOnly=true;actionSearch='URGENT'");
  const h=f.html();
  assert.match(h,/Urgent today/);
  assert.doesNotMatch(h,/Overdue item|Meeting recommendation|Upcoming item/);
  assert.match(h,/1 of 11 items shown/);
});
test('blank workspace shows no items and safe empty states',()=>{
  const f=fixture();for(const key of ['tasks','follows','grants','meetings','projectReports'])f.state[key]=[];
  const h=f.html();
  assert.match(h,/0 of 0 items shown/);
  assert.match(h,/No matching items/);
});
test('meeting conversion is confirmed, linked, and deduplicated',()=>{
  const f=fixture();
  assert.equal(f.set("transferSource('meeting','m1','a1')"),true);
  assert.equal(f.set("transferSource('meeting','m1','a1')"),false);
  const tasks=f.state.tasks.filter(t=>t.sourceType==='meeting');
  assert.equal(tasks.length,1);
  assert.equal(tasks[0].due,'2026-12-13');
  assert.equal(tasks[0].sourceId,'m1');
  assert.equal(tasks[0].sourceActionId,'a1');
  assert.equal(f.state.meetings[0].actions[0].transferred,true);
  assert.equal(f.renders(),1);
  assert.equal((f.html().match(/Meeting recommendation/g)||[]).length,1);
});
test('report conversion keeps source index and deadline, and cannot duplicate',()=>{
  const f=fixture();
  assert.equal(f.set("transferSource('report','r1',0)"),true);
  assert.equal(f.set("transferSource('report','r1',0)"),false);
  const tasks=f.state.tasks.filter(t=>t.sourceType==='report');
  assert.equal(tasks.length,1);
  assert.equal(tasks[0].due,'2026-12-16');
  assert.equal(tasks[0].sourceId,'r1');
  assert.equal(tasks[0].sourceActionIndex,0);
  assert.deepEqual(f.state.projectReports[0].converted,[0]);
  assert.equal((f.html().match(/First report action/g)||[]).length,1);
  assert.match(f.html(),/Second report action/);
});
test('source navigation opens matching meeting or project report',()=>{
  const f=fixture();
  f.set("openSource('meeting','m1')");
  assert.equal(f.ctx.meetingSelected,'m1');
  assert.equal(f.ctx.view,'Meeting management');
  f.set("openSource('report','r1')");
  assert.equal(f.ctx.reportSelected,'r1');
  assert.equal(f.ctx.view,'Project Reporting Hub');
});
test('unsafe content is escaped in rendered Action Center',()=>{
  const f=fixture();
  f.state.tasks[0].name='<img src=x onerror=alert(1)>';
  const h=f.html();
  assert.doesNotMatch(h,/<img src=x/);
  assert.match(h,/&lt;img src=x onerror=alert\(1\)&gt;/);
});
test('transfers are blocked while workspace is locked or save-conflicted',()=>{
  const f=fixture();
  f.ctx.ready=false;
  assert.equal(f.set("transferSource('meeting','m1','a1')"),false);
  f.ctx.ready=true;f.ctx.blocked=true;
  assert.equal(f.set("transferSource('report','r1',0)"),false);
  assert.equal(f.state.tasks.length,6);
});

test('V1.8 daily priorities groups overdue, today, next week, and schedule without mutations',()=>{
  const f=fixture(),before=JSON.stringify(f.state),h=f.set('dailyPriorities()');
  assert.match(h,/Needs attention[\s\S]*Overdue item/);
  assert.match(h,/Needs attention[\s\S]*Urgent today/);
  assert.match(h,/Today’s schedule[\s\S]*Calendar example/);
  assert.match(h,/Today’s schedule[\s\S]*Focus block/);
  assert.match(h,/Next 7 days[\s\S]*Upcoming item/);
  assert.doesNotMatch(h,/Completed task|Later item|Undated item/);
  assert.equal(JSON.stringify(f.state),before);
});
test('V1.8 schedule navigation offers direct edit links',()=>{
  const f=fixture(),h=f.set('dailyPriorities()');
  assert.match(h,/data-action="action-open" data-id="event:e1"/);
  assert.match(h,/data-action="action-open" data-id="block:b1"/);
  assert.match(h,/data-action="action-open" data-id="task:t-today"/);
  assert.match(h,/data-action="source-open" data-id="meeting:m1"/);
});
test('V1.8 daily overview handles empty data and high priority unscheduled items',()=>{
  const f=fixture();
  f.state.tasks=[{id:'h1',name:'Urgent undated task',due:'',high:true,done:false}];
  for(const k of ['events','blocks','follows','grants','meetings','projectReports'])f.state[k]=[];
  const h=f.set('dailyPriorities()');
  assert.match(h,/High-priority items without deadlines[\s\S]*Urgent undated task/);
  assert.match(h,/No commitments in this section/);
});
test('V1.8 daily briefing escapes untrusted titles',()=>{
  const f=fixture();f.state.events[0].name='<script>alert(1)</script>';
  const h=f.set('dailyPriorities()');
  assert.doesNotMatch(h,/<script>alert/);
  assert.match(h,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('V1.8.2 week commitments include each module once and exclude completed/transferred actions',()=>{
  const f=fixture(),before=JSON.stringify(f.state);
  const today=f.set("weekCommitments('2026-12-10')");
  assert.equal(today.length,2);
  assert.equal(today.filter(x=>x.name==='Urgent today').length,1);
  assert.equal(today.filter(x=>x.name==='Calendar example').length,1);
  const future=f.set("weekCommitments('2026-12-13')");
  assert.equal(future.filter(x=>x.name==='Meeting recommendation').length,1);
  assert.equal(JSON.stringify(f.state),before);
});
test('V1.8.2 planner shows dated commitments, work blocks, and Plan time',()=>{
  const f=fixture(),h=f.set("planner(true)");
  assert.match(h,/Urgent today/);
  assert.match(h,/Meeting recommendation/);
  assert.match(h,/Focus block/);
  assert.match(h,/data-action="week-plan" data-id="t-today:2026-12-10"/);
  assert.match(h,/data-action="source-open" data-id="meeting:m1"/);
  assert.match(h,/Current week/);
  assert.doesNotMatch(h,/Completed task|Later item/);
});
test('V1.8.2 compact overview does not repeat all detailed commitments',()=>{
  const f=fixture(),h=f.set('planner(false)');
  assert.match(h,/Weekly planner/);
  assert.match(h,/Focus block/);
  assert.doesNotMatch(h,/Meeting recommendation|Upcoming item|Urgent today/);
  assert.match(h,/Open Weekly planner to see due commitments/);
});
test('V1.8.2 weekly view reflects converted meeting actions as tasks only',()=>{
  const f=fixture();
  f.set("transferSource('meeting','m1','a1')");
  const result=f.set("weekCommitments('2026-12-13')");
  assert.equal(result.filter(x=>x.name==='Meeting recommendation').length,1);
  assert.equal(result.find(x=>x.name==='Meeting recommendation').kind,'task');
});
test('V1.8.2 weekly commitment labels are HTML escaped',()=>{
  const f=fixture();
  f.state.tasks[1].name='<img src=x onerror=alert(1)>';
  const h=f.set("planner(true)");
  assert.doesNotMatch(h,/<img src=x/);
  assert.match(h,/&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('V1.8.3 task completion uses explicit confirmation and retains scheduled work blocks',()=>{
  const f=fixture();
  f.state.blocks.push({id:'planned1',name:'Urgent today',date:'2026-12-10',time:'13:00',taskId:'t-today'});
  assert.equal(f.set("linkedBlocks('t-today').length"),1);
  assert.equal(f.set("completeLinkedTask('t-today')"),true);
  assert.equal(f.state.tasks.find(t=>t.id==='t-today').done,true);
  assert.equal(f.state.tasks.find(t=>t.id==='t-today').completed,'2026-12-10');
  assert.equal(f.set("completeLinkedTask('t-today')"),false);
  assert.equal(f.state.blocks.find(b=>b.id==='planned1').taskId,'t-today');
  assert.equal(f.renders(),1);
  assert.doesNotMatch(f.set("planner(true)"),/data-action="task-complete" data-id="t-today"/);
});
test('V1.8.3 completion refuses edits on locked or conflicted workspace',()=>{
  const f=fixture();f.ctx.ready=false;
  assert.equal(f.set("completeLinkedTask('t-over')"),false);
  f.ctx.ready=true;f.ctx.blocked=true;
  assert.equal(f.set("completeLinkedTask('t-over')"),false);
  assert.equal(f.state.tasks.find(t=>t.id==='t-over').done,false);
});
test('V1.8.3 linked block counts appear in priorities and Action Center, escaped safely',()=>{
  const f=fixture();
  f.state.blocks.push({id:'planned1',name:'Example',date:'2026-12-10',time:'13:00',taskId:'t-today'});
  assert.match(f.html(),/1 planned block\(s\)/);
  assert.match(f.set('dailyPriorities()'),/1 planned block\(s\)/);
  assert.match(f.set('planner(true)'),/Urgent today/);
});
test('V1.8.3 linked block validation, saving, cancel reset and lock behavior remain explicit',()=>{
  assert.match(app,/if\(editType==='block'&&!editId&&planTaskId&&state\.tasks\.some/);
  assert.match(app,/v\.taskId=planTaskId/);
  assert.match(app,/else if\(a==='cancel'\)\{recEdit=null;hubEdit=null;planTaskId=null/);
  assert.match(app,/function lock\(\)\{briefingPreviewEnabled=false;planTaskId=null/);
  assert.match(app,/if\(v\?\.blocks\?\.some\(b=>b\.taskId!==undefined/);
});


test('V1.8.4 completed tasks disappear consistently across all three planning views',()=>{
  const f=fixture();
  assert.match(f.html(),/Urgent today/);
  assert.match(f.set('dailyPriorities()'),/Urgent today/);
  assert.match(f.set('planner(true)'),/Urgent today/);
  assert.equal(f.set("completeLinkedTask('t-today')"),true);
  assert.doesNotMatch(f.html(),/Urgent today/);
  assert.doesNotMatch(f.set('dailyPriorities()'),/Urgent today/);
  assert.doesNotMatch(f.set('planner(true)'),/Urgent today/);
  assert.equal(f.state.tasks.find(t=>t.id==='t-today').completed,'2026-12-10');
});
test('V1.8.4 canceled completion makes no state changes or render',()=>{
  const f=fixture(),before=JSON.stringify(f.state);
  f.ctx.confirm=()=>false;
  assert.equal(f.set("completeLinkedTask('t-today')"),false);
  assert.equal(JSON.stringify(f.state),before);
  assert.equal(f.renders(),0);
});
test('V1.8.4 cross-view linked block behavior survives task completion',()=>{
  const f=fixture();
  f.state.blocks.push({id:'linked1',name:'Focus on urgent',date:'2026-12-10',time:'15:00',taskId:'t-today'});
  assert.match(f.html(),/1 planned block\(s\)/);
  assert.match(f.set('dailyPriorities()'),/1 planned block\(s\)/);
  assert.match(f.set('planner(true)'),/Focus on urgent/);
  assert.equal(f.set("completeLinkedTask('t-today')"),true);
  assert.doesNotMatch(f.html(),/Urgent today/);
  assert.match(f.set('dailyPriorities()'),/Focus on urgent/);
  assert.match(f.set('planner(true)'),/Focus on urgent/);
  assert.equal(f.state.blocks.find(b=>b.id==='linked1').taskId,'t-today');
});
test('V1.8.4 duplicate task conversions remain prevented after changing task status',()=>{
  const f=fixture();
  assert.equal(f.set("transferSource('meeting','m1','a1')"),true);
  const t=f.state.tasks.find(t=>t.sourceActionId==='a1');
  assert.ok(t);
  assert.equal(f.set("completeLinkedTask('"+t.id+"')"),true);
  assert.equal(f.set("transferSource('meeting','m1','a1')"),false);
  assert.equal(f.state.tasks.filter(t=>t.sourceActionId==='a1').length,1);
  assert.equal(f.set("transferSource('report','r1',0)"),true);
  const p=f.state.tasks.find(t=>t.sourceActionIndex===0);
  assert.equal(f.set("completeLinkedTask('"+p.id+"')"),true);
  assert.equal(f.set("transferSource('report','r1',0)"),false);
  assert.equal(f.state.tasks.filter(t=>t.sourceActionIndex===0).length,1);
});
test('V1.8.4 unlinked and orphaned work blocks display without throwing',()=>{
  const f=fixture();
  f.state.blocks.push({id:'orphan',name:'Historical work',date:'2026-12-10',time:'14:00',taskId:'missing-task'});
  assert.match(f.set('planner(true)'),/Linked task no longer exists/);
  assert.match(f.set('planner(false)'),/Historical work/);
  assert.match(f.set('dailyPriorities()'),/Historical work/);
});
test('V1.8.4 rendered linked task name is escaped as untrusted input',()=>{
  const f=fixture();
  f.state.blocks.push({id:'linked1',name:'Safe work',date:'2026-12-10',time:'15:00',taskId:'t-today'});
  f.state.tasks.find(t=>t.id==='t-today').name='<svg onload=alert(1)>';
  const h=f.set('planner(true)');
  assert.doesNotMatch(h,/<svg onload=/);
  assert.match(h,/&lt;svg onload=alert\(1\)&gt;/);
});
test('V1.8.4 planning views do not mutate workspace until a confirmed action',()=>{
  const f=fixture(),before=JSON.stringify(f.state);
  f.set('dailyPriorities()');f.html();f.set('planner(true)');f.set('planner(false)');
  assert.equal(JSON.stringify(f.state),before);
  assert.equal(f.renders(),0);
});
test('V1.8.4 security-critical production gates remain in place',()=>{
  const html=fs.readFileSync('index.html','utf8');
  assert.match(html,/script-src 'self';/);
  assert.match(html,/object-src 'none'/);
  assert.match(app,/currentLevel!=='aal2'/);
  assert.match(app,/Workspace import is paused pending university authorization\./);
  assert.match(app,/if\(!ready\|\|blocked\)return false;/);
  assert.match(app,/if\(v\?\.blocks\?\.some\(b=>b\.taskId!==undefined/);
});

test('sample calendar appears read-only in both views and never mutates workspace',()=>{
  const f=fixture(), before=JSON.stringify(f.state);
  f.ctx.GoogleWorkspacePreview.syntheticWeekCalendar=()=>[
    {id:'one',title:'Sample <meeting>',date:'2026-12-10',time:'09:00',endTime:'10:00'},
    {id:'two',title:'Different day',date:'2026-12-11',time:'11:00',endTime:'12:00'}
  ];
  f.set('calendarPreviewEnabled=true');
  const daily=f.set('dailyPriorities()'),weekly=f.set('planner(true)');
  assert.match(daily,/Sample &lt;meeting&gt;/);
  assert.doesNotMatch(daily,/Different day/);
  assert.match(weekly,/Sample &lt;meeting&gt;/);
  assert.match(weekly,/Different day/);
  assert.match(daily,/09:00–10:00 Pacific/);
  assert.equal(JSON.stringify(f.state),before);
  f.set('calendarPreviewEnabled=false');
  assert.doesNotMatch(f.set('dailyPriorities()'),/Sample &lt;meeting&gt;/);
});
