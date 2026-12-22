/* Shared spot-price and valuation logic for the Metals calculators. */
(() => {
"use strict";
const TROY=31.1034768;
const POUND=453.59237;
const factors={g:1,ozT:TROY,dwt:TROY/20,oz:28.349523125,kg:1000,lb:POUND,ton:2000*POUND,tonne:1000000};
const el=id=>document.getElementById(id);
const config=document.querySelector("[data-metal-mode]").dataset;
const mode=config.metalMode;
const symbol=config.metalSymbol||"XAU";
const isScrap=mode==="scrap";
const isCopper=mode==="copper";
const hasPayout=isScrap||isCopper;
const quoteGrams=isCopper?POUND:TROY;
const quoteUnit=isCopper?"pound":"troy ounce";
const ids=["value","pureG","pureOz","gramPrice","totalG",...(hasPayout?["melt","deduct"]:["perWeight","purityOut"])];
const CACHE_MS=5*60*1000;
const cacheKey=c=>"calculatics:metals:"+symbol+":"+c;
let requestVersion=0, activeQuote=null;
const fmt=(v,max=4)=>v.toLocaleString("en-US",{maximumFractionDigits:max});
const money=(v,precision=2)=>v.toLocaleString("en-US",{style:"currency",currency:el("currency").value, currencyDisplay:"code", maximumFractionDigits:precision});
function num(id){
 const e=el(id),v=e.valueAsNumber;
 if(!Number.isFinite(v)||!e.validity.valid) throw new Error("Enter valid values within the allowed ranges.");
 return v;
}
function valuation(lots, unit, spot, payout=100, fee=0){
 const totalG=lots.reduce((s,l)=>s+l.weight*factors[unit],0);
 const pureG=lots.reduce((s,l)=>s+l.weight*factors[unit]*l.purity,0);
 const pureOz=pureG/quoteGrams, melt=pureOz*spot;
 const value=Math.max(0,melt*payout/100-fee);
 return {totalG,pureG,pureOz,melt,value,deduct:melt-value,gramPrice:spot/quoteGrams};
}
function calculate(){
 ids.forEach(id=>el(id).textContent="—");el("error").textContent="";
 if(el("spot").value==="")return;
 try {
  const spot=num("spot"),unit=el("unit").value;
  const lots=isScrap?Array.from(document.querySelectorAll(".metal-lot"),lot=>({weight:num(lot.querySelector("input").id),purity:Number(lot.querySelector("select").value)})):[{weight:num("weight1"),purity:isCopper?num("purity1")/100:Number(el("purity1").value)}];
  const r=valuation(lots,unit,spot,hasPayout?num("payout"):100,hasPayout?num("fee"):0);
  el("value").textContent=money(r.value);
  el("pureG").textContent=fmt(isCopper?r.pureG/1000:r.pureG,8);el("pureOz").textContent=fmt(r.pureOz,8);el("totalG").textContent=fmt(isCopper?r.totalG/1000:r.totalG,8);el("gramPrice").textContent=money(isCopper?r.gramPrice*1000:r.gramPrice,isCopper||symbol==="XAG"?4:2);
  if(hasPayout){el("melt").textContent=money(r.melt);el("deduct").textContent=money(r.deduct);}
  else{el("perWeight").textContent=money(spot*factors[unit]*lots[0].purity/TROY,symbol==="XAG"?4:2);el("purityOut").textContent=fmt(lots[0].purity*100,4)+"%";}
 } catch(e){el("error").textContent=e.message;ids.forEach(id=>el(id).textContent="—");}
}
function validQuote(q,c){
 return !!q&&q.currency===c&&q.symbol===symbol&&Number.isFinite(q.price)&&q.price>=0.000001&&q.price<=1e12&&Number.isFinite(Date.parse(q.updatedAt))&&Date.parse(q.updatedAt)<=Date.now()+60000;
}
function cached(c){
 try{const q=JSON.parse(localStorage.getItem(cacheKey(c)));return validQuote(q,c)&&Number.isFinite(q.savedAt)&&q.savedAt<=Date.now()?q:null;}catch{return null;}
}
function showQuote(q,reason){
 activeQuote=q;
 el("spot").value=String(q.price);
 const age=Date.now()-Date.parse(q.updatedAt);
 const stamp=new Date(q.updatedAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"medium",timeZone:"UTC"})+" UTC";
 el("price-status").textContent=(reason?reason+" · ":"")+(age>CACHE_MS?"Older market quote":"Latest available quote")+" · "+stamp+(age>CACHE_MS?" · Check the price before using.":"");
 calculate();
}
async function loadQuote(){
 const version=++requestVersion,c=el("currency").value,old=cached(c);
 const button=el("refresh-price");
 if(old&&Date.now()-old.savedAt<CACHE_MS){showQuote(old,"Cached quote");button.disabled=false;return;}
 button.disabled=true;
 el("price-status").textContent="Retrieving market quote…";
 let timeout;
 try{
  const controller=new AbortController();timeout=setTimeout(()=>controller.abort(),8000);
  const response=await fetch("https://api.gold-api.com/price/"+symbol+(c==="USD"?"":"/"+c),{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(!response.ok)throw new Error("Quote unavailable");
  const q=await response.json();
  if(!validQuote(q,c))throw new Error("Invalid quote");
  const fresh={price:q.price,currency:q.currency,symbol:q.symbol,updatedAt:q.updatedAt,savedAt:Date.now()};
  try{localStorage.setItem(cacheKey(c),JSON.stringify(fresh));}catch{}
  if(version===requestVersion)showQuote(fresh,"");
 }catch{
  if(version===requestVersion){
   if(old)showQuote(old,"Feed unavailable; saved quote");
   else if(activeQuote&&activeQuote.currency===c)showQuote(activeQuote,"Feed unavailable; previous quote");
   else {el("price-status").textContent="Market price unavailable. Enter your own price in "+c+" per "+quoteUnit+".";calculate();}
  }
 }finally{clearTimeout(timeout);if(version===requestVersion)button.disabled=false;}
}
el("spot").addEventListener("input",()=>{requestVersion++;activeQuote=null;el("refresh-price").disabled=false;el("price-status").textContent=el("spot").value?"Manual price · "+el("currency").value+" per "+quoteUnit:"Enter your own price or refresh the market quote.";calculate();});
el("currency").addEventListener("change",()=>{activeQuote=null;el("spot").value="";calculate();loadQuote();});
el("refresh-price").addEventListener("click",loadQuote);
document.querySelector("[data-metal-mode] .form").addEventListener("input",event=>{
 if(event.target.matches("input:not(#spot),select:not(#currency)"))calculate();
});
if(isScrap&&el("add-batch")){
 const add=el("add-batch"),first=document.querySelector(".metal-lot");
 const metal=symbol==="XAG"?"Silver":"Gold";
 let nextId=2;
 function renumber(){
  document.querySelectorAll(".metal-lot").forEach((lot,i)=>{
   lot.querySelector("legend").textContent=metal+" batch "+(i+1);
   const remove=lot.querySelector(".metal-remove-batch");
   if(remove)remove.setAttribute("aria-label","Remove batch "+(i+1));
  });
 }
 add.addEventListener("click",()=>{
  const lot=first.cloneNode(true),n=nextId++;
  const weight=lot.querySelector("input"),purity=lot.querySelector("select");
  lot.querySelector('label[for="weight1"]').htmlFor="weight"+n;
  lot.querySelector('label[for="purity1"]').htmlFor="purity"+n;
  weight.id="weight"+n;weight.value="0";
  purity.id="purity"+n;purity.value=first.querySelector("select").value;
  const remove=document.createElement("button");
  remove.type="button";remove.className="metal-remove-batch";remove.textContent="Remove batch";
  remove.addEventListener("click",()=>{lot.remove();renumber();calculate();add.focus();});
  lot.append(remove);
  add.parentElement.before(lot);renumber();calculate();weight.focus();
 });
}
calculate();loadQuote();
})();
