const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('analytics-consent.js','utf8');
function setup(record, broken=false) {
 const handlers={},scripts=[],buttons=['accepted','rejected'].map(choice=>({dataset:{choice},style:{},addEventListener(_,fn){this.click=fn},focus(){}}));
 const status={textContent:''};
 const preference={addEventListener(_,fn){this.click=fn},focus(){this.focused=true}};
 const panel={style:{},setAttribute(){},querySelectorAll(){return buttons},querySelector(s){return s==='button'?buttons[0]:status}};
 let stored=record?JSON.stringify(record):null;
 const document={cookie:'_ga=test; other=keep',head:{appendChild(s){scripts.push(s)}},body:{prepend(){}},createElement(tag){return tag==='section'?panel:{}},addEventListener(n,fn){handlers[n]=fn},querySelectorAll(){return [preference]}};
 const context={document,location:{hostname:'onntechnologies.co.za',pathname:'/'},localStorage:{getItem(){if(broken)throw Error();return stored},setItem(k,v){if(broken)throw Error();stored=v}},Date};
 context.window=context;vm.runInNewContext(source,context);handlers.DOMContentLoaded();
 return {context,scripts,panel,preference,choose(i){buttons[i].click()},events(){return context.dataLayer.filter(x=>x[0]==='event')},stored(){return stored}};
}
test('initial state denies all consent, blocks script and discards events',()=>{
 const s=setup();assert.equal(s.scripts.length,0);assert.equal(s.panel.hidden,false);
 assert.equal(s.context.dataLayer[0][2].analytics_storage,'denied');
 for(const key of ['ad_storage','ad_user_data','ad_personalization'])assert.equal(s.context.dataLayer[0][2][key],'denied');
 s.context.gtag('event','generate_lead');assert.equal(s.events().length,0);
});
test('accept loads once, consent precedes config, conversions contain existing parameters',()=>{
 const s=setup();s.choose(0);s.choose(0);assert.equal(s.scripts.length,1);
 const commands=s.context.dataLayer;assert.equal(commands[1][0],'consent');assert.equal(commands[1][2].analytics_storage,'granted');
 assert.equal(commands.find(x=>x[0]==='config')[2].allow_google_signals,false);
 s.context.gtag('event','generate_lead',{event_category:'contact',method:'FormSubmit'});assert.equal(s.events().length,1);
 assert.equal(JSON.parse(s.stored()).value,'accepted');
});
test('reject blocks analytics; preferences allow acceptance and withdrawal without reloading',()=>{
 const s=setup();s.choose(1);assert.equal(s.scripts.length,0);assert.equal(s.panel.hidden,true);
 s.preference.click();assert.equal(s.panel.hidden,false);s.choose(0);
 s.context.gtag('event','generate_lead');assert.equal(s.events().length,1);
 s.preference.click();s.choose(1);assert.equal(s.context['ga-disable-G-RWSY60K7QZ'],true);
 s.context.gtag('event','generate_lead');assert.equal(s.events().length,0);
 assert.equal(JSON.parse(s.stored()).value,'rejected');assert.equal(s.preference.focused,true);
 s.choose(0);assert.equal(s.scripts.length,1);
});
test('saved choices, expired/invalid preferences and unavailable storage fail safely',()=>{
 assert.equal(setup({value:'accepted',expires:Date.now()+100000}).scripts.length,1);
 assert.equal(setup({value:'rejected',expires:Date.now()+100000}).scripts.length,0);
 for(const record of [{value:'accepted',expires:1},{value:'invalid',expires:Date.now()+100000}]){
  const s=setup(record);assert.equal(s.scripts.length,0);assert.equal(s.panel.hidden,false);
 }
 const s=setup(null,true);s.choose(0);s.choose(1);assert.equal(s.context['ga-disable-G-RWSY60K7QZ'],true);
});
test('homepage has no unconditional Google script; forms keep independent submission and conversion hooks',()=>{
 const html=fs.readFileSync('index.html','utf8'),bot=fs.readFileSync('chatbot.js','utf8');
 assert.doesNotMatch(html,/<script[^>]+src="https:\/\/www.googletagmanager/);
 assert.match(html,/src="\.\/analytics-consent.js"/);
 for(const text of [html,bot])assert.match(text,/window.gtag\('event','generate_lead'/);
 assert.match(bot,/name="privacy_consent" type="checkbox"[^>]*required/);
 assert.doesNotMatch(source,/FormData|fetch\(/);
});

test('visitor controls use clear cookie wording',()=>{
 assert.match(source,/Accept cookies<\/button>/);
 assert.match(source,/Reject cookies<\/button>/);
 assert.doesNotMatch(source,/Accept analytics|Reject analytics|Optional website analytics/);
 for(const file of ['index.html','privacy-policy.html'])assert.match(fs.readFileSync(file,'utf8'),/>Cookie preferences<\/button>/);
});
