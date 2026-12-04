const $=s=>document.querySelector(s);
let tasks=[],editing=null;
const themeButton=$('#theme');
function applyTheme(theme){
 document.documentElement.dataset.theme=theme;
 themeButton.textContent=theme==='light'?'Dark mode':'Light mode';
 themeButton.setAttribute('aria-label',theme==='light'?'Switch to dark mode':'Switch to light mode');
}
try{applyTheme(localStorage.getItem('opsboard-theme')==='light'?'light':'dark');}catch{applyTheme('dark');}
themeButton.onclick=()=>{const next=document.documentElement.dataset.theme==='light'?'dark':'light';applyTheme(next);try{localStorage.setItem('opsboard-theme',next);}catch{}};
const stages=[['backlog','Backlog'],['progress','In progress'],['done','Completed']],dialog=$('#dialog'),form=$('#task-form');
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
async function api(path,options={}){const res=await fetch(path,{...options,headers:{'Content-Type':'application/json'}});const data=await res.json();if(!res.ok)throw Error(data.error||'Request failed');return data;}
function notice(error){$('#notice').textContent=error?.message||'';}
async function load(){try{tasks=await api('/api/tasks');render();notice();}catch(e){notice(e);}}
function openEditor(task){editing=task?.id??null;$('#form-title').textContent=task?'Edit task':'New task';$('#form-error').textContent='';for(const [k,v] of Object.entries({title:task?.title??'',owner:task?.owner??'',status:task?.status??'backlog',priority:task?.priority??'medium'}))form.elements[k].value=v;dialog.showModal();}
function render(){
 const done=tasks.filter(t=>t.status==='done').length;
 $('#total').textContent=tasks.length;$('#progress').textContent=tasks.filter(t=>t.status==='progress').length;$('#done').textContent=done;$('#high').textContent=tasks.filter(t=>t.priority==='high'&&t.status!=='done').length;
 const percent=tasks.length?Math.round(done/tasks.length*100):0;$('#completion').value=percent;$('#percent').textContent=percent+'% complete';
 const query=$('#search').value.toLowerCase(),priority=$('#filter').value,board=$('#board');board.replaceChildren();
 for(const [key,label] of stages){const col=el('section',undefined,'column'),head=el('div',undefined,'column-head');const items=tasks.filter(t=>t.status===key&&(!priority||t.priority===priority)&&(t.title+' '+t.owner).toLowerCase().includes(query));const heading=el('span',label,'stage-label');heading.prepend(el('i',undefined,'stage-dot '+key));head.append(heading,el('span',items.length,'count'));col.append(head);
 for(const t of items){const card=el('article',undefined,'task'),footer=el('div',undefined,'task-footer'),edit=el('button','Edit'),remove=el('button','Delete');edit.onclick=()=>openEditor(t);remove.onclick=async()=>{if(!confirm('Delete this task?'))return;try{await api('/api/tasks/'+t.id,{method:'DELETE'});await load();}catch(e){notice(e);}};const actions=el('div');actions.append(edit,' ',remove);const person=el('div',undefined,'person');person.append(el('span',(t.owner||'?').slice(0,1).toUpperCase(),'avatar'),el('small',t.owner||'Unassigned','muted'));footer.append(person,actions);card.append(el('span',t.priority+' priority','tag '+t.priority),el('h3',t.title),footer);col.append(card);}
 if(!items.length)col.append(el('p','No matching tasks','empty'));board.append(col);}
}
$('#new').onclick=()=>openEditor();$('#cancel').onclick=()=>dialog.close();$('#search').addEventListener('input',render);$('#filter').addEventListener('change',render);
form.addEventListener('submit',async e=>{e.preventDefault();$('#save').disabled=true;try{await api(editing?'/api/tasks/'+editing:'/api/tasks',{method:editing?'PATCH':'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});dialog.close();await load();}catch(error){$('#form-error').textContent=error.message;}finally{$('#save').disabled=false;}});
load();