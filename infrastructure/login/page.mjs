// No renderer, game data or provider libraries on the managed sign-in screen.
export function page(google, nonce) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#102f38">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Lantern Bend">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="/app-icon-180.png">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>Lantern Bend · ${google ? "Google sign-in" : "Player access"}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#102f38;color:#19343b;font:16px/1.42 system-ui,sans-serif;min-height:100dvh;display:grid;place-items:center;padding:max(18px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom))}
.scene{position:fixed;width:100%;height:100%;inset:0;z-index:-1}main{max-width:460px;width:100%;border-radius:28px;border:3px solid #f8c26a;background:#fff4d9;box-shadow:0 16px 50px #061b28aa;padding:clamp(16px,4vw,30px)}
header{text-align:center}h1,h2{font-family:Georgia,serif;margin:4px 0 12px;line-height:1.1}h1{font-size:clamp(32px,7vw,44px);letter-spacing:-1px}h2{font-size:24px}header small{letter-spacing:.16em;text-transform:uppercase;font-size:12px;font-weight:bold;color:#82501b}
button,a,summary,input,select{min-height:48px;font:inherit;border-radius:13px;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 12px;cursor:pointer;font-weight:700;color:#19343b;text-decoration:none}
button,a,input,select{border:1px solid #cba871;background:#fffaf0;width:100%;margin:9px 0}button:disabled{opacity:.55;cursor:wait}button:hover,a:hover,summary:hover{background:#f8dfad}button.primary,a.primary{background:#23635e;color:white;border:0;box-shadow:0 3px #143d41}button.primary:hover,a.primary:hover{background:#174b4a}
button:focus-visible,a:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #127abc;outline-offset:2px}
input,select{background:white;text-align:left;cursor:text}label{display:block;font-weight:700}label:has(input[type=checkbox]){display:flex;align-items:center;min-height:46px;gap:9px;cursor:pointer;font-size:15px}input[type=checkbox]{min-height:22px;width:22px;flex-shrink:0;accent-color:#24625f;cursor:pointer}
p{font-size:15px;margin:10px 0}section,details{border-top:1px solid #d6b982;padding-top:8px;margin-top:13px}summary{justify-content:space-between;padding-left:0}summary:after{content:"+";font-size:22px}details[open]>summary:after{content:"−"}small{color:#485858}.subtle{font-size:14px;color:#485858}
[hidden],#error:empty{display:none!important}#error{color:#842b22;background:#ffded0;padding:12px;border-radius:12px;font-weight:bold}#provider{display:flex;justify-content:center;min-height:46px;align-items:center}
code{display:block;border:1px dashed #926c25;border-radius:12px;background:#fff;padding:12px;margin:6px 0 14px;font-size:19px;font-weight:bold;overflow-wrap:anywhere;user-select:all}
@media(min-width:950px){body{padding-left:45vw}main{margin-right:4vw}}@media(max-height:560px){main{padding:16px}h1{font-size:28px}}
body{overflow-wrap:anywhere;padding-block:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-bottom))}main,form,label,input,details,#body{min-width:0;max-width:100%}main{width:min(94vw,460px)}input{font-size:16px;scroll-margin:22px}form [role=alert]{color:#8c291a;font-weight:bold}#body>button{font-size:18px}#body>strong{display:block;background:#ffe7a4;padding:10px;border-radius:12px}form small{display:block}@media(max-width:700px){.scene{object-position:left;transform:translateX(13%);width:125%}body{overflow-x:hidden;align-items:end}main{margin-inline:auto;padding:16px;margin-bottom:2vh}}@media(max-height:500px){main{padding:12px}header small{display:none}}

body:has(.plate){display:block;background:#1c1021;padding:0;margin:0;overflow-x:hidden}
body:has(.plate) :is(.scene,header){display:none}
body:has(.plate) main,body:has(.plate) #body{display:block;width:100%;max-width:none;min-height:0;margin:0;border:0;padding:0;background:none;box-shadow:none;overflow:visible}
body:has(.plate) #error:not(:empty){position:fixed;top:0;right:0;padding:10px;background:#fff1cd;z-index:9;max-width:80vw}
#body .plate{display:block;position:relative;isolation:isolate;max-width:none!important;border:0;padding:0;box-sizing:border-box;width:min(100vw,178.48svh);aspect-ratio:332/186;margin:max(0px,calc((100svh - 56.02vw)/2)) auto 0;background-size:100% 100%;container-type:inline-size;color:#301b19}
#body .plate .mark{position:absolute!important;display:block;margin:0!important;padding:0!important;min-height:0!important;min-width:0;max-width:none;border:0!important;box-shadow:none!important;outline-offset:1px;background:none!important;transform:none!important;color:transparent!important;font-size:0!important;box-sizing:border-box;cursor:pointer}
#body .plate .extra [hidden]{display:none!important}
#body .plate .mark:focus-visible{outline:3px solid #fff691;box-shadow:0 0 0 5px #341c13!important}
#body .plate button.mark::after{content:"";position:absolute;inset:min(0px,calc(50% - 22px)) 0}
#body .plate[data-page="2"] button.mark:nth-last-child(-n+3){min-height:44px!important}
#body .plate[data-page="2"] button.mark:nth-last-child(-n+3)::after{inset:0}
#body .plate .mark:hover{background:#ffed9822!important}
#body .plate input.mark:not([type=checkbox]),#body .plate code.mark{font:bold max(16px,1.95cqw) Georgia,serif!important;color:#24120d!important;text-align:left;cursor:text;user-select:text;padding:0 1cqw!important;scroll-margin:90px}
#body .plate input.mark::placeholder{color:transparent}
#body .plate code.mark{overflow-wrap:anywhere;white-space:normal;line-height:1.05!important;text-align:center;font: bold 1.7cqw monospace!important;background:#f4d6a2!important}
#body .plate input[type=checkbox]{appearance:auto;accent-color:#79592f}
#body .plate .extra{position:absolute;left:73%;top:16%;width:25%;display:grid;gap:8px;font:600 clamp(15px,1.8cqw,25px) Georgia;color:#fff0cd;text-shadow:1px 2px 2px #1b0d0a}
#body .extra>*{margin:0;padding:7px;border-radius:8px;background:#281724ed;color:inherit;text-align:center}
#body .plate .extra h2{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}#body .extra>:empty{display:none}
#body .extra :is(button,a){font-size:16px;min-height:44px;background:#382534eb;color:#fff4dc}
#body .extra input{background:#fff0d2;color:#301a0e}
#body .plate[data-page="1"]::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 73% 28%,#ffc85647,transparent 9%);animation:glow 6s infinite alternate}
@keyframes glow{from{opacity:.05}to{opacity:.75}}
@media(prefers-reduced-motion:reduce){#body .plate::before{display:none}}
@media(max-width:740px),(max-height:430px){
 body:has(.plate) main{overflow:hidden;padding-block:env(safe-area-inset-top) max(16px,env(safe-area-inset-bottom))}
 #body .plate{width:max(630px,100vw);margin:0 0 0 calc(50vw - max(215px,34.13vw))}
 #body .plate[data-page="1"]{margin-left:calc(50vw - max(166px,26.35vw))}
 #body .plate[data-page="3"]{width:max(440px,100vw);margin-left:calc(50vw - max(182px,41.36vw))}
 #body .plate[data-page="4"]{width:max(487px,100vw);margin-left:calc(50vw - max(192px,39.43vw))}
 #body .plate[data-page="2"]{width:max(565px,100vw);margin-left:calc(50vw - max(174px,31vw))}
 #body .plate[data-page="2"] .extra{left:calc(max(174px,31vw) - 47vw)}
 #body .plate .extra{left:calc(max(215px,34.13vw) - 47vw);width:94vw;top:calc(100% + 10px)}
 #body .plate[data-page="4"] .extra{left:calc(max(192px,39.43vw) - 47vw)}
 body:has(.plate) main{overflow:clip visible}
 #body .plate code.mark{font-size:11px!important}
}
body:has(.plate[data-page="1"]){height:100dvh;overflow:hidden;background:#201622 url(/illustrated/1.webp) center/cover}
body:has(.plate[data-page="1"]) main{height:100%;padding:0;background:rgba(28,16,33,.32);backdrop-filter:blur(16px)}
#body:has(.plate[data-page="1"]){height:100dvh;display:grid;align-items:center}
#body .plate[data-page="1"]{margin-block:0}
#body .plate[data-page="1"] .extra{display:none}
@media print{body:has(.plate) *{visibility:hidden}body:has(.plate) code.mark{visibility:visible!important;position:fixed!important;top:20%!important;left:10%!important;width:80%!important;color:black!important}}
</style></head>
<body>
<svg aria-hidden="true" class="scene" viewBox="0 0 1440 920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="night" x2="0" y2="1"><stop stop-color="#102837"/><stop offset=".66" stop-color="#3c736b"/><stop offset="1" stop-color="#ffb566"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#ffde78" stop-opacity=".6"/><stop offset="1" stop-color="#ffbf55" stop-opacity="0"/></radialGradient>
<path id="pine" d="M-9 0V-62H-69L-33-116H-56L-23-171H-45L0-269L46-171H23L56-116H33L69-62H9V0Z"/>
<path id="star" d="M0-7 2-2 6 0 2 2 0 7-2 2-6 0-2-2Z"/>
</defs>
<path fill="url(#night)" d="M0 0H1440V920H0Z"/>
<circle cx="390" cy="202" r="191" fill="url(#glow)"/>
<path fill="#fff1bd" d="M405 131a75 75 0 1 0 59 104 68 68 0 0 1-59-104"/>
<g fill="#ffe2a1">${Array.from({ length: 59 }, (_, i) => '<use href="#star" transform="translate(' + ((i * 233) % 1440) + " " + (26 + ((i * i * 77) % 385)) + ") scale(" + (0.35 + (i % 6) / 8) + ')"/>').join("")}</g>
<path fill="#265358" d="M0 520 155 350 395 551 610 335 830 514 1170 400 1440 530V920H0Z"/>
<g fill="#173f42">${Array.from({ length: 22 }, (_, i) => '<use href="#pine" transform="translate(' + i * 75 + " 707) scale(" + (0.65 + ((i * 7) % 9) * 0.1) + ')"/>').join("")}</g>
<path fill="#163939" d="M0 607 Q260 563 625 639 T1440 580 V920H0Z"/>
<path fill="#38615a" d="M390 617q319 71 56 141t-95 162h356Q505 849 650 770T435 611Z"/>
<path fill="#895344" d="M251 625V464L383 350 515 464V625Z"/><path fill="#493636" d="M255 465h257v26H255Z"/>
<path stroke="#f3b967" stroke-width="8" fill="#1a3037" d="M202 478 382 313 566 478H514L382 363 252 478Z"/>
<path fill="#402e29" d="M348 629V516Q383 489 418 516V629Z"/>
<g fill="#ffd58a"><circle cx="382" cy="432" r="21"/><path d="M269 510h58v62h-58zM440 510h58v62h-58z"/><circle cx="401" cy="570" r="5"/></g>
<path stroke="#663b2a" stroke-width="5" d="M298 510v62m-29-31h58m142-31v62m-29-31h58"/>
<g fill="#0c292e"><use href="#pine" transform="translate(122 745) scale(1.9)"/><use href="#pine" transform="translate(660 730) scale(1.35)"/><use href="#pine" transform="translate(10 855) scale(2)"/></g>
<circle cx="488" cy="542" r="144" fill="url(#glow)"/><circle cx="282" cy="540" r="128" fill="url(#glow)"/>
<path fill="#102b2d" d="M0 731Q310 673 426 920H0Z"/><path stroke="#0e262c" stroke-width="12" fill="none" d="M195 821V599h98v25"/><circle cx="289" cy="662" r="140" fill="url(#glow)"/><path fill="#ffde7f" stroke="#432b27" stroke-width="8" d="M253 638h70l-9 53h-52zM251 638l39-27 34 27z"/>
</svg>
<main><header><small>✦ &nbsp; Bluebell Lane &nbsp; ✦</small><h1>Lantern Bend</h1></header>
<div id="error" role="alert"></div>
<div id="body" aria-live="polite">Checking this browser…</div>
<noscript>Enable JavaScript to sign in.</noscript></main>
<script nonce="${nonce}" src="${google ? "/google.js" : "/players.js"}"></script></body></html>`
}
