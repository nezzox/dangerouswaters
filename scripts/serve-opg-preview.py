"""Loopback-only playable OPG review: isolated saves, no live publication."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
class Preview(SimpleHTTPRequestHandler):
    def do_GET(self):
        pathname = self.path.split("?", 1)[0]
        if pathname == "/opg-preview":
            html = (ROOT / "index.html").read_text()
            html = html.replace("<body>", '<body data-sandbox="true">', 1)
            assert 'data-sandbox="true"' in html
            html = html.replace('src="game.mjs?v=0.18.132"', 'src="/opg-preview-game.mjs"')
            return self.send_data(html, "text/html; charset=utf-8")
        if pathname == "/opg-preview-game.mjs":
            return self.send_data((ROOT / "game.mjs").read_text()+'''
import {tickOpg as reviewTick} from './opg-encounter.mjs?v=0.18.132';
import {clearWater as reviewWater} from './world.mjs?v=0.18.132';
$('start').textContent='TEST THE OPG ENCOUNTER →';
$('start').onclick=()=>{
 const spots=[[-17000,16000],[-15000,12000],[40000,50000],[-40000,-50000]];
 const [x,y]=spots.find(([a,b])=>reviewWater(a,b,2500));
 Object.assign(state,{x,y,heading:-2.35,hour:11.5,playerName:'',paused:false,opgTrip:0,
  deckJob:{kind:'haul',potId:48,x,y,elapsed:0,duration:900,catchKg:10},weatherOverride:'calm'});
 state.career.fishing='crab';
 reviewTick(state,29,{random:()=>0});
 started=true;setTimeSpeed(1);scene3D?.setZoom(1);$('welcome').close();canvas.focus();updateUI();
};
''', "text/javascript; charset=utf-8")
        if pathname == "/favicon.ico":
            self.send_response(204)
            return self.end_headers()
        return super().do_GET()
    def send_data(self,s,mime):
        data=s.encode()
        self.send_response(200)
        self.send_header("Content-Type",mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1",19182),Preview).serve_forever()
