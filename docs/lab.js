import {compare} from './model.js';

const ids=['arrival','service','agents','saving','proposed','hours'];
const defaults=[12,15,2,40,3,8];
const $=id=>document.getElementById(id);
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
let latest;
function svg(tag,attrs,text){const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);if(text!==undefined)node.textContent=text;return node;}
function chart(a,b){
  const node=$('chart');node.replaceChildren();
  const max=Math.max(1,...a.map(v=>v.unfinished),...b.map(v=>v.unfinished));
  const ceiling=Math.ceil(max/4)*4,x=i=>48+i/(a.length-1)*644,y=n=>218-n/ceiling*190;
  for(let i=0;i<=4;i++){const value=ceiling*i/4;node.append(svg('line',{x1:48,x2:692,y1:y(value),y2:y(value),class:'gridline'}),svg('text',{x:39,y:y(value)+4,'text-anchor':'end'},value));}
  for(let i=0;i<a.length;i++){if(i!==0&&i!==a.length-1&&i%Math.max(1,Math.ceil((a.length-1)/6)))continue;node.append(svg('text',{x:x(i),y:243,'text-anchor':'middle'},i+'h'));}
  for(const [series,cls] of [[a,'baseline-line'],[b,'proposal-line']]){node.append(svg('polyline',{points:series.map((v,i)=>x(i)+','+y(v.unfinished)).join(' '),class:cls}));for(let i=0;i<series.length;i++){const point=svg('circle',{cx:x(i),cy:y(series[i].unfinished),r:3,class:cls});point.append(svg('title',{},i+'h: '+series[i].unfinished+' unfinished'));node.append(point);}}
}
function render(){
  const [arrivalsPerHour,serviceMinutes,agents,saving,proposedAgents,hours]=ids.map(id=>Number($(id).value));
  ids.forEach((id,i)=>{$(id+'-value').textContent=$(id).value+(id==='saving'?'%':'');});
  const input={arrivalsPerHour,serviceMinutes,agents,saving,proposedAgents,hours};
  const {current:a,proposed:b}=compare(input);latest={input,current:a,proposed:b};
  const delta=b.completed-a.completed,waitDelta=b.averageWait-a.averageWait;
  $('headline').textContent=delta>0?delta+' more requests completed':delta<0?Math.abs(delta)+' fewer requests completed':'Same completion count';
  $('explanation').textContent='Over '+hours+' hours, the proposed scenario completes '+b.completed+' of '+b.arrivals+' incoming requests. Average wait among started requests '+(waitDelta>0?'increases by ':waitDelta<0?'decreases by ':'changes by ')+format(Math.abs(waitDelta))+' min.';
  $('throughput').textContent=b.completed+' / '+b.arrivals;$('throughput-detail').textContent='Current: '+a.completed;
  $('wait').textContent=format(b.averageWait)+' min';$('wait-detail').textContent='Current: '+format(a.averageWait)+' min';
  $('backlog').textContent=b.unfinished;$('backlog-detail').textContent='Current: '+a.unfinished;
  $('chart-summary').textContent='At hour '+hours+': '+a.unfinished+' current vs '+b.unfinished+' proposed unfinished requests.';
  chart(a.timeline,b.timeline);
  const rows=[['Agents',agents,proposedAgents],['Handling time',format(serviceMinutes)+' min',format(serviceMinutes*(1-saving/100))+' min'],['Started requests',a.started,b.started],['Completed',a.completed,b.completed],['Unfinished',a.unfinished,b.unfinished],['Mean wait (started)',format(a.averageWait)+' min',format(b.averageWait)+' min']];
  $('comparison').replaceChildren(...rows.map(row=>{const tr=document.createElement('tr');for(const [i,value] of row.entries()){const cell=document.createElement(i===0?'th':'td');if(i===0)cell.scope='row';cell.textContent=value;tr.append(cell);}return tr;}));
}
const presets={support:defaults,orders:[24,8,3,50,4,8],incident:[6,25,2,20,2,12]};
$('preset').addEventListener('change',()=>{const values=presets[$('preset').value];if(!values)return;ids.forEach((id,i)=>{$(id).value=values[i];});render();});
ids.forEach(id=>$(id).addEventListener('input',()=>{$('preset').value='custom';render();}));
$('reset').onclick=()=>{$('preset').value='support';ids.forEach((id,i)=>{$(id).value=defaults[i];});render();};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download='flowlab-experiment.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
render();
