<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><title>雪落二中 · 高清漫游</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#fff;background:#58687e;overflow:hidden;font:14px 'Microsoft YaHei',sans-serif;user-select:none}canvas{display:block;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
#ui{position:absolute;inset:0;pointer-events:none;transition:opacity .42s;background:linear-gradient(#12243955,transparent 22%,transparent 73%,#0c1e344d)}#ui.hide{opacity:0}#ui.hide *{pointer-events:none}
header{position:absolute;top:5%;left:4%;text-shadow:0 2px 12px #1e2a46aa}h1{font:normal clamp(29px,3vw,51px) 'STZhongsong','SimSun',serif;letter-spacing:.23em;margin:0 0 12px}small{font-size:12px;letter-spacing:.21em;opacity:.88}
button,label,a{cursor:pointer;color:inherit;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;transition:.2s}button,label{background:transparent;border:0;padding:11px 15px;border-radius:24px;white-space:nowrap}button:hover,label:hover,.on{background:#ffffff29}button:focus-visible{outline:1px solid #fff}svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.55;fill:none;stroke-linecap:round;stroke-linejoin:round}
.glass{background:#1c30477a;border:1px solid #ffffff38;backdrop-filter:blur(18px);border-radius:30px;box-shadow:0 6px 24px #0c213016;display:flex;pointer-events:auto;padding:4px}
#tools{position:absolute;right:4%;top:5%}#tools button{padding:11px}#tools button:first-child{padding:10px 14px}
#music{position:absolute;top:calc(5% + 62px);right:4%;width:min(336px,92%);border-radius:20px;padding:20px;background:#17283de6;line-height:1.8;display:block}#music[hidden]{display:none}#music b{font:21px Georgia}#music p{font-size:12px;color:#d1dde9;margin:5px 0 12px}#music button,#music label{padding:7px 13px;background:#ffffff19;margin-right:6px}#music a{margin-top:14px;border-bottom:1px solid #ffffff55;font-size:12px}#music input[type=range]{width:100%;margin:16px 0 0;accent-color:#d5ebff}
footer{position:absolute;bottom:5%;left:50%;transform:translateX(-50%);text-align:center;width:max-content;max-width:100%}#hint{font-size:12px;letter-spacing:.13em;text-shadow:1px 1px 6px #000;transition:.4s;margin-bottom:16px}
#nav{justify-content:center;align-items:center}#nav i{width:1px;height:20px;background:#ffffff47;margin:0 6px}#nav button.on{color:#243d50;background:#eff6ffde}#toast{position:absolute;top:18%;left:50%;transform:translateX(-50%);padding:9px 19px;border-radius:25px;background:#1c3047b9;opacity:0;transition:.35s;white-space:nowrap;pointer-events:none}
#wait{position:absolute;inset:0;background:#51647d;display:grid;place-items:center;letter-spacing:.35em}
@media(max-width:670px){#nav button{font-size:12px;padding:11px clamp(4px,1.85vw,9px)}#nav i{margin:0 2px}#nav svg{display:none}small{font-size:10px;letter-spacing:.1em}#tools button{padding:8px!important}#tools span{display:none}#hint{font-size:11px}#toast{font-size:12px}}
@media(max-width:700px){footer{width:98vw}#nav{width:fit-content;max-width:100%;margin:auto;padding:3px 2px}#nav button{padding-inline:clamp(2px,1.1vw,6px)!important;font-size:clamp(10px,3vw,12px)}#nav i{margin-inline:2px}#nav svg{display:none}}
@media(max-width:480px){#nav #tour{font-size:0!important;gap:0}#nav #tour svg{display:block;width:17px;height:17px}}
</style></head>
<body><canvas id="scene"></canvas>
<div id="ui">
<header><h1>雪落二中</h1><small>吉林 · 延吉　 /　延边第二中学</small></header>
<div id="tools" class="glass">
<button id="sound" title="配乐与本地音频"><svg viewBox="0 0 24 24"><path d="M9 18V6l12-3v12M9 10l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/></svg><span>Sweden</span></button>
<button id="snow" title="切换雪量"><svg viewBox="0 0 24 24"><path d="M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M17 18l-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1"/></svg></button>
<button id="screen" title="全屏"><svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
<button id="hide" title="隐藏界面，单击恢复"><svg viewBox="0 0 24 24"><path d="M2 12Q12-4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div>
<footer><div id="hint">拖动环顾　·　滚轮变焦　·　WASD 行走　·　H 隐藏</div><div id="nav" class="glass"><button>跑道</button><button>中圈</button><button>球门</button><button>篮球场</button><button>长阶</button><button>正门</button><button>西门</button><button>单杠</button><i></i><button id="tour" aria-label="自动环视"><svg viewBox="0 0 24 24"><path d="M16 5a9 9 0 1 0 4.5 9M16 2v6h-6"/></svg><span>自动环视</span></button></div></footer>
<div id="music" class="glass" hidden><b>Sweden　·　C418</b><p>Minecraft – Volume Alpha</p><button id="play">播放试听</button><label>本地音乐<input id="file" type="file" accept="audio/*" hidden></label><input id="vol" aria-label="音量" type="range" min="0" max="1" step="0.01" value=".55"><p id="info">Apple Music 试听 30 秒 · 可导入本地完整版循环播放</p><a href="https://music.apple.com/us/album/sweden/1867885113?i=1867885632" target="_blank" rel="noopener">在 Apple Music 打开 ↗</a>　<a href="https://music.163.com/#/song?id=4010229" target="_blank" rel="noopener">网易云音乐 ↗</a></div>
</div>
<div id="toast"></div><div id="wait">雪正在落下…</div>
<script>/* @license@ */
@three@
</script><script>
@main@
</script></body></html>
