import re, subprocess, sys
src = sys.argv[1]
noise = sys.argv[2] if len(sys.argv) > 2 else '-40dB'
dur = sys.argv[3] if len(sys.argv) > 3 else '0.2'
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', f'silencedetect=noise={noise}:d={dur}', '-f', 'null', '-'], capture_output=True, text=True)
starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', r.stderr)]
ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', r.stderr)]
print('speech starts at', ends[0] if starts and starts[0] < 0.05 else 0.0)
for s, e in zip(starts, ends):
    print(f'pause {s:6.2f} -> {e:6.2f}  ({e - s:.2f}s)')
if len(starts) > len(ends):
    print('trailing silence from', starts[-1])
