const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');const sizes={'10b-reveal-320':[320,568],'11-nav-concept':[864,844]};
(async()=>{const b=await chromium.launch();fs.mkdirSync(root+'/png',{recursive:true});
for(const f of fs.readdirSync(root+'/html').filter(x=>x.endsWith('.html'))){const n=f.replace('.html','');const [w,h]=sizes[n]||[390,844];
const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await c.newPage();await p.goto('file://'+root+'/html/'+f);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:root+'/png/'+n+'.png'});await c.close();}
await b.close()})();
