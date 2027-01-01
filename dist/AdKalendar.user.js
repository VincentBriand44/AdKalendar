
// ==UserScript==
// @name         AdKalendar
// @namespace    http://tampermonkey.net/
// @version      v1.3.0
// @description  Add new filters for ADKami calendar
// @author       Kanon
// @source       https://github.com/VincentBriand44/AdKalendar
// @downloadURL  https://raw.githubusercontent.com/VincentBriand44/AdKalendar/refs/heads/main/dist/AdKalendar.user.js
// @updateURL    https://raw.githubusercontent.com/VincentBriand44/AdKalendar/refs/heads/main/dist/AdKalendar.user.js
// @match        http*://adkami.com/agenda*
// @match        http*://*.adkami.com/agenda*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=adkami.com
// @grant        none
// ==/UserScript==

"use strict";(()=>{var FILTERS=[{id:"nopaused",label:"Cacher pause",title:"Cacher les animes en pause"},{id:"nowatched",label:"Cacher vus",title:"Cacher les \xE9pisodes d\xE9j\xE0 vus"},{id:"nospecial",label:"Cacher OAV",title:"Cacher les OAV et sp\xE9ciaux"}],GROUP_ID="adkalendar-filters",SPECIAL_ATTR="data-adk-special",LARGE='.agenda-list [class*="_card_"]',COMPACT=".agenda-list .episode",STYLE=`
html[data-adk-nopaused] :is(${LARGE}:is([class*="_paused_"], :has(.look.bg-watch-5)), ${COMPACT}.pause),
html[data-adk-nowatched] :is(${LARGE}:is([class*="_seen_"], :has(.look.vue)), ${COMPACT}.vu),
html[data-adk-nospecial] :is(${LARGE}, ${COMPACT})[${SPECIAL_ATTR}] {
	display: none !important;
}
`,isOn=id=>localStorage.getItem(id)==="true",apply=(id,on)=>{document.documentElement.toggleAttribute(`data-adk-${id}`,on)},markSpecials=()=>{for(let card of document.querySelectorAll(LARGE)){let code=card.querySelector('[class*="_name_"] b')?.textContent??"";card.toggleAttribute(SPECIAL_ATTR,!/^E\d/.test(code.trim()))}for(let card of document.querySelectorAll(COMPACT)){let label=card.querySelector(".epis")?.textContent??"";card.toggleAttribute(SPECIAL_ATTR,!/^Episode\b/.test(label.trim()))}},ensureControls=()=>{if(document.getElementById(GROUP_ID))return;let anchor=document.querySelector('input[name="agenda-version"]')?.closest('[role="radiogroup"]');if(!anchor)return;let group=document.createElement("div");group.id=GROUP_ID,group.className=anchor.className,group.setAttribute("role","group"),group.setAttribute("aria-label","Cacher");for(let filter of FILTERS){let label=document.createElement("label"),input=document.createElement("input");label.title=filter.title,input.type="checkbox",input.checked=isOn(filter.id),input.addEventListener("change",()=>{localStorage.setItem(filter.id,String(input.checked)),apply(filter.id,input.checked)}),label.append(input,filter.label),group.append(label)}anchor.after(group)},scheduled=!1,refresh=()=>{scheduled||(scheduled=!0,requestAnimationFrame(()=>{scheduled=!1,ensureControls(),markSpecials()}))},hydrated=()=>new Promise(resolve=>{let start=Date.now(),check=()=>{let hy=window._$HY;!hy||hy.done||Date.now()-start>5e3?resolve():setTimeout(check,50)};check()});(async()=>{localStorage.removeItem("novf");for(let filter of FILTERS)apply(filter.id,isOn(filter.id));let style=document.createElement("style");style.textContent=STYLE,document.head.append(style),await hydrated(),refresh(),new MutationObserver(refresh).observe(document.body,{childList:!0,subtree:!0,characterData:!0})})();})();
