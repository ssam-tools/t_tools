# make_kits.js 가 만든 폴더들을 ZIP 으로 묶습니다: python3 zip_kits.py 입력폴더 출력폴더
import sys, os, zipfile
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for d in sorted(os.listdir(src)):
    with zipfile.ZipFile(os.path.join(out, d + '.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(os.listdir(os.path.join(src, d))): z.write(os.path.join(src, d, f), d + '/' + f)
