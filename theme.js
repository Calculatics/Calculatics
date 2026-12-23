/* Site-wide theme: default to system preference; explicit selection persists locally. */
(function(){
  "use strict";
  const root=document.documentElement;
  const key="calculatics-theme";
  const system=window.matchMedia("(prefers-color-scheme: dark)");
  let preference=null;
  try {const saved=localStorage.getItem(key); if(saved==="dark"||saved==="light")preference=saved;} catch(e){}
  function apply(){
    const dark=preference==="dark"||(preference===null&&system.matches);
    root.dataset.theme=dark?"dark":"light";
    document.querySelectorAll(".theme-toggle").forEach(button=>{
      button.removeAttribute("aria-pressed");
      button.setAttribute("aria-label",dark?"Light Mode":"Dark Mode");
      button.title=dark?"Switch to light mode":"Switch to dark mode";
    });
  }
  apply();
  function init(){
    apply();
    document.querySelectorAll(".theme-toggle").forEach(button=>button.addEventListener("click",()=>{
      preference=root.dataset.theme==="dark"?"light":"dark";
      try {localStorage.setItem(key,preference);} catch(e){}
      apply();
    }));
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
  function systemChanged(){if(preference===null)apply();}
  if(system.addEventListener)system.addEventListener("change",systemChanged);else if(system.addListener)system.addListener(systemChanged);
  window.addEventListener("storage",event=>{
    if(event.key===key||event.key===null){preference=event.newValue==="dark"||event.newValue==="light"?event.newValue:null;apply();}
  });
})();

/* Load the optional share panel only on calculator pages, after page markup exists. */
(function(){
  function loadCalculatorShare(){
    if(!document.querySelector("main.calc-page h1"))return;
    if(!/^https:\/\/calculatics\.com\/[a-z0-9-]+-calculator$/.test(document.querySelector('link[rel="canonical"]')?.getAttribute("href")||""))return;
    const script=document.createElement("script");
    script.src="/calculator-share.js?v=20261223";document.head.append(script);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",loadCalculatorShare,{once:true});else loadCalculatorShare();
})();
