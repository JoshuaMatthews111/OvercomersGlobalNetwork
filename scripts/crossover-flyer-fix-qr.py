import sys
from PIL import Image
src,qrp,out=sys.argv[1:4]
im=Image.open(src).convert('RGB'); qr=Image.open(qrp).convert('RGB')
# find the white box: near-white pixels in the left column region
RX,RY=95,860
reg=im.crop((RX,RY,320,1060)).convert('L'); px=reg.load(); W,H=reg.size
rows=[sum(1 for x in range(W) if px[x,y]>225) for y in range(H)]
cols=[sum(1 for y in range(H) if px[x,y]>225) for x in range(W)]
ys=[y for y,c in enumerate(rows) if c>W*0.55]; xs=[x for x,c in enumerate(cols) if c>H*0.55]
x0,x1,y0,y1=min(xs)+RX,max(xs)+RX,min(ys)+RY,max(ys)+RY
side=min(x1-x0,y1-y0); pad=int(side*0.06)
box=(x0+pad,y0+pad,x0+side-pad,y0+side-pad)
# clean the white box then paste the real QR
im.paste((255,255,255),(x0,y0,x0+side,y0+side))
im.paste(qr.resize((box[2]-box[0],box[3]-box[1]),Image.NEAREST),(box[0],box[1]))
im.save(out,quality=95); print(out,'box',x0,y0,side)
