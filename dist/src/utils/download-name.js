var t=Object.defineProperty;var n=(r,e)=>t(r,"name",{value:e,configurable:!0});const i=200;function c(r){if(typeof r!="string")return"";const e=r.replace(/[/\\:*?"<>|\u0000-\u001f\u007f-\u009f]/g,"").replace(/^[\s.]+|[\s.]+$/g,"");return Array.from(e).slice(0,200).join("").trim()}n(c,"sanitizeDownloadName");export{c as sanitizeDownloadName};
//# sourceMappingURL=download-name.js.map
