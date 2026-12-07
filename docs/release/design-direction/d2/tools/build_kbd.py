from d2lib import *
def kbd(w,h):
    kh=300 if w==390 else 216
    b=header('Add a note',logo=False).replace('<span class="d2-section">Add a note</span>','<span class="d2-section">Field note</span>')
    b+='<div class="d2-abs" style="left:16px;right:16px;top:64px"><p class="d2-label">Note for Dandelion</p><div class="d2-plate" style="margin-top:8px;background:#fff;color:#2a1450;min-height:96px;font:500 16px/1.4 Outfit">Found near the fence, three blooms|</div><p class="d2-cap" style="margin-top:8px">Your note stays on this device unless you are signed in.</p></div>'
    b+='<div class="d2-actions" style="bottom:%dpx"><a class="d2-btn d2-btn--primary d2-notch">Save note</a></div>'%kh
    b+='<div class="d2-kbd" style="height:%dpx;padding-top:%dpx">system keyboard (%dpx) - nav hidden while it is open</div>'%(kh,kh//2-10,kh)
    return b
def build():
    out=[]
    for w,h,s in ((390,844,''),(320,568,'-320')):
        n='keyboard-open'+s; write(n,page(kbd(w,h),title=n,safe=0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
