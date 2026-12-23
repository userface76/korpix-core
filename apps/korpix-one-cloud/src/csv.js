export function parseCSV(input){
 const s=input.replace(/^\uFEFF/,"");const rows=[];let row=[],v="",state=0;
 const cell=()=>{row.push(v);v="";state=0;};
 const line=()=>{cell();if(row.some(x=>x!==""))rows.push(row);row=[];if(rows.length>101)throw Error("Maximum 100 rows");};
 for(let i=0;i<s.length;i++){const c=s[i];
 if(state===1){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else state=2;}else v+=c;continue;}
 if(c===","){cell();continue;}if(c==="\r"||c==="\n"){if(c==="\r"&&s[i+1]==="\n")i++;line();continue;}
 if(state===2)throw Error("Invalid quoted field");
 if(c==='"'){if(v)throw Error("Invalid quote");state=1;}else v+=c;
 }if(state===1)throw Error("Unclosed quote");if(v||row.length||state===2)line();
 const headers=rows.shift();if(!headers||new Set(headers).size!==headers.length)throw Error("Invalid header");
 return rows.map(r=>{if(r.length!==headers.length)throw Error("Column count mismatch");return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
