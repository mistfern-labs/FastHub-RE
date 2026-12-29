// ==UserScript==
// @name         随手改 · 专属版
// @namespace    local.via.editor.personal
// @version      2.3.0
// @downloadURL  https://raw.githubusercontent.com/mistfern-labs/FastHub-RE/via-editor-personal/Via-Editor-ZH.user.js
// @updateURL    https://raw.githubusercontent.com/mistfern-labs/FastHub-RE/via-editor-personal/Via-Editor-ZH.user.js
// @homepageURL  https://github.com/mistfern-labs/FastHub-RE/blob/via-editor-personal/Via-Editor-ZH.user.js
// @description  全站自动保存和替换、连续修改文字和数字、隐藏元素、撤销及临时保留。双指静按一秒唤回。
// @match        *://*/*
// @noframes
// @run-at       document-end
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_listValues
// ==/UserScript==
// Independent implementation inspired by github.com/CRZX1337/mobile-page-editor-lite
(()=>{
'use strict';
if(self!==top||document.getElementById('via-edit-zh-v2'))return;
const host=document.createElement('div');
host.id='via-edit-zh-v2';
host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important';
document.documentElement.append(host);
const ui=host.attachShadow({mode:'closed'});
function el(tag,parent,label='',cls=''){
 const a=document.createElement(tag);a.textContent=label;a.className=cls;parent.append(a);return a
}
el('style',ui,`
*{box-sizing:border-box;font:inherit;line-height:1.45;-webkit-tap-highlight-color:transparent}
[hidden]{display:none!important}
div,button,textarea{font:15px/1.45 system-ui,sans-serif;color:var(--ink)}
#dock,section{--bg:#fff;--ink:#182336;--soft:#eff3f8;--sub:#576678;--accent:#155ed2;pointer-events:auto}
@media(prefers-color-scheme:dark){#dock,section{--bg:#1b202a;--ink:#f4f6fa;--soft:#2b3341;--sub:#bcc6d6;--accent:#235dc5}}
button{border:none;border-radius:15px;min-height:46px;background:var(--soft);padding:9px;cursor:pointer;touch-action:manipulation}
button:active{opacity:.63}button:disabled{opacity:.4}
#dock{position:absolute;width:44px;height:46px;touch-action:none;background:#20334d;color:white;font-size:22px;border:1px solid #ffffff50;box-shadow:0 3px 12px #00143330;opacity:.68;user-select:none}
#dock.pick{font-size:14px;padding:0;font-weight:600}
#dock.pick,.blue{background:var(--accent);color:white;opacity:1}
aside{position:absolute;inset:0;background:#06172f47;pointer-events:auto;touch-action:none}
section{position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,480px);max-height:85%;overflow:auto;overscroll-behavior:contain;background:var(--bg);color:var(--ink);border-radius:24px 24px 0 0;padding:12px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -6px 32px #14294720;font:15px system-ui}
header,.row{display:flex;align-items:center;gap:8px;margin:0 0 10px}
header{font-weight:650;font-size:18px}header button{margin-left:auto;min-width:46px}
.row button{flex:1;min-width:0}
.note{font-size:13px;color:var(--sub);margin:8px 1px 13px;overflow-wrap:anywhere}
textarea{resize:vertical;display:block;background:var(--soft);border:none;border-radius:14px;width:100%;padding:12px;font-size:16px;margin:10px 0;min-height:56px;max-height:30vh}
.item{display:block;text-align:left;width:100%;margin:6px 0;overflow-wrap:anywhere}
output{position:absolute;top:10%;left:50%;transform:translateX(-50%);border-radius:20px;background:#12243aed;color:white;font:14px system-ui;padding:10px 16px;width:max-content;max-width:90%;pointer-events:none}
`);
const dock=el('button',ui,'✎'),shade=el('aside',ui),panel=el('section',ui),msg=el('output',ui);
dock.id='dock';dock.type='button';panel.setAttribute('role','dialog');
let mode='',sleep=false,side=1,pos=.62,delay,history=[],keep=false,route=location.href;
const vv=window.visualViewport;
function layout(){
 const w=vv?.width||innerWidth,h=vv?.height||innerHeight,x=vv?.offsetLeft||0,y=vv?.offsetTop||0;
 dock.style.left=x+(side?w-46:2)+'px';dock.style.top=y+Math.max(4,(h-52)*pos)+'px';
 panel.style.left=x+w/2+'px';panel.style.bottom=Math.max(0,host.clientHeight-h-y)+'px';panel.style.maxHeight=h*.86+'px'
}
for(const v of [window,vv])if(v)v.addEventListener('resize',layout);
vv?.addEventListener('scroll',layout);
function toast(s){clearTimeout(delay);msg.textContent=s;msg.hidden=false;delay=setTimeout(()=>msg.hidden=true,1700)}
function close(m=''){
 panel.hidden=shade.hidden=msg.hidden=true;panel.replaceChildren();mode=m;
 dock.hidden=sleep;dock.classList.toggle('pick',!!m);dock.textContent=m==='隐藏'?'取消':m?'结束':'✎';
 dock.setAttribute('aria-label',m==='隐藏'?'取消点选':m?'结束'+m:'打开网页编辑');layout()
}
function button(p,s,f,c=''){let b=el('button',p,s,c);b.type='button';b.onclick=f;return b}
function dismiss(){close(mode==='隐藏'?'':mode)}
function sheet(s){
 dismiss();dock.hidden=true;panel.hidden=shade.hidden=false;
 const h=el('header',panel,s);button(h,'×',dismiss).setAttribute('aria-label','关闭');panel.scrollTop=0
}
const row=()=>el('div',panel,'','row'),note=s=>el('div',panel,s,'note');
shade.onclick=dismiss;
function select(m){close(m);toast(m==='隐藏'?'点选要隐藏的内容':'连续'+m+' · 点「结束」退出')}
function menu(){
 sleep=false;sheet('随手改');
 let r=row();for(const s of ['改文字','改数字','隐藏'])button(r,s,()=>select(s),s==='改文字'?'blue':'');
 note('改文字可同时修改数字。连续点选，点「结束」退出。浮钮可拖动换边。');
 r=row();button(r,'撤销',()=>{undo();menu()}).disabled=!history.length;
 button(r,'本页 '+history.length,records);button(r,'恢复手动修改',reset).disabled=!history.length;
 button(panel,'自动替换　'+rules.filter(a=>a.on!==false).length+' 条启用',rulePage,'item blue');
 button(panel,'暂存隐藏元素　'+(keep?'已开启 ✓':'已关闭'),()=>{keep=!keep;save();menu()},'item');
 note('文字和数字自动保存到所有网站。隐藏元素只在当前标签页暂存。');
 r=row();button(r,'收起',()=>close());button(r,'完全隐藏',()=>{sleep=true;close()},'blue');
 note('隐藏后双指静按网页 1 秒唤回，也可从脚本菜单打开。')
}
function records(){
 sheet('本页操作');button(panel,'查看全部已保存规则',rulePage,'item');note('按时间倒序显示。撤销会从最新一项开始。');
 button(panel,'返回工具',menu,'item');if(!history.length)note('还没有修改');
 for(const a of [...history].reverse())note(a.hide?'隐藏 · '+a.old.slice(0,50):a.old.slice(0,45)+' → '+a.val.slice(0,45))
}
function reset(){sheet('恢复本页手动修改？');note('将撤销本页新建的全局替换，之前保存的规则会保留。');let r=row();button(r,'取消',menu);button(r,'恢复',()=>{let failed=0;while(history.length)if(!undo(false))failed++;save();close();toast(failed?'已跳过 '+failed+' 项':'已恢复')},'blue')}
function key(){return 'via.zh.2:'+route}
function save(){
 try{if(keep)sessionStorage.setItem(key(),JSON.stringify(history.filter(a=>!a.global).map(({node,...a})=>a)));else sessionStorage.removeItem(key())}
 catch{keep=false;toast('当前页面无法暂存')}
}
function path(n){
 let p=[];while(n&&n!==document.body){let parent=n.parentNode;if(!parent)return null;p.unshift(Array.prototype.indexOf.call(parent.childNodes,n));n=parent}return p
}
function change(n,val,hide=false,restore=null){
 const old=hide?n.textContent:n.data,p=path(n);
 if(!p||!p.length||(!hide&&old===val))return false;
 let a={node:n,p,old,val,hide};
 if(hide){a.display=n.style.display;a.priority=n.style.getPropertyPriority('display');n.style.setProperty('display','none','important')}
 else {manual.add(n);n.data=val}
 history.push(a);if(!restore)save();return true
}
function undo(write=true){
 let a=history.pop();if(!a)return false;
 if(a.global){
  if(!readRules())return false;
  const cur=rules.find(b=>b.from===a.from);
  if(cur?.id!==a.id)return false;
  const next=rules.filter(b=>b.from!==a.from);
  if(a.prev)next.unshift(a.prev);
  if(!writeRules(next))return false;
  refreshRules();return true
 }
 let n=a.node,ok=n.isConnected&&(a.hide?n.style.display==='none':n.data===a.val);
 if(ok){if(a.hide)n.style.setProperty('display',a.display,a.priority);else n.data=a.old}
 if(!a.hide&&!history.some(b=>b.node===n)){manual.delete(n);if(pattern&&n.isConnected)applyText(n)}
 if(write)save();return ok
}
function restore(){
 try{
 let list=JSON.parse(sessionStorage.getItem(key())||'null');if(!Array.isArray(list))return;
 keep=true;
 for(const a of list){
 if(!Array.isArray(a?.p)||!a.p.length||!a.p.every(i=>Number.isInteger(i)&&i>=0))continue;
 const n=a.p.reduce((x,i)=>x?.childNodes[i],document.body);
 if(!n||blocked(n.parentElement))continue;
 if(a.hide&&n instanceof HTMLElement&&!blocked(n)&&n.textContent===a.old)change(n,'',true,true);
 else if(!a.hide&&n.nodeType===3&&n.data===a.old&&typeof a.val==='string')change(n,a.val,false,true)
 }
 save();
 }catch{}
}
function edit(n,start=0,end=n.data.length,num=false){
 const old=n.data;sheet(num?'修改数字':'修改文字');
 const input=el('textarea',panel);input.rows=num?1:3;input.value=old.slice(start,end);input.setAttribute('aria-label','新内容');
 const r=row();button(r,'取消',dismiss);button(r,'应用并继续',()=>{
 if(!n.isConnected||n.data!==old){dismiss();toast('页面已更新，请重新选择');return}
 const val=old.slice(0,start)+input.value+old.slice(end);
 if(val===old)return dismiss();
 if(!persistEdit(n,val))return;
 dismiss();toast('已全局保存，可继续点选')
 },'blue');input.focus();if(num)input.select()
}
function numbers(n){
 const matches=[...n.data.matchAll(/[+−-]?\d+(?:,\d{3})*(?:\.\d+)?/g)];
 if(!matches.length){toast('这段没有数字，请重新点选');return}
 const pick=m=>edit(n,m.index,m.index+m[0].length,true);
 if(matches.length===1)return pick(matches[0]);
 sheet('选择数字');matches.forEach((m,i)=>button(panel,(i+1)+' · '+m[0]+'　'+n.data.slice(Math.max(0,m.index-7),m.index+m[0].length+7),()=>pick(m),'item'))
}
function blocked(t){return !t||t.isContentEditable||!!t.closest('input,textarea,select,option,script,style,noscript,iframe,canvas,video,audio,svg,[contenteditable=true]')}
function pick(t,x,y){
 if(blocked(t)||t===document.body||t===document.documentElement)return toast('请选择普通网页文字');
 if(mode==='隐藏'){
 if(!(t instanceof HTMLElement)||t.matches('main,form'))return toast('请选择更小的区域');
 sheet('隐藏这个元素？');note(t.textContent.trim().slice(0,85)||'图片或空白元素');
 let r=row();button(r,'取消',()=>close());button(r,'确认隐藏',()=>{if(t.isConnected)change(t,'',true);close()},'blue');return
 }
 let caret=document.caretPositionFromPoint?.(x,y),n=caret?.offsetNode||document.caretRangeFromPoint?.(x,y)?.startContainer;
 if(!n||n.nodeType!==3||!t.contains(n)||!n.data.trim()){
 const list=[...t.childNodes].filter(a=>a.nodeType===3&&a.data.trim());
 if(list.length!==1)return toast('请直接点在文字上');n=list[0]
 }
 if(blocked(n.parentElement))return;
 if(mode==='改数字')numbers(n);else edit(n)
}
function own(e){return e.composedPath().includes(host)}
for(const name of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','auxclick']){
 window.addEventListener(name,e=>{
 if(!mode||!panel.hidden||own(e))return;
 e.stopImmediatePropagation();
 if(name==='click'||name==='auxclick'){e.preventDefault();if(name==='click')pick(e.target,e.clientX,e.clientY)}
 },true)
}
let drag,skip=false;
dock.onpointerdown=e=>{skip=false;drag=[e.clientX,e.clientY];dock.setPointerCapture(e.pointerId)};
dock.onpointermove=e=>{
 if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7)return;
 skip=true;side=e.clientX>(vv?.width||innerWidth)/2;
 pos=Math.max(.03,Math.min(.97,(e.clientY-23)/Math.max(1,(vv?.height||innerHeight)-52)));layout()
};
dock.onpointerup=dock.onpointercancel=()=>drag=null;
dock.onclick=()=>{if(skip){skip=false;return}if(mode){close();toast('已结束点选')}else menu()};
let timer,points;
function stop(){clearTimeout(timer);points=null}
window.addEventListener('touchstart',e=>{
 stop();if(!sleep||e.touches.length!==2)return;
 points=Array.from(e.touches,t=>[t.clientX,t.clientY]);
 timer=setTimeout(()=>{stop();sleep=false;close();toast('编辑按钮已恢复')},1000)
},{capture:true,passive:true});
window.addEventListener('touchmove',e=>{if(points&&Array.from(e.touches).some((t,i)=>!points[i]||Math.hypot(t.clientX-points[i][0],t.clientY-points[i][1])>12))stop()},{capture:true,passive:true});
for(const s of ['touchend','touchcancel'])window.addEventListener(s,stop,true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&(mode||!panel.hidden)){e.stopPropagation();if(panel.hidden)close();else dismiss()}},true);
if(typeof GM_registerMenuCommand==='function')GM_registerMenuCommand('打开随手改',menu);

