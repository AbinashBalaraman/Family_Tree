// Optional real-browser smoke. Uses only loopback and in-memory, invented fixtures.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');const fs=require('node:fs/promises');const assert=require('node:assert/strict');
const port = process.env.ATLAS_TEST_PORT || '3975';
const repo = require('node:path').resolve(__dirname, '..'), base = 'http://127.0.0.1:' + port, key = 'familyAtlas_snapshot_v3';
const build=(name)=>({version:'2.0',focusMemberId:name+'-b', members:[
 {id:name+'-a',firstName:name,lastName:'ALPHA',gender:'female',branch:'root',generation:4,birthYear:'1970',timeline:[]},
 {id:name+'-b',firstName:name,lastName:'BETA',gender:'male',branch:'descendant',generation:5,birthYear:'1991',timeline:[]}],
 relationships:[{id:name+'-edge',from:name+'-a',to:name+'-b',type:'parent-child'}]});
(async()=>{const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort'],{cwd:repo});let br;
try{for(let i=0;i<150;i++){if(server.exitCode != null) throw Error('Local Atlas preview could not start');try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
br=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,headless:true,args:['--disable-dev-shm-usage']});
for(const [label,w,h] of [['desktop',1280,860],['phone',390,844]]) {
 const page=await br.newPage({viewport:{width:w,height:h},hasTouch:label==='phone'});page.setDefaultTimeout(18000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.addInitScript(({key,data})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(data))},{key,data:build('Old')});
 await page.goto(base);await page.waitForFunction(()=>!!document.querySelector('input[type="file"]'));
 const snapshot=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const file=(data)=>({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 const upload=async(data,accept)=>{const prompt=page.waitForEvent('dialog').then(async d=>{const type=d.type(),message=d.message();accept?await d.accept():await d.dismiss();return {type,message}});await page.locator('input[type=file]').setInputFiles(file(data));return prompt};
 const original=await snapshot();
 assert.equal((await upload({...build('Bad'),members:[]},true)).type,'alert');assert.deepEqual(await snapshot(),original);
 assert.equal((await upload(build('No'),false)).type,'confirm');assert.deepEqual(await snapshot(),original);
 const replacement=build('New');delete replacement.members[0].firstName;replacement.relationships=[];replacement.members[1].timeline=[{year:'2002',title:'Fixture milestone'}];assert.equal((await upload(replacement,true)).type,'confirm');
 await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).focusMemberId===id,{key,id:'New-b'});
 await page.reload();await page.waitForFunction(()=>document.body.textContent.includes('New') && document.body.textContent.includes('BETA'));
 assert.deepEqual(await snapshot(),replacement);
 assert.equal(await page.locator('.sidebar-timeline-list').getByText('Fixture milestone').count(),1);
 await page.locator('[title="Family Chronicles & Dynasty Timeline"]').click();
 await page.getByRole('heading',{name:'Your family chronicles'}).waitFor();assert.equal(await page.locator('.dynasty-member-tile').count(),2);await page.getByRole('button',{name:'Close Chronicles'}).click();
 await page.locator('.sidebar-close-btn').click();
 await page.locator('.nav-icon-btn[title="Local record biographer"]').first().click();await page.getByRole('button',{name:'Generate Biography'}).click();
 await page.getByText('0 direct relationship records · 1 recorded milestone').waitFor();assert.equal(await page.locator('.story-output-text').innerText(),'Birth recorded in 1991.');await page.getByRole('button',{name:'Close',exact:true}).last().click();

 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[title="Export Tree Data (JSON)"]').click()]);
 const data=JSON.parse(await fs.readFile(await download.path(),'utf8'));delete data.exportedAt;assert.deepEqual(data,replacement);assert.deepEqual(errors,[]);
 console.log(label+' Chromium: invalid import preserved tree; cancelled replacement unchanged; accepted new root/empty links survived reload, chronicles, factual biography and JSON export.');await page.close();
}
}finally{if(br)await br.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
