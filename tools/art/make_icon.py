from PIL import Image, ImageDraw, ImageFilter
import numpy as np, random
from scipy import ndimage
pen=Image.open('pen_clean.png'); pen=pen.crop(pen.getbbox())
S=1024
y,x=np.mgrid[0:S,0:S]
t=(y/S)[...,None]
top=np.array([150,225,255]); bot=np.array([40,110,215])
bgarr=(top*(1-t)+bot*t)
r=np.sqrt((x-S/2)**2+(y-S*0.42)**2)/(S*0.75); glow=np.clip(1-r,0,1)[...,None]
bgarr=bgarr*(1-0.35*glow)+np.array([255,255,255])*0.35*glow
im=Image.fromarray(bgarr.astype(np.uint8)).convert('RGBA')
dr=ImageDraw.Draw(im)
dr.ellipse((-200,int(S*0.83),S+200,int(S*1.35)),fill=(245,250,255,255))
random.seed(11)
for _ in range(40):
    px,py=random.uniform(15,S-15),random.uniform(15,S*0.8); s=random.uniform(5,12)
    dr.ellipse((px-s,py-s,px+s,py+s),fill=(255,255,255,220))
sc=(S*0.84)/max(pen.size); pen=pen.resize((int(pen.width*sc),int(pen.height*sc)),Image.LANCZOS)
pa=pen.getchannel('A').filter(ImageFilter.MaxFilter(3)); pen.putalpha(pa)
pad=50
m=np.zeros((pen.height+2*pad,pen.width+2*pad),bool); m[pad:-pad,pad:-pad]=np.asarray(pa)>60
lab,n=ndimage.label(ndimage.binary_dilation(m,iterations=8)); sz=ndimage.sum(m,lab,range(1,n+1))
m=m & np.isin(lab,[i+1 for i,s in enumerate(sz) if s>400])
m=ndimage.binary_closing(np.pad(m,30),structure=np.ones((3,3)),iterations=25)[30:-30,30:-30]
m=ndimage.binary_fill_holes(m)
m=ndimage.binary_dilation(m,iterations=16)
outline=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
ox=(S-outline.width)//2; oy=int(S*0.52)-outline.height//2
shadow=Image.new('RGBA',outline.size,(10,30,80,0)); shadow.putalpha(outline.point(lambda v:int(v*0.45)).filter(ImageFilter.GaussianBlur(16)))
im.alpha_composite(shadow,(ox+8,oy+18))
white=Image.new('RGBA',outline.size,(255,252,244,255)); white.putalpha(outline); im.alpha_composite(white,(ox,oy))
im.alpha_composite(pen,(ox+pad,oy+pad))
im=im.convert('RGB')
out='/home/claude/geobuba/'
for nme,s in (('icon-512.png',512),('apple-touch-icon.png',180),('icon-192.png',192),('favicon.png',64)): im.resize((s,s),Image.LANCZOS).save(out+nme)
mk=Image.new('L',(512,512),0); ImageDraw.Draw(mk).rounded_rectangle((0,0,511,511),radius=115,fill=255)
p=Image.new('RGB',(760,560),(30,30,30)); p.paste(im.resize((512,512),Image.LANCZOS),(24,24),mk)
sm=im.resize((120,120),Image.LANCZOS); m2=Image.new('L',(120,120),0); ImageDraw.Draw(m2).rounded_rectangle((0,0,119,119),radius=27,fill=255); p.paste(sm,(600,60),m2)
p.save('/tmp/icon/preview4.png')
