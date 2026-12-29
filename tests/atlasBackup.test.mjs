import test from 'node:test';
import assert from 'node:assert/strict';
import {loadAtlas,readBackup,TREE_KEY} from '../src/utils/atlasBackup.js';
const members=[{id:'one',firstName:'Fixture One',branch:'root'},{id:'two',firstName:'Fixture Two'}];
const relationships=[{id:'edge',from:'one',to:'two',type:'parent-child'}];
const base={version:'2.0',members,relationships,focusMemberId:'two'};
const restore=o=>readBackup(JSON.stringify(o));
test('preserves valid backup, root and empty relationships without borrowing old links',()=>{
  assert.deepEqual(restore(base),base);
  assert.deepEqual(restore({...base,relationships:[]}).relationships,[]);
  assert.equal(restore({...base,focusMemberId:'absent'}).focusMemberId,'one');
});
test('rejects empty, partial, broken and unsupported snapshots',()=>{
  for(const bad of [{...base,members:[]},{...base,relationships:null},{...base,members:[...members,members[0]]},
    {...base,relationships:[{...relationships[0],to:'absent'}]},{...base,relationships:[...relationships,...relationships]},
    {...base,relationships:[{...relationships[0],type:'not-a-link'}]},{...base,members:[{id:'x',firstName:'X',occupation:{}}]},
    {...base,members:[{id:'x',firstName:'X',timeline:[{title:{}}]}]},{...base,version:'99'}]) assert.throws(()=>restore(bad));
});
test('only known, unmodified factory duplicates get disambiguated without losing a row',()=>{
  const fixture=[{id:'duplicate',firstName:'Fixture',generation:2},{id:'duplicate',firstName:'Fixture',generation:3}];
  const raw=JSON.stringify({members:fixture,relationships:[]});
  assert.deepEqual(readBackup(raw,fixture).members.map(x=>x.id),['duplicate','duplicate-legacy-copy']);
  assert.throws(()=>readBackup(raw.replace('Fixture','Edited'),fixture));
});
test('migrates paired v2 snapshots and prefers complete v3 snapshots',()=>{
  const store=new Map([['familyAtlas_members_v2',JSON.stringify(members)],['familyAtlas_relationships_v2','[]']]);
  const api={getItem:key=>store.get(key)??null};
  assert.deepEqual(loadAtlas(api,base).tree.relationships,[]);
  store.set(TREE_KEY,JSON.stringify(base));assert.deepEqual(loadAtlas(api,base).tree,base);
});
test('damaged or denied storage preserves original bytes and blocks saving',()=>{
  const data=new Map([[TREE_KEY,'{'],['familyAtlas_members_v2','[]']]);
  assert.match(loadAtlas({getItem:k=>data.get(k)??null},base).problem,/not been overwritten/);
  assert.equal(data.get(TREE_KEY),'{');assert.ok(loadAtlas({getItem:()=>{throw Error('denied')}},base).problem);
});

import {groupGenerations,summarizeMember} from '../src/utils/atlasNarrative.js';
import {calculateRadialLayout} from '../src/utils/radialLayout.js';

test('biography never fills a missing fact and counts only recorded relationships and milestones',()=>{
  const unknown={id:'abc',lastName:'Fixture'};
  assert.deepEqual(summarizeMember(unknown,relationships),{title:'Fixture',narrative:'No biographical details recorded yet.',milestones:[],directLinks:0});
  const person={...members[0],birthPlace:'Fixture Town',occupation:'Archivist',timeline:[{year:2001,title:'Fixture milestone'}]};
  const story=summarizeMember(person,relationships);
  assert.match(story.narrative,/Fixture Town/);assert.match(story.narrative,/Archivist/);assert.equal(story.directLinks,1);assert.deepEqual(story.milestones,person.timeline);
});
test('chronicles group the active records and preserve unassigned generations',()=>{
  const groups=groupGenerations([{id:'z'},{id:'b',generation:6},{id:'a',generation:1}]);
  assert.deepEqual(groups.map(([n,ms])=>[n,ms.map(m=>m.id)]),[[1,['a']],[6,['b']],[null,['z']]]);
});
test('all accepted members render even when a descendant is in an early generation or has only a last name',()=>{
  const people=[members[0],{id:'d',lastName:'Fixture',branch:'descendant',generation:4},{id:'a',lastName:'Test',branch:'maternal',generation:2},{id:'b',firstName:'Demo',branch:'maternal',generation:2}];
  const result=calculateRadialLayout(people,[],'one');
  assert.deepEqual(result.nodes.map(n=>n.member.id).sort(),people.map(m=>m.id).sort());
});
