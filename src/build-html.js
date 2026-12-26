// Fills the turbine dots into index.html, stamps app.js with its hash so browsers never mix an old
// script with a new page, and writes the page to the site root.
import fs from 'fs';
import {createHash} from 'crypto';
const at=p=>new URL(p,import.meta.url),read=p=>fs.readFileSync(at(p));
const v=createHash('sha1').update(read('../app.js')).digest('hex').slice(0,8);
fs.writeFileSync(at('../index.html'),read('index.html').toString().replace('/*WT*/[]',read('mapwt.json').toString()).replace('src="app.js"',`src="app.js?v=${v}"`));
