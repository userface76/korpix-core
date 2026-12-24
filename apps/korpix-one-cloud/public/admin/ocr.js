window.korpixRecognize=async function(blob,progress){
 if(!window.Tesseract)throw Error("OCR 라이브러리 로딩 실패");
 const worker=await Tesseract.createWorker(["kor","eng"],1,{
 workerPath:"/ocr-runtime/worker.min.js",corePath:"/ocr-runtime",langPath:"/ocr-runtime",
 workerBlobURL:false,cacheMethod:"none",logger:m=>progress(m.status,Math.round((m.progress||0)*100))
 });
 try{const {data}=await worker.recognize(blob);return {text:data.text.trim(),confidence:data.confidence}}
 finally{await worker.terminate()}
};