const ruleKey='via.global.v3';
let rules=[],pattern=null,observer=null,values=new Map(),originals=new WeakMap(),manual=new WeakSet();
function readRules(){
 try{
 const raw=GM_getValue(ruleKey,'');
 const list=typeof raw==='string'?JSON.parse(raw||'[]'):raw;
 if(!Array.isArray(list))throw Error();
 rules=list.filter(a=>a&&typeof a.from==='string'&&a.from.trim()&&typeof a.to==='string');
 return true
 }catch{toast('无法读取全局规则，请检查脚本权限');return false}
}
function migrate(){
 try{
 const keys=new Set(['via.rules.1:'+location.origin]);
 if(typeof GM_listValues==='function'){
 let all=GM_listValues();if(typeof all==='string')all=JSON.parse(all);
 for(const k of all)if(k.startsWith('via.rules.1:'))keys.add(k)
 }
 for(const k of keys){
 if(GM_getValue('done:'+k,''))continue;
 const raw=GM_getValue(k,'');if(!raw)continue;
 const list=typeof raw==='string'?JSON.parse(raw):raw;
 const next=rules.slice();
 for(const a of list)if(typeof a?.from==='string'&&a.from.trim()&&typeof a.to==='string'&&!next.some(b=>b.from===a.from))next.push(a);
 if(writeRules(next))GM_setValue('done:'+k,'1')
 }
 }catch{toast('部分旧规则未能导入')}
}
function persistEdit(n,val){
 if(!readRules())return false;
 const from=base(n),old=n.data;
 if(!from.trim()){toast('无法保存空白原文');return false}
 const prev=rules.find(a=>a.from===from),id=Date.now()+'-'+Math.random();
 const next=rules.filter(a=>a.from!==from);
 next.unshift({from,to:val,on:true,id});
 if(!writeRules(next))return false;
 history.push({global:true,from,old,val,prev,id});
 manual.delete(n);refreshRules();return true
}
function base(n){
 const a=originals.get(n);return a&&a.after===n.data?a.before:n.data
}
function applyText(n){
 if(manual.has(n)||!n.parentElement||blocked(n.parentElement)||n.parentElement.closest('noscript,math,[role="textbox"]'))return;
 const before=base(n),after=pattern?before.replace(pattern,m=>values.get(m)):before;
 if(before===after)originals.delete(n);else originals.set(n,{before,after});
 if(n.data!==after)n.data=after
}
function scan(root){
 if(!root||!root.isConnected)return;
 if(root.nodeType===3)return applyText(root);
 if(root.nodeType!==1||root===host)return;
 const it=document.createTreeWalker(root,4);let n;
 while((n=it.nextNode()))applyText(n)
}
function refreshRules(){
 observer?.disconnect();
 values=new Map(rules.filter(a=>a.on!==false).map(a=>[a.from,a.to]));
 const parts=[...values.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&'));
 const had=pattern;
 pattern=parts.length?new RegExp(parts.join('|'),'g'):null;
 if(had||pattern)scan(document.body);
 if(!pattern)return;
 observer??=new MutationObserver(batch=>{
 const roots=new Set();
 for(const m of batch)if(m.type==='characterData')roots.add(m.target);else for(const n of m.addedNodes)roots.add(n);
 for(const n of roots)if(!roots.has(n.parentNode)&&document.body?.contains(n))scan(n)
 });
 observer.observe(document.documentElement,{subtree:true,characterData:true,childList:true})
}
function writeRules(next){
 try{
 const raw=JSON.stringify(next);GM_setValue(ruleKey,raw);
 if(GM_getValue(ruleKey,'')!==raw)throw Error()
 }catch{toast('规则保存失败，请检查 Via 脚本存储权限');return false}
 rules=next;return true
}
function rulePage(){
 readRules();refreshRules();sheet('全局自动替换');
 button(panel,'返回工具',menu,'item');
 note('修改后自动保存，所有网站生效。按完整文字片段匹配，关闭可恢复原文。');
 note('已保存 '+rules.length+' 条 · 已开启 '+rules.filter(a=>a.on!==false).length+' 条');
 if(!rules.length)note('修改文字或数字后，规则会自动出现在这里。');
 for(const a of rules){
 note(a.from+' → '+(a.to||'（空）'));
 const r=row();
 button(r,a.on===false?'已关闭 · 启用':'已开启 · 关闭',()=>{
 if(!readRules())return;
 if(writeRules(rules.map(b=>b.from===a.from?{...b,on:b.on===false}:b))){refreshRules();rulePage()}
 },a.on===false?'':'blue');
 button(r,'删除',()=>{
 sheet('删除这条规则？');note(a.from+' → '+a.to);
 const rr=row();button(rr,'取消',rulePage);button(rr,'确认删除',()=>{
 if(readRules()&&writeRules(rules.filter(b=>b.from!==a.from))){refreshRules();rulePage()}
 },'blue')
 })
 }
}
close();if(readRules())migrate();restore();refreshRules();
function syncRules(){const last=JSON.stringify(rules);if(readRules()&&last!==JSON.stringify(rules))refreshRules()}
window.addEventListener('pageshow',syncRules);
window.addEventListener('focus',syncRules);
setInterval(()=>{if(route!==location.href){history=history.filter(a=>!a.global);while(history.length)undo(false);route=location.href;keep=false;close();restore();readRules();refreshRules()}},800)
})();
