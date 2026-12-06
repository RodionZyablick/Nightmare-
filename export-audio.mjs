import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {synthesizeTracks} from './audio.mjs';
const dir=process.argv[2]??'EYE-Audio';
mkdirSync(dir,{recursive:true});
const {mix,music,fx}=synthesizeTracks(true);
for(const [name,data] of [['EYE-Mix.wav',mix],['EYE-Music.wav',music],['EYE-Effects.wav',fx]])writeFileSync(join(dir,name),data);
