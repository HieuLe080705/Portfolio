# builds, serves on :4173 for the length of the check, shoots desktop + mobile in parallel
S="$1"; shift; mkdir -p "$S/s"; npm run build 2>&1 | grep -iE "error|built"
npx vite preview --port 4173 --strictPort >/dev/null 2>&1 & P=$!
sleep 1.5
timeout 100 python tools/shoot.py "$S/s" desktop $@ > "$S/d.txt" 2>&1 & A=$!
timeout 100 python tools/shoot.py "$S/s" mobile $@ > "$S/m.txt" 2>&1 & B=$!
wait $A $B; cat "$S/d.txt" "$S/m.txt"
python - "$S" $@ <<'P'
import sys
from PIL import Image
S=sys.argv[1]; k=[a.replace(':','_') for a in sys.argv[2:]]
for kind,w,h,c in(('desktop',960,540,2),('mobile',312,675,5)):
    o=Image.new('RGB',(w*c,h*-(-len(k)//c)))
    for i,n in enumerate(k):
        try:o.paste(Image.open(f'{S}/s/{kind}_{n}.png').convert('RGB').resize((w,h)),(i%c*w,i//c*h))
        except Exception as e:print(e)
    o.save(f'{S}/{kind}.jpg',quality=88)
P
kill $P; for p in $(netstat -ano | grep ':4173 .*LISTENING' | awk '{print $5}' | sort -u); do taskkill //F //PID $p >/dev/null 2>&1; done
