const {test}=require('node:test');
const assert=require('node:assert/strict');
const {seasonForDate}=require('../js/seasonal-noir.js');
test('local calendar month selects the four meteorological seasons',()=>{
 const expected=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'];
 for(let i=0;i<12;i++) assert.equal(seasonForDate(new Date(2027,i,1,0,0,0)).key,expected[i]);
});
test('new year window is local and only inside winter',()=>{
 for(const [m,d,yes] of [[11,19,false],[11,20,true],[11,31,true],[0,1,true],[0,14,true],[0,15,false],[1,1,false]]) {
  const season=seasonForDate(new Date(2027,m,d));
  assert.equal(season.key,'winter'); assert.equal(season.festive,yes);
 }
});
test('invalid input never changes theme',()=>assert.equal(seasonForDate(new Date('invalid')),null));
