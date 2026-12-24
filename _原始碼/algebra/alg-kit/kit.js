const $=id=>document.getElementById(id),V=s=>'<i>'+s+'</i>',SQ='<sup>2</sup>';
const R=(v,p=4)=>String(+v.toFixed(p)).replace('-','−'),P=v=>v<0?'('+R(v)+')':R(v),svg=(w,h,l,s)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${l}">${s}</svg>`;
const rc=(c,x,y,w,h)=>`<rect class="${c}" x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}"/>`,tx=(x,y,s,c='')=>`<text class="${c}" x="${x}" y="${y}">${s}</text>`,ln=(c,a,b,d,e)=>`<line class="${c}" x1="${a}" y1="${b}" x2="${d}" y2="${e}"/>`,ci=(c,x,y,r)=>`<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const press=(id,f)=>document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',f(b))),num=id=>$(id).valueAsNumber,int=v=>Number.isInteger(v);
