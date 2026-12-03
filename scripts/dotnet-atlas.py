"""Bake the fictional .NET atlas. Run from the repository root with NumPy, SciPy and Pillow."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom

OUTPUT = Path("public/dotnet-universe")
OUTPUT.mkdir(exist_ok=True)
WIDTH, HEIGHT = 4096, 2048
U, V = np.meshgrid(np.arange(WIDTH, dtype=np.float32) / WIDTH,
                   np.arange(HEIGHT, dtype=np.float32) / HEIGHT)
RNG = np.random.default_rng(11429)


def noise(x, y, size, ratio=2):
    grid = RNG.random((size, size * ratio), dtype=np.float32)
    return map_coordinates(grid, [y * size, x * size * ratio],
                           order=3, mode="grid-wrap", output=np.float32)


def wrapped_distance(x, centre):
    return (x - centre + .5) % 1 - .5


def clamp(x):
    return np.clip(x, 0, 1)


def painted(dst, color, weight):
    dst *= 1 - weight[..., None]
    dst += np.asarray(color, dtype=np.float32) * weight[..., None]


def save(data, name, quality):
    image = Image.fromarray(np.uint8(np.clip(data, 0, 255)))
    image.resize((WIDTH//2, HEIGHT//2), Image.Resampling.LANCZOS).save(
        OUTPUT / f"{name}-2k.webp", quality=quality, method=5)
    image.save(OUTPUT / f"{name}-4k.webp", quality=quality, method=5)


def atlas():
    # Broad tectonic provinces with domain-warped, multiscale shorelines.
    warp_x = U + (noise(U,V,8)-.5)*.074 + (noise(U,V,21)-.5)*.026
    warp_y = V + (noise(U,V,7)-.5)*.13 + (noise(U,V,20)-.5)*.044
    shelves = np.zeros_like(U)
    for x,y,rx,ry,angle in [
        (.435,.34,.123,.20,.7), (.548,.405,.086,.17,-.75), (.625,.57,.115,.185,.6),
        (.432,.665,.089,.165,-.4), (.235,.62,.071,.18,.5), (.14,.35,.107,.18,-.6),
        (.87,.33,.11,.20,.45), (.89,.68,.10,.15,-.6), (.02,.59,.062,.13,-.8),
        (.675,.295,.062,.125,-.6), (.288,.23,.059,.09,.3), (.761,.72,.063,.11,.75),
    ]:
        dx, dy = wrapped_distance(warp_x,x)*np.cos((y-.5)*np.pi), (warp_y-y)/2
        s,c = np.sin(angle),np.cos(angle)
        d = ((dx*c-dy*s)/rx)**2 + ((dx*s+dy*c)/(ry/2))**2
        shelves = np.maximum(shelves,np.exp(-1.65*d))
    low = noise(U,V,13)
    medium = noise(U,V,31)
    high = noise(U,V,86)
    fine = noise(U,V,198)
    grain = noise(U,V,606)
    mass = shelves - .46 + .47*(low-.5) + .24*(medium-.5) + .13*(high-.5) + .071*(fine-.5) + .017*(grain-.5)
    land = mass > 0
    ridge = (1-np.abs(2*noise(warp_x,warp_y,24)-1))**4
    mountains = ridge * clamp((noise(U,V,16)-.32)*2.2) * clamp(mass*4.5)
    elevation = clamp(mass)*.38 + mountains*.54 + .072*high + .035*fine + .023*grain
    moist = clamp(.63*noise(warp_x,warp_y,13)+.37*medium-(np.exp(-((np.abs(V-.5)-.165)/.067)**2)*.22))
    latitude = np.abs(V-.5)*2
    temperature = 1-latitude-.82*elevation + (low-.5)*.15
    colors = np.empty((*U.shape,3), dtype=np.float32)
    ocean_depth = clamp(-mass*2.4)
    colors[:] = [13,66,99]
    painted(colors,[5,24,60],ocean_depth*.88)
    painted(colors,[31,145,153],np.exp(-np.abs(mass+.017)*22)*.82)
    painted(colors,[81,104,57],land)
    painted(colors,[34,71,45],land*clamp((moist-.39)*3.5))
    painted(colors,[171,134,83],land*clamp((.49-moist)*4)*clamp((temperature-.31)*4))
    painted(colors,[97,84,72],land*clamp((elevation-.25)*3.9))
    ice = clamp((latitude + (high-.5)*.09 + (low-.5)*.14-.89)*16)
    snow = clamp((.205-temperature)*8) * land
    painted(colors,[214,227,229],np.maximum(ice,snow))
    # Trace drainage on the reduced elevation grid, then blend the channels into the atlas.
    h = elevation[::8,::8].copy()
    h[~land[::8,::8]] = -1
    flow = np.zeros_like(h)
    yy,xx = np.indices(h.shape)
    yy2,xx2 = yy.copy(),xx.copy()
    best = h.copy()
    for dy,dx in [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]:
        y,x = np.clip(yy+dy,0,h.shape[0]-1),(xx+dx)%h.shape[1]
        lower = h[y,x] < best
        yy2[lower],xx2[lower],best[lower] = y[lower],x[lower],h[y[lower],x[lower]]
    runoff = (h > 0)*(.15+moist[::8,::8])
    for _ in range(26):
        flow.fill(0)
        np.add.at(flow, (yy2,xx2), runoff)
        runoff = flow*.91 + (h > 0)*(.15+moist[::8,::8])
    river = zoom(clamp((runoff-2.15)*.26),8,order=1)
    lake = land*clamp((-.038+(noise(warp_x,warp_y,43)-.5)*.18)*18)*clamp((.15-elevation)*7)
    painted(colors,[29,92,111],land*np.maximum(river*.6,lake))
    colors *= (.88 + grain*.19 + (fine-.5)*.12)[..., None]
    height = (land*elevation + np.maximum(mass,0)*.28).astype(np.float32)
    dy, dx = np.gradient(gaussian_filter(height, .75, mode=("nearest","wrap")))
    # Derivatives encoded in RG, settlement intensity in B. The shader uses a tangent basis.
    detail = np.empty_like(colors)
    detail[...,0] = 127.5-clamp_signed(dx*27)*127
    detail[...,1] = 127.5+clamp_signed(dy*23)*127
    city = noise(U,V,520)
    districts = clamp((noise(U,V,95)-.49)*3.8)
    detail[...,2] = 255*land*clamp((city-.70)*5)*districts*clamp((.38-elevation)*5)*clamp((temperature-.17)*4)
    save(colors,"surface",86)
    save(detail,"relief",91)


def clamp_signed(x):
    return np.clip(x,-1,1)


def cloud_deck():
    x,y = U.copy(), V.copy()
    for cx,cy,radius in [(.48,.29,.09),(.73,.63,.083),(.16,.59,.10),(.93,.32,.083),(.58,.67,.068)]:
        dx,dy = wrapped_distance(x,cx)*2,y-cy
        dist = np.hypot(dx,dy)
        angle = np.arctan2(dy,dx) + 4.4*np.exp(-dist/radius)
        x,y = x + (dist*np.cos(angle)-dx)*.5, y+dist*np.sin(angle)-dy
    x += (noise(x,y,13)-.5)*.055
    y += (noise(x,y,14)-.5)*.072
    large = noise(x,y*1.5,10)
    medium = noise(x,y*1.7,25)
    small = noise(x,y,61)
    fine = noise(x,y,154)
    dust = noise(x,y,340)
    latitude = np.abs(V-.5)*2
    density = (.46*large + .25*medium + .16*small + .09*fine + .04*dust
               + .04*np.sin(y*48) - .06*latitude**3)
    save(255*clamp((density-.43)*3.4),"clouds",87)


def nebula():
    x,y = np.meshgrid(np.arange(768,dtype=np.float32)/768,
                      np.arange(768,dtype=np.float32)/768)
    broad = noise(x,y,6,1)*.64 + noise(x,y,13,1)*.26 + noise(x,y,31,1)*.10
    strand = noise(x+broad*.16,y-broad*.13,11,1)*.62 + noise(x,y,29,1)*.25 + noise(x,y,71,1)*.13
    dust = noise(x,y,9,1)*.6 + noise(x,y,37,1)*.4
    rgb = np.uint8(255*clamp(np.stack([broad,strand,dust],axis=-1)))
    Image.fromarray(rgb).save(OUTPUT / "nebula.webp",quality=88,method=5)


if __name__ == "__main__":
    atlas()
    cloud_deck()
    nebula()
