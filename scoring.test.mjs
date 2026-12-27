import test from 'node:test'
import assert from 'node:assert/strict'
import {batting} from './scoring.mjs'
const game = (game, line, level='LL',season=1) => line.split(' ').map((result,i)=>({game,level,season,id:game+'-'+i,result}))
const one = game('a','1B HR FINAL')
const two = game('b','OUT OUT BB OUT FINAL','HS',2)
test('two hits count as one hitting game',()=>assert.equal(batting(one).streak,1))
test('unfinished game preserves streak',()=>assert.equal(batting([...one,...two.slice(0,-1)]).streak,1))
test('final hitless game ends streak and keeps best',()=>{
 const s=batting([...one,...two]); assert.equal(s.streak,0);assert.equal(s.best,1)
})
test('walk-only game preserves streak',()=>assert.equal(batting([...one,...game('c','BB FINAL')]).streak,1))
test('walks do not increment hitless at-bats',()=>assert.equal(batting(two).hitless,3))
test('a hit resets drought',()=>{
 const s=batting([...two,...one]);assert.equal(s.hitless,0);assert.equal(s.longestHitless,3)
})
test('career average uses combined at-bats',()=>assert.equal(batting([...one,...two]).avg,.4))
test('level and season filters',()=>{
 const a=[...one,...two];assert.equal(batting(a,{level:'LL'}).hr,1);assert.equal(batting(a,{season:2}).avg,0)
})
test('no at-bats has no average',()=>assert.equal(batting(game('x','BB FINAL')).avg,null))
test('duplicates ignored',()=>assert.deepEqual(batting([...one,...one]),batting(one)))
test('practice excluded',()=>assert.equal(batting(one.map(e=>({...e,practice:true}))).hits,0))
test('unsupported results rejected',()=>assert.throws(()=>batting(game('x','UNKNOWN'))))
