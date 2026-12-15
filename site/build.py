import re,os,base64
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'src')
os.chdir(SRC)
css=open('head.css').read()
body=open('body.html').read()
import html as _h
node='<pre class="code" id="code-node" tabindex="0" role="group" aria-label="Scanner source"><code>'+_h.escape(open(os.path.join(HERE,'..','packages','scan','crawl.mjs')).read()+'\n// ----- scan.mjs: runs the crawl in a local Chromium -----\n'+open(os.path.join(HERE,'..','packages','scan','scan.mjs')).read(),quote=False)+'</code></pre>'
cons='<pre class="code" id="code-console" tabindex="0" role="group" aria-label="Console snippet"><code>'+_h.escape(open('console.js').read(),quote=False)+'</code></pre>'
body=body.replace('{{NODE}}',node).replace('{{CONS}}',cons)
import os,json
self_json=open('self.json').read() if os.path.exists('self.json') else json.dumps({'start':'This page','scannedAt':'2026-12-12','pages':[{'url':'This page','title':'','incomplete':0,'violations':[]}]})
scene=open('scene.js').read().replace('{{LAND}}',open('land.txt').read().strip()).replace('{{CITIES}}',open('cities.txt').read().strip())
head='''<!DOCTYPE html>
<html lang="en">
<!--
Incluo: a whole-site accessibility audit that ends in a fix packet for any AI assistant. By Marcelo Paiva.
Source: https://github.com/mpaiva/incluo-app
Copyright (c) 2026 Marcelo Paiva. Open source.
Code: MIT License (SPDX-License-Identifier: MIT). The full license text is in the closing section of this page.
Words and design: Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/
Third-party parts keep their own licenses: axe-core (MPL 2.0), three.js (MIT), Barlow and IBM Plex Mono (OFL).
-->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Incluo</title>
<meta name="description" content="Scan a whole website for accessibility barriers, see which laws and standards they affect worldwide, review cognitive accessibility, learn what an ACR is, find certified experts, and hand the fixes to your AI assistant. Free and open source, by Marcelo Paiva.">
<meta property="og:title" content="Incluo, by Marcelo Paiva">
<meta property="og:description" content="Make the web work for everyone. A free, open-source whole-site accessibility audit.">
<link rel="icon" type="image/png" sizes="32x32" href="icon-32.png">
<link rel="icon" type="image/png" sizes="256x256" href="{{ICON}}">
<link rel="apple-touch-icon" href="{{ICON}}">
<meta name="author" content="Marcelo Paiva">
<link rel="license" href="https://creativecommons.org/licenses/by/4.0/">
<link rel="license" href="https://opensource.org/license/mit">
<style>
@font-face{font-family:'Barlow';font-style:normal;font-weight:300;font-display:swap;src:url(vendor/fonts/barlow-latin-300-normal.woff2) format('woff2')}
@font-face{font-family:'Barlow';font-style:normal;font-weight:400;font-display:swap;src:url(vendor/fonts/barlow-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Barlow';font-style:normal;font-weight:500;font-display:swap;src:url(vendor/fonts/barlow-latin-500-normal.woff2) format('woff2')}
@font-face{font-family:'Barlow';font-style:normal;font-weight:600;font-display:swap;src:url(vendor/fonts/barlow-latin-600-normal.woff2) format('woff2')}
@font-face{font-family:'Barlow';font-style:normal;font-weight:700;font-display:swap;src:url(vendor/fonts/barlow-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:400;font-display:swap;src:url(vendor/fonts/ibm-plex-mono-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:500;font-display:swap;src:url(vendor/fonts/ibm-plex-mono-latin-500-normal.woff2) format('woff2')}
'''+css+'''</style>
<script>
(()=>{const r=document.documentElement,get=k=>{try{return JSON.parse(localStorage.getItem('a11yp.'+k))}catch{return null}};
const m=get('motion'),rm=matchMedia('(prefers-reduced-motion: reduce)').matches;r.dataset.motion=rm?(m==='force'?'on':'off'):(m==='off'?'off':'on');
if(get('hud')==='min')r.classList.add('hud-min')})();
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})
</script>
</head>
<body>
'''
grade_js=re.sub(r'^export ','',open(os.path.join(HERE,'..','packages','scan','grade.mjs')).read(),flags=re.M)
hist_js=re.sub(r'^import .*\n','',re.sub(r'^export ','',open(os.path.join(HERE,'..','packages','scan','history.mjs')).read(),flags=re.M),flags=re.M)
tail='''
<script>
'''+grade_js+hist_js+'''</script>
<script>
'''+open('core.js').read().replace('{{SELF}}',self_json.replace('<','\\u003c'))+'''</script>
<script>
'''+open('hud.js').read()+'''</script>
<script>
'''+open('desk.js').read()+'''</script>
<script>
'''+open('hist.js').read()+'''</script>
<script>
'''+open('ai.js').read()+'''</script>
<script src="vendor/three.min.js"></script>
<script>
'''+scene+'''</script>
</body>
</html>
'''
sj=json.loads(self_json)
body=body.replace('{{SELF_V}}',str(sum(len(x['violations']) for x in sj['pages']))).replace('{{SELF_N}}',str(len(sj['pages']))).replace('{{SELF_REVIEW}}',str(sum(x.get('incomplete',0) for x in sj['pages']))).replace('{{SELF_ENGINE}}',sj['pages'][0].get('engine','4.10.2'))
_c=[x['coga'] for x in sj['pages'] if x.get('coga')]
assert os.environ.get('SKIP') or _c and all(c['help'] and c['search'] and c['headings'] and not c['autoplay'] and not c['endlessMotion'] and c.get('reducedMotionIgnored')==0 for c in _c),'self signals no longer match the footer text'
body=body.replace('{{SELF_AVG}}',str(round(sum(c['avgSentence'] for c in _c)/len(_c))))
out=head+body+tail
out=out.replace('{{ICON}}','icon.png')
assert '{{' not in out
assert '—' not in out, 'em dash'
os.makedirs(os.path.join(HERE,'dist'),exist_ok=True)
open(os.path.join(HERE,'dist','index.html'),'w').write(out)
import sys,shutil;sys.path.insert(0,HERE);import rankings;rankings.build(os.path.join(HERE,'dist'),css)
shutil.copy('icon.png',os.path.join(HERE,'dist','icon.png'));shutil.copy('icon-32.png',os.path.join(HERE,'dist','icon-32.png'));shutil.copy('CNAME',os.path.join(HERE,'dist','CNAME'));shutil.copytree('vendor',os.path.join(HERE,'dist','vendor'),dirs_exist_ok=True)
print(len(out))
