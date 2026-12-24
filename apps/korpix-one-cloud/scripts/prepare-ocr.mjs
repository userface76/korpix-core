import {mkdir,copyFile,readdir,stat} from "node:fs/promises";
import {join} from "node:path";
const dest="public/ocr-runtime";
await mkdir(dest,{recursive:true});
for(const name of ["tesseract.min.js","worker.min.js"])await copyFile(join("node_modules/tesseract.js/dist",name),join(dest,name));
const core="node_modules/tesseract.js-core";
for(const name of await readdir(core))if(/^tesseract-core.*\.wasm(?:\.js)?$/.test(name))await copyFile(join(core,name),join(dest,name));
for(const lang of ["kor","eng"]){
 const source=join("node_modules","@tesseract.js-data",lang,"4.0.0_best_int",lang+".traineddata.gz");
 await copyFile(source,join(dest,lang+".traineddata.gz"));
}
for(const name of await readdir(dest))if((await stat(join(dest,name))).size>25*1024*1024)throw Error("OCR asset exceeds size limit: "+name);
