/* v1.9.3 synthetic daily-briefing to planner preview.
 * Temporary, read-only, browser-memory only: no fetch, storage, OAuth, or workspace writes.
 * Do not paste university messages, protected event details, personal identifiers, or secrets.
 */
(function(root){
'use strict';
const str=(x,max=160)=>typeof x==='string'?x.trim().slice(0,max):'';
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&
  !Number.isNaN(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
const validTime=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
function normalize(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||input.synthetic!==true)
   throw Error('Only a deliberately marked synthetic example can be previewed.');
 const dated=(array,label,max=30)=>{
   if(!Array.isArray(array)||array.length>max)throw Error(label+' must be a limited list.');
   return array.map((v)=>{
     if(!v||typeof v!=='object'||Array.isArray(v)||!validDate(v.date)||!str(v.title))
       throw Error('Invalid '+label+' record.');
     if(v.time!==undefined&&v.time!==''&&!validTime(v.time))throw Error('Invalid '+label+' time.');
     return {date:v.date,title:str(v.title),time:validTime(v.time)?v.time:''};
   });
 };
 if(!validDate(input.date))throw Error('Briefing needs a valid ISO date.');
 if(!Array.isArray(input.priorities)||input.priorities.length>8||
    input.priorities.some(x=>!str(x)))throw Error('Priorities must be a short text list.');
 if(!str(input.summary,1500))throw Error('Briefing summary is required.');
 return {synthetic:true,date:input.date,summary:str(input.summary,1500),
  priorities:input.priorities.map(x=>str(x)),
  events:dated(input.events||[],'calendar events'),
  focusBlocks:dated(input.focusBlocks||[],'focus blocks')};
}
function syntheticFixture(start){
 if(!validDate(start))throw Error('Invalid example date.');
 const plus=n=>{const d=new Date(start+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 return normalize({synthetic:true,date:start,
  summary:'FICTIONAL EXAMPLE: Prepare project materials and protect research focus time.',
  priorities:['Review fictional class outline','Prepare sample project update','Review research planning notes'],
  events:[{date:plus(0),time:'09:00',title:'Fictional team check-in'},
          {date:plus(2),time:'13:00',title:'Fictional project meeting'}],
  focusBlocks:[{date:plus(0),time:'11:00',title:'Sample teaching preparation'},
               {date:plus(1),time:'10:00',title:'Sample research focus'},
               {date:plus(3),time:'14:00',title:'Sample administration block'}]});
}
const parse=text=>{if(typeof text!=='string'||text.length>12000)throw Error('Example too large.');let json;
 try{json=JSON.parse(text)}catch{throw Error('Use the structured JSON format shown by the synthetic example.')}
 return normalize(json);};
const api=Object.freeze({mode:'synthetic-preview-only',normalize,syntheticFixture,parse});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.BriefingPreview=api;
})(typeof globalThis!=='undefined'?globalThis:this);
