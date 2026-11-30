const reply=(status,message,ok=false)=>new Response(JSON.stringify({ok,message}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
export async function onRequestPost({request,env}){
  try{
    if(request.headers.get('Origin')!=='https://calculatics.com')return reply(403,'Invalid request.');
    if(!env.TURNSTILE_SECRET_KEY||!env.RESEND_API_KEY||!env.CONTACT_EMAIL)return reply(503,'Enquiries are temporarily unavailable.');
    const type=request.headers.get('Content-Type')||'';
    if(!type.startsWith('multipart/form-data')&&!type.startsWith('application/x-www-form-urlencoded'))return reply(415,'Invalid form.');
    const reader=request.body?.getReader();if(!reader)return reply(400,'Invalid form.');
    let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32768){await reader.cancel();return reply(413,'Message too large.');}chunks.push(value);}
    const form=await new Response(new Blob(chunks),{headers:{'Content-Type':type}}).formData();
    const field=key=>typeof form.get(key)==='string'?form.get(key).trim():'';
    const name=field('name'),email=field('email'),message=field('message'),token=field('cf-turnstile-response');
    if(field('website'))return reply(400,'Invalid form.');
    if(name.length>100||email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!message||message.length>3000||!token||token.length>2048)return reply(400,'Please check your details and complete the security check.');
    const verification=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token})});
    const result=await verification.json();
    if(!verification.ok||!result.success||result.hostname!=='calculatics.com'||result.action!=='contact')return reply(403,'Security check failed. Please try again.');
    const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'Calculatics <enquiries@send.calculatics.com>',to:[env.CONTACT_EMAIL],reply_to:email,subject:'New Calculatics enquiry',text:'Name: '+(name||'Not provided')+'\nEmail: '+email+'\n\nMessage:\n'+message})});
    if(!sent.ok)return reply(502,'Unable to send enquiry. Please try again later.');
    return reply(200,'Enquiry sent.',true);
  }catch{return reply(500,'Unable to send enquiry. Please try again later.');}
}
