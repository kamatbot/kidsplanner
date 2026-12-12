'use strict';
const lines={
 home:'M3 10 12 3l9 7v9q0 2-2 2h-5v-5a2 2 0 0 0-4 0v5H5q-2 0-2-2Z',
 homework:'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 6v15',
 school:'M2 9 12 4l10 5-10 5-10-5ZM6 11v6q6 5 12 0v-6m4-2v7',
 chat:'M5 18C-2 10 5 3 12 3c6 0 10 4 10 9s-5 9-12 8l-6 2zM8 11h.2m3.7 0h.2m3.7 0h.2',
 plus:'M4 12h16M12 4v16',close:'M6 6l12 12M6 18 18 6',down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',check:'m4 12 5 5L20 6',seen:'m1 13 4 4 10-11m-6 8 4 3 10-11',
 calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M8 3v4m8-4v4M3 10h18m-13 5h2m4 0h2',
 clock:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2',
 smile:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M8 14q4 5 8 0M9 9v.6m6-.6v.6',
 send:'M12 20V4m-7 7 7-7 7 7',
 car:'M3 11l2-6h14l2 6M5 11h14q2 0 2 2v5H3v-5q0-2 2-2M6 15h1m10 0h1M5 18v2m14-2v2',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zm5 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 cloud:'M7 18H5a4 4 0 0 1-.3-8 7 7 0 0 1 13-2 5 5 0 0 1 1 10H17m-9-4 3 3 5-6',
 expand:'M14 4h6v6m-6 0 6-6M4 14v6h6m-6 0 6-6',shrink:'M4 20l6-6m-6 0h6v6m4-16v6h6m-6 0 6-6',
 more:'M4 12h.4m7.4 0h.4m7.4 0h.4',
 refresh:'M4 10a8 8 0 1 1 1 7M4 4v6h6',link:'M9 15l6-6m-2-3 2-2a4 4 0 0 1 6 6l-3 3m-7 5-2 2a4 4 0 1 1-6-6l3-3',
 flag:'M5 21V4q4-2 8 0t7 0v10q-4 2-7 0t-8 0',pin:'M6 10a6 6 0 1 1 12 0q0 4-6 11-6-7-6-11Zm4 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 reply:'m10 5-7 6 7 6v-4q8-1 11 6-1-12-11-11Z',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
 magic:'m10 4 2.5 6 6.5 2.5-6.5 2L10 21l-2.5-6.5-6-2 6-2.5zM19 2v6m-3-3h6',
 wifi:'M3 3l18 18M4 9l-2-2m20 0q-5-5-13-4M5 11q2-2 5-2m9 2-2-1M9 15q3-3 6 0m-3 4h.1'
};
function icon(n,size=21){
 return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n==='more'?3.7:1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${lines[n]}"/></svg>`
}
const mark=`<svg viewBox="0 0 48 46" width="42" height="41" aria-hidden="true"><path d="M3 18 19 4q5-4 10 0l16 14v17q0 8-9 8H12q-9 0-9-8Z" fill="#714bfa"/><g stroke="white" stroke-linecap="round" stroke-width="3.6" fill="none"><path d="M14 27q10 14 20 0"/><path d="M17 19v2m14-2v2"/></g><circle cx="41" cy="7" r="5.6" fill="#ffae36"/></svg>`;
const names=['Kate','Sam','Mia','Leo'];
function face(n,s=36){
 const skin=['#f9b18e','#ba7455','#f4a978','#df905d'][n],hair=['#502833','#281e30','#382337','#352030'][n],shirt=['#cb5062','#418872','#9658de','#3375c4'][n];
 const fringe=[
 'M11 37Q3 8 29 8q22-1 24 21l-3 9-4-11q-12 1-20-8Q20 28 11 31',
 'M12 36Q4 22 16 14q0-9 13-7 8-7 15 1 12 0 10 13l-4 14-5-13q-22 6-28 1Z',
 'M10 32Q7 12 31 11q24 0 22 25l-5-6q-11 0-16-10l-2 9-15 2-2 8z',
 'M10 35q-6-7-1-15l-4-3 10-3-2-8q7 5 15 2l9-6v5q20-2 16 22l-4 6-4-11q-5 3-14 2l5-7q-11 10-20 8L13 37Z'
 ];
 return `<svg aria-label="${names[n]}" role="img" class="avatar" width="${s}" height="${s}" viewBox="0 0 64 64" style="background:${['#ffcfb7','#bde8e1','#ffde82','#b9dfff'][n]}">
 <g fill="${hair}">${n===0?'<path d="M9 26Q9 9 33 9q22 0 21 25l6 22H4Z"/><circle cx="43" cy="12" r="11"/>':n===2?'<circle cx="15" cy="17" r="10"/><circle cx="49" cy="17" r="10"/><rect x="9" y="20" width="45" height="30" rx="12"/>':''}</g>
 <path fill="${shirt}" d="M9 68Q11 50 32 50t23 18"/>
 <g fill="${skin}"><rect x="26" y="44" width="12" height="13" rx="5"/><circle cx="14" cy="36" r="5"/><circle cx="50" cy="36" r="5"/><rect x="14" y="14" width="36" height="38" rx="17"/></g>
 <path d="${fringe[n]}" fill="${hair}"/>
 <g stroke="#332132" stroke-width="2.1" stroke-linecap="round" fill="none"><path d="M24 33v2m16-2v2M28 41q4 5 8 0"/>${n===1?'<circle cx="23.5" cy="34" r="7"/><circle cx="40.5" cy="34" r="7"/><path d="M31 34h2"/>':''}</g>
 <g fill="#e45248" opacity=".44"><ellipse cx="20" cy="39" rx="3" ry="1.8"/><ellipse cx="44" cy="39" rx="3" ry="1.8"/></g></svg>`
}
const sunny=`<svg class="sun" viewBox="0 0 50 50" aria-hidden="true"><g stroke="#f4a02c" stroke-width="3.2" stroke-linecap="round">${Array.from({length:10},(_,i)=>'<path d="M25 3v4" transform="rotate('+i*36+' 25 25)"/>').join('')}</g><circle cx="25" cy="25" r="14" fill="#ffcc4d"/><path d="M20 21v2m10-2v2m-8 5q3 4 6 0" stroke="#5b3926" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`;
const sports=`<svg class="sports" viewBox="0 0 420 250" fill="none" aria-hidden="true">
 <defs>
 <pattern id="net" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 0H14V14" stroke="#537757" opacity=".46" stroke-width="1.9"/></pattern>
 <pattern id="speck" width="53" height="29" patternUnits="userSpaceOnUse"><path d="m21 16 5 1m17 5h2" stroke="#31856d" stroke-opacity=".32" stroke-width="2" stroke-linecap="round"/></pattern>
 </defs>
 <circle cx="330" cy="73" r="42" fill="#ffcf5a"/>
 <path fill="#fffef2" d="M37 95q-3-10 13-11 7-23 26-13 12 1 13 12 18-2 17 12ZM328 85q1-13 18-12 14-25 37-7 13-1 17 12 18-3 21 9Z"/>
 <path fill="#8adac0" d="M0 195Q74 107 182 139T420 104V250H0Z"/>
 <path fill="#4fae92" d="M109 198q195-92 311-74v126H110Z"/>
 <path fill="#9bde88" d="M-15 269Q87 139 425 146V266Z"/>
 <path fill="url(#speck)" d="M-15 269Q87 139 425 146V266Z"/>
 <path d="M89 261Q185 175 446 173M372 208l59 1" stroke="#f3ffde" stroke-width="4"/>
 <g transform="translate(246 95) rotate(5)" stroke="#243e4c" stroke-linejoin="round" stroke-width="3">
 <path d="M0 0h126l29 80H30Z" fill="url(#net)"/>
 <path d="M1 1v100l30-20Zm126 0v99l30-19Z" fill="url(#net)"/>
 <path d="M-4 101V2q0-8 8-8h118q9 0 9 8v98h-9V4H5v97Z" fill="#fffdf1"/>
 <path d="M0 100h6m116 0h9" stroke-linecap="round"/></g>
 <path d="M22 148Q-1 96 64 116Q130 133 163 73Q182 29 135 34Q91 42 142 86L198 123" stroke="#365a62" stroke-width="2.8" stroke-dasharray="6 9" stroke-linecap="round"/>
 <ellipse cx="189" cy="214" rx="68" ry="9" fill="#21885e" opacity=".43"/>
 <g class="ball" stroke="#21273a" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">
 <circle cx="188" cy="150" r="61" fill="#fffdf1"/>
 <path d="M139 185q90 26 105-58a61 61 0 0 1-105 58" fill="#cee0e6" stroke="none"/>
 <path d="M184 125l24 15-9 27-31-1-4-25ZM146 107q21-19 44-17l-5 9-25 12ZM130 135l8 3 6 24-11 9-5-11ZM226 105l16 17 1 11-17-9-5-15ZM223 190l-14-3-14 16 5 6 13-4ZM151 191l4-10-18-10-3 6Z" fill="#272942"/>
 <path d="M184 125l1-26m-21 42-26-3m30 28-13 15m44-14 10 20m-1-47 18-16m-44-26 40 11m-62 1-21 27m103-5-3 37-16 21m-68-3 40 16" stroke-width="2.8"/></g>
 <g fill="#ff8c43" stroke="#343147" stroke-width="3.5" stroke-linejoin="round"><path d="M290 215l16-54q5-8 10 0l16 54Z"/><rect x="280" y="212" width="62" height="11" rx="5"/><path fill="#fff8da" stroke-width="2.4" d="M301 177h20l4 13h-28Z"/></g>
 <g stroke="#235d53" stroke-width="3.5" stroke-linecap="round"><path d="m355 235 2-8m5 10 5-6M81 212l-3-7m11 7 2-8m94-144 7-14m4 19 14-7"/></g>
 <g fill="#ffdd62" stroke="#293647" stroke-width="2.4"><path d="M94 137q2 16 15 18-14 3-15 17-3-14-15-17 13-2 15-18ZM254 45q1 11 12 14-11 3-12 14-2-12-12-14 10-3 12-14Z"/></g>
 <g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="m256 220 7 9m-8 0 9-9m-151-11 6 8m-7-1 8-6"/></g></svg>`;
const subjects=['Maths','English','Science','Art'];
function subject(i){
 const shapes=[
 '<rect x="7" y="3" width="19" height="26" rx="4" fill="#ffad56"/><rect x="10" y="6" width="13" height="5" rx="1" fill="#fff6d7"/><path d="M11 16h2m4 0h.1m4 0h.1M11 20h2m4 0h.1M11 24h2m4 0h.1m4-4v4"/>',
 '<path d="M4 6q7-2 12 2 6-4 12-2v20q-6-2-12 2-5-4-12-2z" fill="#bb9bfd"/><path d="M16 8v19M8 11l4 1m-4 4 4 1m8-5 4-1m-4 6 4-1"/>',
 '<circle cx="16" cy="16" r="10" fill="#7bcaf5"/><path d="M6 14Q-4 23 8 22q10-1 18-7t0-6M24 3v4m-2-2h4"/>',
 '<path fill="#ef8197" d="M5 27l2-8L23 3l6 6-16 16z"/><path d="m7 19 6 6M20 6l6 6"/>'
 ];
 return `<span class="subject s${i}"><svg viewBox="0 0 32 32" width="29" height="29" fill="none" stroke="#302d43" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-9 16 16)">${shapes[i]}</g></svg></span>`
}
