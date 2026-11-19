import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Prototype-only browser checks. No Host connection, credentials, or production test files.
const root=path.dirname(fileURLToPath(import.meta.url));
const session='keystone-story-prototype';
const checks=[];
function browser(command,input){
  const raw=execFileSync('agent-browser',['--session',session,'--json',...command],{encoding:'utf8',input,timeout:25000,maxBuffer:4*1024*1024});
  const value=JSON.parse(raw);
  assert.equal(value.success,true,raw);
  return value.data;
}
const evaluate=code=>browser(['eval','--stdin'],code).result;
const check=(name,fn)=>{const details=fn();checks.push({name,result:'passed',details:details??null});console.log('PASS',name);};
const select=(selector,value)=>browser(['select',selector,value]);
const click=selector=>browser(['click',selector]);
function save(){fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify({date:new Date().toISOString(),scope:'Offline simulated prototype only; not DSH integration or product acceptance',session,checks},null,2)+'\n');}
try{
  browser(['open',new URL('./story-overview.html',import.meta.url).href]);
  browser(['set','viewport','1440','1000']);
  select('#theme','light');
  check('Eight independent scenarios are visibly labeled as simulated',()=>{
    const result=evaluate(`({stories:document.querySelectorAll('.story').length,text:document.querySelector('.annotation').textContent,networkPolicy:document.querySelector('meta[http-equiv="Content-Security-Policy"]').content})`);
    assert.equal(result.stories,8);assert.match(result.text,/独立/);assert.match(result.networkPolicy,/connect-src 'none'/);return result;
  });
  const cases={planned:['尚无执行任务','尚无登记成果'],active:['1 / 3','待评审'],blocked:['文件读取权限','不能派发'],unknown:['尚未确认是否停止','不能重复派发'],stale:['0 / 2','旧版兼容检查曾通过'],confirm:['仅真实用户可确认','尚未创建'],integration:['2 / 2','交付仍未完成'],delivered:['工程交付已登记','独立的交付记录']};
  for(const [key,phrases] of Object.entries(cases)){
    select('#scenario',key);
    check(`${key}: state and reason remain distinct`,()=>{
      const text=evaluate(`document.querySelector('.storysummary').innerText`);
      for(const phrase of phrases)assert.ok(text.includes(phrase),`${key}: missing ${phrase}`);
      return {phrases};
    });
    click(`[data-toggle=${key}]`);
    check(`${key}: expanded tasks and evidence are reachable`,()=>{
      assert.equal(evaluate(`document.querySelector('#expanded-${key}').hidden`),false);
    });
    const artifact=evaluate(`document.querySelector('[data-open="artifact"][data-story="${key}"]')!==null`);
    click(artifact?`[data-open=artifact][data-story=${key}]`:`[data-open=action][data-story=${key}]`);
    check(`${key}: detail opens with keyboard focus`,()=>{
      const result=evaluate(`({open:document.querySelector('#detail').open,focus:document.activeElement.id,copy:document.querySelector('#detail-body').innerText})`);
      assert.equal(result.open,true);assert.equal(result.focus,'close-detail');return {open:true};
    });
    browser(['press','Tab']);
    check(`${key}: Tab stays in modal`,()=>assert.equal(evaluate(`document.querySelector('#detail').contains(document.activeElement)`),true));
    browser(['press','Shift+Tab']);
    check(`${key}: reverse Tab stays in modal`,()=>assert.equal(evaluate(`document.querySelector('#detail').contains(document.activeElement)`),true));
    browser(['press','Escape']);
    check(`${key}: Escape preserves expansion and restores source focus`,()=>{
      const result=evaluate(`({open:document.querySelector('#detail').open,story:document.activeElement.dataset.story,expanded:document.querySelector('[data-toggle=${key}]').getAttribute('aria-expanded')})`);
      assert.equal(result.open,false);assert.equal(result.story,key);assert.equal(result.expanded,'true');return result;
    });
  }
  select('#scenario','all');
  browser(['fill','#search','不存在的场景']);
  check('No search matches gives a usable empty result',()=>{
    assert.equal(evaluate(`document.querySelectorAll('.story').length`),0);
    assert.equal(evaluate(`document.querySelector('#expand-all').disabled`),true);
  });
  click('#clear-filters');
  check('Clearing filters restores rows and focuses search',()=>{
    assert.equal(evaluate(`document.querySelectorAll('.story').length`),8);
    assert.equal(evaluate(`document.activeElement.id`),'search');
  });
  browser(['fill','#search','未知']);
  check('Search finds reason/state rather than name only',()=>assert.equal(evaluate(`document.querySelectorAll('.story').length`),1));
  browser(['fill','#search','']);
  check('Expansion survives filtering',()=>assert.equal(evaluate(`document.querySelector('[data-toggle=stale]').getAttribute('aria-expanded')`),'true'));
  click('#expand-all');
  check('Collapse all changes only current rows',()=>assert.equal(evaluate(`document.querySelectorAll('.disclosure[aria-expanded=true]').length`),0));
  click('#expand-all');
  check('Expand all includes every scenario',()=>assert.equal(evaluate(`document.querySelectorAll('.disclosure[aria-expanded=true]').length`),8));
  for(const theme of ['light','dark']){
    select('#theme',theme);
    for(const width of [1440,820,390]){
      browser(['set','viewport',String(width),'1000']);
      check(`${theme} ${width}px: expanded rows have no horizontal overflow`,()=>{
        const result=evaluate(`({width:innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,stories:document.querySelectorAll('.story').length,minFont:Math.min(...Array.from(document.querySelectorAll('.story p,.story small,.story button,.story .state,.story .tally')).map(e=>parseFloat(getComputedStyle(e).fontSize)))})`);
        assert.equal(result.overflow,0);assert.equal(result.stories,8);assert.ok(result.minFont>=12);return result;
      });
      browser(['screenshot',path.join(root,`matrix-${theme}-${width}.png`)]);
    }
    browser(['set','viewport','1440','1000']);
    check(`${theme}: representative text contrast is at least 4.5:1`,()=>{
      const results=evaluate(`(()=>{
        const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
        const rgb=c=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=c;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
        const composite=(front,back)=>{const a=front[3]/255;return front.slice(0,3).map((c,i)=>c*a+back[i]*(1-a));};
        const background=e=>{if(!e)return [255,255,255];const parent=background(e.parentElement);return composite(rgb(getComputedStyle(e).backgroundColor),parent);};
        const lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
        return ['h1','.muted','.recent p','.recent small','.state','.actions .primary'].map(selector=>{const e=document.querySelector(selector);const fg=lum(rgb(getComputedStyle(e).color));const bg=lum(background(e));return {selector,ratio:(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)};});
      })()`);
      for(const result of results)assert.ok(result.ratio>=4.5,JSON.stringify(result));return results;
    });
  }
  select('#scenario','stale');select('#theme','light');browser(['set','viewport','1440','1000']);
  browser(['screenshot',path.join(root,'stale-expanded.png')]);
  click('[data-open=artifact][data-story=stale]');
  browser(['screenshot',path.join(root,'stale-evidence.png')]);browser(['press','Escape']);
  select('#theme','dark');browser(['set','viewport','390','844']);
  browser(['screenshot',path.join(root,'mobile-dark.png')]);
  browser(['set','viewport','1440','1000']);select('#theme','light');select('#scenario','all');click('#expand-all');
  browser(['screenshot',path.join(root,'desktop-light.png')]);
  browser(['set','media','light','reduced-motion']);
  check('Reduced motion is active and transitions are disabled',()=>{
    const result=evaluate(`({active:matchMedia('(prefers-reduced-motion: reduce)').matches,transition:getComputedStyle(document.querySelector('.disclosure svg')).transitionDuration})`);
    assert.equal(result.active,true);assert.equal(result.transition,'0s');return result;
  });
  save();console.log(`Verified ${checks.length} prototype checks.`);
}catch(error){checks.push({name:'verification failure',result:'failed',details:String(error)});save();throw error;}
