import json,subprocess,sys
from http.server import BaseHTTPRequestHandler,HTTPServer
if len(sys.argv)>1:
    from run_agent import AIAgent
    agent=AIAgent(model='qwen3:4b',provider='custom',base_url='http://ollama:11434/v1',api_key='local',max_iterations=1,enabled_toolsets=[],quiet_mode=True,skip_context_files=True)
    if getattr(agent,'tools',None): raise RuntimeError('tools enabled')
    task=sys.stdin.read()
    result=agent.run_conversation('Décompose cette mission en 2 à 5 tâches concrètes en français, une par ligne, chaque ligne commence par un verbe. Aucun commentaire ni outil. Mission : '+task+' /no_think')
    print('RAJOL_RESULT='+json.dumps(result['final_response']))
else:
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            try:
                n=int(self.headers['Content-Length'])
                if not 0<n<=12000: raise ValueError()
                proc=subprocess.run([sys.executable,__file__,'plan'],input=self.rfile.read(n),capture_output=True,timeout=110)
                output=proc.stdout.decode().split('RAJOL_RESULT=')[-1].splitlines()[0]
                plan=json.loads(output).split('</think>')[-1].strip()
                if not 0<len(plan)<=3000 or '<think>' in plan: raise ValueError()
                self.send_response(200);self.end_headers()
                self.wfile.write(json.dumps({'answer':plan}).encode())
            except Exception:
                self.send_error(503)
    HTTPServer(('',8000),Handler).serve_forever()
