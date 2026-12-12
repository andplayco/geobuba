from PIL import Image, ImageDraw, ImageFilter
import numpy as np, random
from scipy import ndimage
S=1024
# background: deep night-blue to blue with stars/snow
y,x=np.mgrid[0:S,0:S]; t=(y/S)[...,None]
bg=(np.array([18,52,110])*(1-t)+np.array([10,30,70])*t)
im=Image.fromarray(bg.astype(np.uint8)).convert('RGBA')
g=Image.open('globe.png').convert('RGBA')
g=g.crop((60,60,1940,1940))  # globe + glow
gs=int(S*1.02); g=g.resize((gs,gs),Image.LANCZOS)
im.alpha_composite(g,((S-gs)//2,int(-S*0.02)))
dr=ImageDraw.Draw(im); random.seed(5)
for _ in range(30):
    px,py=random.uniform(10,S-10),random.uniform(10,S-10); s=random.uniform(4,9)
    dr.ellipse((px-s,py-s,px+s,py+s),fill=(255,255,255,200))
pen=Image.open('pen_clean.png'); pen=pen.crop(pen.getbbox())
sc=(S*0.66)/max(pen.size); pen=pen.resize((int(pen.width*sc),int(pen.height*sc)),Image.LANCZOS)
pa=pen.getchannel('A').filter(ImageFilter.MaxFilter(3)); pen.putalpha(pa)
pad=40
m=np.zeros((pen.height+2*pad,pen.width+2*pad),bool); m[pad:-pad,pad:-pad]=np.asarray(pa)>60
m=ndimage.binary_closing(np.pad(m,30),structure=np.ones((3,3)),iterations=20)[30:-30,30:-30]
m=ndimage.binary_fill_holes(m); m=ndimage.binary_dilation(m,iterations=13)
outline=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
ox=(S-outline.width)//2; oy=S-outline.height+10
sh=Image.new('RGBA',outline.size,(0,10,40,0)); sh.putalpha(outline.point(lambda v:int(v*0.6)).filter(ImageFilter.GaussianBlur(18)))
im.alpha_composite(sh,(ox+6,oy+10))
w=Image.new('RGBA',outline.size,(255,252,244,255)); w.putalpha(outline); im.alpha_composite(w,(ox,oy))
im.alpha_composite(pen,(ox+pad,oy+pad))
im.convert('RGB').save('A.png')
