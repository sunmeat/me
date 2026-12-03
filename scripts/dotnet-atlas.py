"""Bake the fictional .NET atlas. Run from the repository root with NumPy, SciPy and Pillow."""
from heapq import heappop, heappush
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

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


def rivers(elevation, land, moisture):
    """Fill drainage basins from the coast and route runoff toward the ocean."""
    stride = 6
    h = elevation[::stride, ::stride]
    inland = land[::stride, ::stride]
    rows, cols = h.shape
    parent = np.full(h.size, -1, dtype=np.int32)
    visited = ~inland.copy()
    coast = np.roll(inland, 1, axis=1) | np.roll(inland, -1, axis=1)
    coast[1:] |= inland[:-1]
    coast[:-1] |= inland[1:]
    queue = [(0., int(i)) for i in np.flatnonzero(visited & coast)]
    order = []
    neighbors = [(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
    while queue:
        height, index = heappop(queue)
        y, x = divmod(index, cols)
        for dy, dx in neighbors:
            ny, nx = y+dy, (x+dx) % cols
            if ny < 0 or ny >= rows or visited[ny, nx]:
                continue
            visited[ny, nx] = True
            target = ny*cols+nx
            parent[target] = index
            order.append(target)
            heappush(queue, (max(height, h[ny, nx]), target))
    flow = ((.22+moisture[::stride, ::stride]) * inland).ravel()
    for index in reversed(order):
        flow[parent[index]] += flow[index]
    channels = Image.new("L", (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(channels)
    tributary = np.full(h.size, -1, dtype=np.int32)
    for index in order:
        target = parent[index]
        upstream = tributary[target]
        if upstream < 0 or flow[upstream] < flow[index]:
            tributary[target] = index

    def offset(start, end):
        y, x = divmod(int(start), cols)
        ny, nx = divmod(int(end), cols)
        return ((nx-x+1) % cols)-1, ny-y

    for index in order:
        runoff = flow[index]
        if runoff < 8:
            continue
        target = parent[index]
        y, x = divmod(index, cols)
        dx, dy = offset(index, target)
        previous, following = tributary[index], parent[target]
        ax, ay = offset(previous, index) if previous >= 0 else (dx, dy)
        bx, by = offset(target, following) if following >= 0 else (dx, dy)
        # Interpolate the channel through junctions and bend its banks between grid samples.
        bend = .15*np.sin(index*.388)+.16*np.sin(x*.14+y*.21)
        points = []
        for t in (0, .25, .5, .75, 1):
            along = t*t*(3-2*t)
            outgoing = .75*t*(1-t)**2
            incoming = -.75*t*t*(1-t)
            meander = bend*np.sin(np.pi*t)**2
            px = x+dx*along+(ax+dx)*outgoing+(bx+dx)*incoming-dy*meander
            py = y+dy*along+(ay+dy)*outgoing+(by+dy)*incoming+dx*meander
            points.append((px*stride,py*stride))
        width = int(np.clip(np.log2(runoff/7)*.49+1, 1, 7))
        draw.line(points,fill=245,width=width,joint="curve")
        if x<=1 or x>=cols-2:
            direction = WIDTH if x<=1 else -WIDTH
            draw.line([(px+direction,py) for px,py in points],fill=245,width=width,joint="curve")
    return gaussian_filter(np.asarray(channels, np.float32)/255, .65, mode=("nearest","wrap"))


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
    faults = 2*noise(warp_x,warp_y,18)-1
    ridge = (1-np.abs(faults+(high-.5)*.14))**5
    range_mask = clamp((noise(U,V,12)-.24)*2.4) * clamp(mass*6)
    mountains = ridge * range_mask * (.59+.41*medium)
    elevation = clamp(mass)*.42 + mountains*.64 + .064*high + .023*fine + .012*grain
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
    painted(colors,[125,108,91],land*clamp((elevation-.23)*3.5))
    ice = clamp((latitude + (high-.5)*.09 + (low-.5)*.14-.89)*16)
    snow = clamp((.24-temperature+(high-.5)*.17)*6) * land
    painted(colors,[214,227,229],np.maximum(ice,snow))
    river = rivers(elevation, land, moist)*land*(1-ice)
    valley = gaussian_filter(river, 3, mode=("nearest","wrap"))
    lake = land*clamp((-.045+(noise(warp_x,warp_y,43)-.5)*.17)*19)*clamp((.135-elevation)*8)
    painted(colors,[35,70,40],valley*.95)
    painted(colors,[22,83,110],np.maximum(river*.96,lake))
    colors *= (.86 + grain*.23 + (fine-.5)*.15)[..., None]
    height = clamp((elevation-.075)*clamp(mass*15) - valley*.19)
    height = gaussian_filter(height, .8, mode=("nearest","wrap"))
    # A lossless 12-bit height in R and G keeps the displaced mesh free of terraces.
    water = np.maximum((~land)*(1-ice),np.maximum(river,lake))
    for size, w, h in [("4k",WIDTH,HEIGHT),("2k",WIDTH//2,HEIGHT//2)]:
        resized_height = height if size == "4k" else zoom_height(height, w, h)
        height_map = np.minimum(65520, np.uint32(resized_height*65535+8)) & 0xfff0
        water_map = Image.fromarray(np.uint8(water*255)).resize((w,h),Image.Resampling.LANCZOS)
        detail = np.stack([height_map>>8,height_map&255,np.asarray(water_map)],axis=-1)
        Image.fromarray(np.uint8(detail)).save(OUTPUT / f"relief-{size}.webp",lossless=True,method=5)
    save(colors,"surface",90)


def zoom_height(height, width, height_px):
    return clamp(np.asarray(Image.fromarray(height).resize((width,height_px),Image.Resampling.LANCZOS)))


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
    storm = np.zeros_like(U)
    for cx,cy in [(.48,.29),(.73,.63),(.16,.59),(.93,.32),(.58,.67)]:
        d = np.hypot(wrapped_distance(U,cx)*2,V-cy)
        storm = np.maximum(storm,np.exp(-(d/.037)**2))
    cover = clamp((density-.46)*3.9+storm*.47)
    towers = clamp(.43*medium+.37*small+.20*fine+storm*.43)
    cirrus = clamp((.61*medium+.27*fine+.12*dust-.47)*3)*clamp(cover+.12)
    save(255*np.stack([cover,towers,cirrus],axis=-1),"clouds",89)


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
    if not (OUTPUT / "nebula.webp").exists():
        nebula()
