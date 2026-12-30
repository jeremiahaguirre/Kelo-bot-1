from PIL import Image,ImageDraw,ImageFont,ImageOps
S=__import__('os').environ['TMPDIR']+'/';w,h=1000,667;f=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
d0=Image.open(S+'a401.jpg').convert('RGB').crop((420,215,1860,1215));im=[(d0,'The drawing A-401')]
im+=[(Image.open(f'{S}{k}/draw-{t}.jpg').convert('RGB'),n) for k,t,n in (('pC',13,'The game, cut open like the drawing'),('pF',13,'Day'),('pF',17.3,'Evening'),('pF',21,'Night'),('pC',21,'Night, cut open'))]
s=Image.new('RGB',(2*w+20,3*(h+44)),'white');d=ImageDraw.Draw(s)
for i,(m,t) in enumerate(im): x,y=i%2*(w+20),i//2*(h+44);d.text((x+8,y+8),t,fill='black',font=f(24));s.paste(m.resize((w,h)),(x,y+42))
s.save('/home/user/Kelo-bot-1/.claude/handoffs/la-penthouse/shell-sheet.jpg',quality=87)
