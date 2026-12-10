// Volets : chaque case tourne quelques lettres puis s'arrête sur sa valeur, en décalé.
const P='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
document.querySelectorAll('.f:not(.sp)').forEach((el,i)=>{const v=el.textContent;let n=0;const stop=6+((i*7)%9);
 el.textContent=P[(Math.random()*P.length)|0];
 const t=setInterval(()=>{if(++n>=stop){el.textContent=v;clearInterval(t);return}el.textContent=P[(Math.random()*P.length)|0]},55+i%4*8)});
