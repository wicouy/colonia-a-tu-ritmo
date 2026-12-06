// Run: node --experimental-strip-types scripts/check-narrator.ts
import assert from 'node:assert/strict';
import {bestVoice,sentences} from '../src/narrator.ts';
const v=(name:string,lang:string)=>({name,lang});
assert.equal(bestVoice([v('Samantha','en-US'),v('Mónica','es-ES'),v('Paulina','es-MX')])?.name,'Paulina');
assert.equal(bestVoice([v('Diego','es-AR'),v('Google español de Estados Unidos','es-US')])?.name,'Google español de Estados Unidos');
assert.equal(bestVoice([v('Mónica','es-ES'),v('Diego','es_AR')])?.name,'Diego');
assert.equal(bestVoice([v('Samantha','en-US')]),undefined);
assert.deepEqual(sentences('En 1680 llegaron. ¿Por qué aquí? Miren el río… Sin punto final'),['En 1680 llegaron.','¿Por qué aquí?','Miren el río…','Sin punto final']);
assert.deepEqual(sentences('Dijo «hola.» Y se fue.'),['Dijo «hola.»','Y se fue.']);
console.log('narrator OK');
