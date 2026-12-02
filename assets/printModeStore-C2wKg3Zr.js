const t="cafe-print-mode",r=()=>{try{return localStorage.getItem(t)!=="false"}catch{return!0}},a=e=>{try{localStorage.setItem(t,e?"true":"false")}catch{}};export{r as g,a as s};
