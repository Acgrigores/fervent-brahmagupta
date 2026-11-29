import os
import math
from PIL import Image, ImageDraw, ImageFilter

CROPS_DIR = r"c:\Users\acgri\Documents\antigravity\fervent-brahmagupta\public\assets\crops"
PATHS_DIR = r"c:\Users\acgri\Documents\antigravity\fervent-brahmagupta\public\assets\paths"
SPRITES_DIR = r"c:\Users\acgri\Documents\antigravity\fervent-brahmagupta\public\assets\sprites"
PUBLIC_DIR = r"c:\Users\acgri\Documents\antigravity\fervent-brahmagupta\public\assets"

os.makedirs(CROPS_DIR, exist_ok=True)
os.makedirs(PATHS_DIR, exist_ok=True)
os.makedirs(SPRITES_DIR, exist_ok=True)

# -------------------------------------------------------------------------
# 1. PRODUCE COFFEE BEANS (128x128)
# -------------------------------------------------------------------------
def create_produce_coffee():
    size = (256, 256)
    img = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    leaf_color = (34, 120, 50, 255)
    leaf_dark = (20, 80, 30, 255)
    leaf_vein = (80, 180, 90, 255)

    draw.polygon([(80, 140), (20, 80), (60, 40), (120, 90)], fill=leaf_color)
    draw.line([(20, 80), (110, 110)], fill=leaf_vein, width=4)
    draw.polygon([(160, 130), (230, 70), (220, 30), (140, 80)], fill=leaf_dark)
    draw.line([(230, 70), (150, 100)], fill=leaf_vein, width=4)

    draw.ellipse([30, 120, 75, 165], fill=(210, 30, 40, 255))
    draw.ellipse([40, 125, 55, 140], fill=(255, 120, 130, 200))
    draw.ellipse([180, 110, 225, 155], fill=(190, 20, 30, 255))
    draw.ellipse([190, 115, 205, 130], fill=(255, 120, 130, 200))

    def draw_bean(cx, cy, rx, ry, angle, color_main, color_hi, color_crease):
        bean = Image.new("RGBA", (140, 140), (0, 0, 0, 0))
        bdraw = ImageDraw.Draw(bean)
        bdraw.ellipse([70 - rx, 70 - ry, 70 + rx, 70 + ry], fill=color_main)
        bdraw.ellipse([70 - rx + 4, 70 - ry + 4, 70 + rx - 8, 70 + ry - 14], fill=color_hi)
        bdraw.ellipse([70 - rx + 6, 70 - ry + 6, 70 + rx - 2, 70 + ry - 4], fill=color_main)
        bdraw.line([(70, 70 - ry + 6), (70 - 4, 70), (70 + 4, 70 + 10), (70, 70 + ry - 6)], fill=color_crease, width=5)
        bean = bean.rotate(angle, resample=Image.Resampling.BICUBIC)
        img.alpha_composite(bean, (cx - 70, cy - 70))

    draw_bean(100, 170, 38, 52, 25, (85, 42, 20, 255), (145, 80, 45, 255), (35, 15, 8, 255))
    draw_bean(160, 165, 36, 50, -35, (75, 36, 18, 255), (135, 75, 40, 255), (30, 12, 6, 255))
    draw_bean(130, 130, 35, 48, 5, (95, 48, 24, 255), (160, 95, 55, 255), (40, 18, 10, 255))

    img = img.resize((128, 128), Image.Resampling.LANCZOS)
    out_path = os.path.join(CROPS_DIR, "produce_coffee.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

# -------------------------------------------------------------------------
# 2. PRODUCE BREAD & COFFEE CUP (128x128)
# -------------------------------------------------------------------------
def create_produce_bread():
    img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([40, 180, 216, 220], fill=(0, 0, 0, 70))
    draw.ellipse([50, 80, 206, 190], fill=(180, 100, 40, 255))
    draw.ellipse([55, 85, 201, 175], fill=(215, 140, 60, 255))
    draw.ellipse([65, 95, 191, 155], fill=(240, 175, 90, 255))
    cuts = [(85, 110, 105, 160), (120, 105, 138, 165), (155, 110, 170, 160)]
    for x1, y1, x2, y2 in cuts:
        draw.line([(x1, y1), (x2, y2)], fill=(255, 240, 210, 230), width=8)
        draw.line([(x1+2, y1+2), (x2-2, y2-2)], fill=(150, 70, 20, 255), width=4)

    img = img.resize((128, 128), Image.Resampling.LANCZOS)
    out_path = os.path.join(CROPS_DIR, "produce_bread.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_produce_coffee_cup():
    img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([40, 170, 216, 215], fill=(220, 215, 205, 255))
    draw.ellipse([55, 175, 201, 205], fill=(245, 240, 230, 255))
    draw.polygon([(70, 100), (186, 100), (166, 185), (90, 185)], fill=(240, 235, 225, 255))
    draw.rectangle([70, 95, 186, 115], fill=(250, 245, 238, 255))
    draw.arc([160, 110, 215, 165], -90, 90, fill=(230, 225, 215, 255), width=14)
    draw.ellipse([76, 96, 180, 120], fill=(80, 40, 20, 255))
    draw.ellipse([88, 100, 168, 116], fill=(160, 110, 70, 255))
    draw.polygon([(128, 113), (120, 104), (128, 106), (136, 104)], fill=(255, 250, 240, 255))
    draw.arc([100, 40, 125, 90], 90, 270, fill=(255, 255, 255, 160), width=5)
    draw.arc([130, 30, 155, 80], -90, 90, fill=(255, 255, 255, 160), width=5)

    img = img.resize((128, 128), Image.Resampling.LANCZOS)
    out_path = os.path.join(CROPS_DIR, "produce_coffee_cup.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

# -------------------------------------------------------------------------
# 3. TOWN COBBLESTONE PATH & LUSH GREEN PARK GROUND
# -------------------------------------------------------------------------
def create_town_path():
    img = Image.new("RGBA", (128, 128), (145, 138, 130, 255))
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, 128, 128], fill=(108, 100, 90, 255))
    stones = [
        (4, 4, 38, 28, (175, 166, 154, 255)),
        (44, 4, 82, 28, (164, 154, 142, 255)),
        (88, 4, 124, 28, (182, 174, 162, 255)),
        (4, 34, 22, 58, (158, 148, 138, 255)),
        (28, 34, 70, 58, (178, 170, 158, 255)),
        (76, 34, 114, 58, (168, 158, 148, 255)),
        (120, 34, 124, 58, (158, 148, 138, 255)),
        (4, 64, 42, 90, (182, 172, 160, 255)),
        (48, 64, 86, 90, (162, 154, 144, 255)),
        (92, 64, 124, 90, (172, 162, 152, 255)),
        (4, 96, 26, 124, (168, 158, 148, 255)),
        (32, 96, 74, 124, (186, 176, 166, 255)),
        (80, 96, 118, 124, (158, 150, 140, 255)),
        (124, 96, 124, 124, (168, 158, 148, 255)),
    ]
    for x1, y1, x2, y2, color in stones:
        draw.rounded_rectangle([x1, y1, x2, y2], radius=5, fill=color)
        draw.line([(x1 + 2, y1 + 1), (x2 - 2, y1 + 1)], fill=(215, 206, 195, 180), width=2)
        draw.line([(x1 + 2, y2 - 1), (x2 - 2, y2 - 1)], fill=(80, 72, 64, 180), width=2)

    out_path = os.path.join(PATHS_DIR, "path_town.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_town_ground():
    # Lush grassy meadow lawn with soft clover & wildflowers (much greener, not cobblestone-heavy!)
    img = Image.new("RGBA", (512, 512), (98, 172, 74, 255))
    draw = ImageDraw.Draw(img)

    # Subtle soft grass variation patches
    for y in range(0, 512, 32):
        for x in range(0, 512, 32):
            v = ((x * 19 + y * 31) % 18) - 9
            c = (98 + v, 172 + v, 74 + (v // 2), 255)
            draw.rectangle([x, y, x + 32, y + 32], fill=c)

    # Delicate grass blades & tiny clover tufts
    for i in range(140):
        gx = (i * 73 + 19) % 496 + 8
        gy = (i * 127 + 41) % 496 + 8
        blade_col = (72, 144, 52, 220) if i % 2 == 0 else (120, 194, 90, 220)
        draw.line([(gx, gy), (gx - 3, gy - 7)], fill=blade_col, width=2)
        draw.line([(gx, gy), (gx + 3, gy - 6)], fill=blade_col, width=2)
        if i % 11 == 0:
            # Tiny daisy / buttercup
            fc = (255, 245, 150, 235) if i % 22 == 0 else (255, 255, 255, 235)
            draw.ellipse([gx - 3, gy - 10, gx + 3, gy - 4], fill=fc)

    out_path = os.path.join(PUBLIC_DIR, "town_ground.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

# -------------------------------------------------------------------------
# 4. COMMERCIAL BUILDINGS (North Side of Street)
# -------------------------------------------------------------------------
def draw_striped_awning(draw, x1, y1, x2, y2, color1, color2, stripes=7):
    w = (x2 - x1) / stripes
    for i in range(stripes):
        c = color1 if i % 2 == 0 else color2
        sx1 = x1 + i * w
        sx2 = sx1 + w
        draw.polygon([(sx1, y1), (sx2, y1), (sx2, y2), (sx1, y2)], fill=c)
        draw.pieslice([sx1, y2 - 10, sx2, y2 + 10], 0, 180, fill=c)

def create_bakery_sprite():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([60, 440, 452, 495], fill=(0, 0, 0, 80))

    # Chimney & Smoke
    draw.rectangle([340, 60, 390, 160], fill=(160, 60, 50, 255))
    draw.rectangle([335, 50, 395, 70], fill=(120, 40, 30, 255))
    for cx, cy, r in [(365, 35, 18), (355, 15, 24), (375, -5, 30)]:
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(230, 230, 235, 140))

    # Roof
    draw.polygon([(80, 180), (256, 70), (432, 180)], fill=(185, 75, 55, 255))
    draw.polygon([(95, 175), (256, 80), (417, 175)], fill=(215, 95, 75, 255))
    draw.rectangle([70, 175, 442, 195], fill=(135, 50, 35, 255))

    # Main Building
    draw.rectangle([95, 195, 417, 455], fill=(255, 242, 225, 255))
    draw.rectangle([90, 440, 422, 460], fill=(170, 145, 130, 255))

    # Striped Awning
    draw_striped_awning(draw, 110, 235, 402, 280, (245, 130, 150, 255), (255, 250, 240, 255), stripes=8)

    # Display Window
    draw.rounded_rectangle([125, 295, 260, 425], radius=6, fill=(80, 45, 25, 255))
    draw.rounded_rectangle([130, 300, 255, 420], radius=4, fill=(255, 230, 160, 255))
    draw.line([(130, 340), (255, 340)], fill=(130, 70, 35, 255), width=4)
    draw.line([(130, 380), (255, 380)], fill=(130, 70, 35, 255), width=4)
    draw.ellipse([140, 325, 185, 338], fill=(195, 115, 45, 255))
    draw.ellipse([195, 325, 245, 338], fill=(215, 135, 55, 255))
    draw.ellipse([145, 365, 190, 378], fill=(225, 145, 65, 255))
    draw.ellipse([200, 365, 240, 378], fill=(190, 105, 40, 255))

    # Front Door
    draw.rounded_rectangle([285, 295, 385, 455], radius=6, fill=(110, 55, 25, 255))
    draw.rounded_rectangle([295, 305, 375, 365], radius=4, fill=(230, 245, 255, 220))
    draw.ellipse([365, 390, 375, 400], fill=(245, 210, 80, 255))

    out_path = os.path.join(SPRITES_DIR, "bakery.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_grandma_porch_sprite():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([50, 445, 462, 495], fill=(0, 0, 0, 80))

    # Cottage Roof
    draw.polygon([(70, 190), (256, 75), (442, 190)], fill=(85, 95, 110, 255))
    draw.polygon([(85, 185), (256, 85), (427, 185)], fill=(115, 125, 140, 255))
    draw.rectangle([60, 185, 452, 205], fill=(65, 75, 90, 255))

    # Cottage Body
    draw.rectangle([90, 205, 422, 440], fill=(255, 248, 210, 255))
    for y in range(215, 380, 18):
        draw.line([(90, y), (422, y)], fill=(235, 220, 175, 255), width=2)

    # Windows with flower boxes
    for wx in [120, 330]:
        draw.rectangle([wx, 225, wx + 65, 290], fill=(230, 245, 255, 255))
        draw.rectangle([wx - 4, 221, wx + 69, 294], outline=(255, 255, 255, 255), width=4)
        draw.line([(wx + 32, 225), (wx + 32, 290)], fill=(255, 255, 255, 255), width=3)
        draw.rectangle([wx - 6, 288, wx + 71, 305], fill=(130, 75, 40, 255))
        for fx in range(wx, wx + 65, 12):
            draw.ellipse([fx, 280, fx + 10, 292], fill=(240, 70, 130, 255))

    # Porch Deck & Roof
    draw.rectangle([65, 305, 447, 325], fill=(255, 255, 255, 255))
    draw.rectangle([75, 400, 437, 455], fill=(185, 145, 110, 255))

    for px in [80, 165, 345, 430]:
        draw.rectangle([px, 325, px + 12, 435], fill=(255, 255, 255, 255))
    draw.line([(80, 380), (165, 380)], fill=(255, 255, 255, 255), width=6)
    draw.line([(345, 380), (430, 380)], fill=(255, 255, 255, 255), width=6)
    for rx in list(range(95, 165, 14)) + list(range(360, 430, 14)):
        draw.line([(rx, 380), (rx, 425)], fill=(255, 255, 255, 255), width=4)

    for hx in [120, 390]:
        draw.line([(hx, 325), (hx, 345)], fill=(60, 60, 60, 255), width=2)
        draw.ellipse([hx - 12, 345, hx + 12, 365], fill=(230, 90, 50, 255))
        draw.ellipse([hx - 16, 335, hx + 16, 355], fill=(40, 140, 60, 255))

    # Front Door
    draw.rounded_rectangle([220, 320, 295, 435], radius=6, fill=(160, 65, 40, 255))
    draw.ellipse([280, 380, 288, 388], fill=(245, 215, 80, 255))

    out_path = os.path.join(SPRITES_DIR, "grandma_porch.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_grocer_sprite():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([60, 440, 452, 495], fill=(0, 0, 0, 80))

    draw.polygon([(75, 175), (256, 70), (437, 175)], fill=(25, 115, 65, 255))
    draw.polygon([(90, 170), (256, 80), (422, 170)], fill=(40, 150, 85, 255))
    draw.rectangle([65, 170, 447, 190], fill=(20, 90, 50, 255))

    draw.rectangle([95, 190, 417, 455], fill=(250, 248, 240, 255))
    draw.rectangle([90, 440, 422, 460], fill=(160, 145, 135, 255))

    draw_striped_awning(draw, 110, 225, 402, 275, (34, 160, 75, 255), (255, 255, 255, 255), stripes=8)

    draw.rounded_rectangle([120, 290, 255, 410], radius=6, fill=(80, 110, 90, 255))
    draw.rounded_rectangle([125, 295, 250, 405], radius=4, fill=(225, 245, 235, 255))

    draw.rounded_rectangle([285, 290, 385, 455], radius=6, fill=(45, 110, 70, 255))
    draw.rounded_rectangle([295, 300, 375, 360], radius=4, fill=(230, 245, 255, 230))
    draw.ellipse([365, 385, 375, 395], fill=(245, 215, 80, 255))

    crates = [
        (120, 375, 175, 440, (170, 115, 65, 255)),
        (185, 375, 240, 440, (170, 115, 65, 255)),
    ]
    for cx1, cy1, cx2, cy2, ccolor in crates:
        draw.rectangle([cx1, cy1, cx2, cy2], fill=ccolor)
        draw.rectangle([cx1, cy1, cx2, cy2], outline=(110, 65, 30, 255), width=3)
        draw.line([(cx1, cy1 + 18), (cx2, cy1 + 18)], fill=(110, 65, 30, 255), width=2)
        draw.line([(cx1, cy1 + 38), (cx2, cy1 + 38)], fill=(110, 65, 30, 255), width=2)

    draw.ellipse([125, 362, 145, 380], fill=(245, 205, 40, 255))
    draw.ellipse([145, 360, 170, 382], fill=(235, 120, 45, 255))
    draw.ellipse([190, 360, 212, 382], fill=(60, 180, 80, 255))
    draw.ellipse([212, 362, 235, 380], fill=(225, 45, 55, 255))

    out_path = os.path.join(SPRITES_DIR, "grocer.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_diner_sprite():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([60, 440, 452, 495], fill=(0, 0, 0, 80))

    draw.rounded_rectangle([90, 140, 422, 210], radius=16, fill=(210, 45, 45, 255))
    draw.rectangle([90, 185, 422, 215], fill=(235, 235, 240, 255))
    draw.line([(90, 200), (422, 200)], fill=(60, 60, 65, 255), width=3)

    draw.rectangle([95, 215, 417, 455], fill=(65, 180, 190, 255))
    draw.rectangle([90, 435, 422, 460], fill=(215, 220, 225, 255))

    cb_y = 265
    tile_w = 16
    for i, bx in enumerate(range(95, 417, tile_w)):
        c = (245, 245, 250, 255) if i % 2 == 0 else (30, 30, 35, 255)
        draw.rectangle([bx, cb_y, bx + tile_w, cb_y + 16], fill=c)

    draw.rounded_rectangle([120, 300, 255, 405], radius=14, fill=(225, 230, 235, 255))
    draw.rounded_rectangle([126, 306, 249, 399], radius=10, fill=(255, 245, 210, 255))
    draw.arc([140, 330, 180, 370], 180, 360, fill=(210, 50, 50, 255), width=10)
    draw.ellipse([185, 360, 205, 375], fill=(255, 255, 255, 255))

    draw.rounded_rectangle([285, 290, 385, 455], radius=8, fill=(215, 220, 225, 255))
    draw.rounded_rectangle([295, 300, 375, 425], radius=6, fill=(220, 245, 255, 230))
    draw.rectangle([360, 360, 370, 395], fill=(255, 215, 0, 255))

    out_path = os.path.join(SPRITES_DIR, "diner.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_coffee_shop_sprite():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([60, 440, 452, 495], fill=(0, 0, 0, 80))

    draw.polygon([(75, 175), (256, 75), (437, 175)], fill=(55, 40, 35, 255))
    draw.polygon([(90, 170), (256, 85), (422, 170)], fill=(75, 55, 48, 255))
    draw.rectangle([65, 170, 447, 190], fill=(45, 30, 25, 255))

    draw.rectangle([95, 190, 417, 455], fill=(175, 95, 65, 255))
    for by in range(195, 450, 14):
        draw.line([(95, by), (417, by)], fill=(140, 75, 50, 255), width=2)
    draw.rectangle([90, 435, 422, 460], fill=(60, 50, 45, 255))

    draw_striped_awning(draw, 110, 225, 402, 275, (60, 35, 20, 255), (215, 160, 95, 255), stripes=8)

    draw.rounded_rectangle([120, 290, 260, 415], radius=6, fill=(45, 35, 30, 255))
    draw.rounded_rectangle([125, 295, 255, 410], radius=4, fill=(255, 240, 210, 255))
    draw.rectangle([140, 355, 185, 395], fill=(190, 45, 45, 255))
    draw.ellipse([195, 375, 210, 390], fill=(255, 255, 255, 255))
    for lx in [155, 195, 235]:
        draw.line([(lx, 295), (lx, 320)], fill=(50, 40, 35, 255), width=2)
        draw.ellipse([lx - 5, 320, lx + 5, 332], fill=(255, 210, 80, 255))

    draw.rounded_rectangle([285, 290, 385, 455], radius=6, fill=(75, 45, 30, 255))
    draw.rounded_rectangle([295, 300, 375, 375], radius=4, fill=(235, 245, 255, 220))
    draw.ellipse([365, 395, 375, 405], fill=(245, 215, 80, 255))

    out_path = os.path.join(SPRITES_DIR, "coffee_shop.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_farm_supply_sprite():
    img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([60, 440, 452, 495], fill=(0, 0, 0, 80))

    draw.polygon([(70, 180), (256, 65), (442, 180)], fill=(45, 85, 55, 255))
    draw.polygon([(85, 175), (256, 75), (427, 175)], fill=(60, 115, 75, 255))
    draw.rectangle([60, 175, 452, 195], fill=(35, 65, 45, 255))

    draw.rectangle([90, 195, 422, 455], fill=(165, 110, 70, 255))
    for px in range(105, 415, 20):
        draw.line([(px, 195), (px, 455)], fill=(125, 75, 40, 255), width=3)
    draw.rectangle([85, 435, 427, 460], fill=(120, 110, 100, 255))

    draw_striped_awning(draw, 105, 230, 407, 280, (175, 50, 40, 255), (235, 220, 180, 255), stripes=8)

    draw.rounded_rectangle([120, 295, 250, 405], radius=6, fill=(90, 55, 30, 255))
    draw.rounded_rectangle([125, 300, 245, 400], radius=4, fill=(245, 235, 210, 255))
    draw.ellipse([140, 360, 165, 385], fill=(70, 130, 180, 255))
    draw.line([(180, 330), (180, 395)], fill=(130, 80, 40, 255), width=4)

    draw.rounded_rectangle([275, 290, 395, 455], radius=6, fill=(120, 50, 35, 255))
    draw.line([(280, 300), (330, 440)], fill=(85, 35, 20, 255), width=5)
    draw.line([(280, 440), (330, 300)], fill=(85, 35, 20, 255), width=5)
    draw.line([(340, 300), (390, 440)], fill=(85, 35, 20, 255), width=5)
    draw.line([(340, 440), (390, 300)], fill=(85, 35, 20, 255), width=5)

    draw.ellipse([95, 405, 130, 445], fill=(215, 195, 155, 255))
    draw.ellipse([115, 410, 145, 445], fill=(200, 180, 140, 255))

    out_path = os.path.join(SPRITES_DIR, "farm_supply.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

# -------------------------------------------------------------------------
# 5. DECORATIVE NPC BUILDINGS (South Side of Street for Street Symmetry)
# -------------------------------------------------------------------------
def create_npc_buildings():
    configs = [
        # 1. Bookshop / Library (Slate Navy & Warm Brick)
        ("npc_bldg_1.png", (55, 75, 115, 255), (215, 195, 170, 255), (70, 95, 145, 255), (245, 235, 215, 255), "arch"),
        # 2. Boutique / Tailor (Plum & Rose Cream)
        ("npc_bldg_2.png", (125, 65, 105, 255), (250, 230, 238, 255), (185, 95, 145, 255), (255, 250, 245, 255), "awning"),
        # 3. Brownstone Townhouse (Terracotta & Sandstone)
        ("npc_bldg_3.png", (135, 65, 45, 255), (195, 125, 90, 255), (115, 55, 40, 255), (240, 225, 205, 255), "townhouse"),
        # 4. Town Post & Clockhouse (Sage Slate & Cream Stone)
        ("npc_bldg_4.png", (65, 95, 85, 255), (235, 232, 220, 255), (85, 135, 115, 255), (250, 248, 240, 255), "clock"),
        # 5. Conservatory / Florist (Teal Roof & Cream Timber)
        ("npc_bldg_5.png", (45, 105, 110, 255), (242, 248, 238, 255), (65, 155, 150, 255), (255, 255, 255, 255), "awning"),
    ]
    for filename, roof_col, wall_col, accent_col, trim_col, style in configs:
        img = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        draw.ellipse([60, 440, 452, 495], fill=(0, 0, 0, 75))

        # Roof
        draw.polygon([(75, 180), (256, 72), (437, 180)], fill=roof_col)
        draw.rectangle([65, 175, 447, 195], fill=(max(0, roof_col[0]-25), max(0, roof_col[1]-25), max(0, roof_col[2]-25), 255))

        # Body
        draw.rectangle([95, 195, 417, 455], fill=wall_col)
        draw.rectangle([90, 438, 422, 460], fill=(140, 132, 124, 255))

        # Upper Story Windows
        for wx in [135, 230, 325]:
            draw.rounded_rectangle([wx, 210, wx + 52, 265], radius=5, fill=trim_col)
            draw.rounded_rectangle([wx + 5, 215, wx + 47, 260], radius=3, fill=(195, 225, 245, 255))
            draw.line([(wx + 26, 215), (wx + 26, 260)], fill=trim_col, width=3)
            draw.rectangle([wx - 3, 262, wx + 55, 272], fill=(120, 75, 45, 255))
            for fx in range(wx + 2, wx + 48, 12):
                draw.ellipse([fx, 256, fx + 9, 265], fill=(235, 85, 120, 255))

        if style == "clock":
            draw.ellipse([226, 108, 286, 168], fill=trim_col, outline=accent_col, width=5)
            draw.line([(256, 138), (256, 118)], fill=(40, 40, 45, 255), width=4)
            draw.line([(256, 138), (272, 138)], fill=(40, 40, 45, 255), width=3)

        if style == "awning":
            draw_striped_awning(draw, 108, 278, 404, 316, accent_col, trim_col, stripes=8)

        # Lower display window & door
        draw.rounded_rectangle([125, 322, 265, 425], radius=6, fill=accent_col)
        draw.rounded_rectangle([131, 328, 259, 419], radius=4, fill=(255, 242, 200, 255))
        draw.rounded_rectangle([295, 315, 380, 455], radius=6, fill=accent_col)
        draw.rounded_rectangle([305, 325, 370, 385], radius=4, fill=(215, 238, 250, 255))
        draw.ellipse([358, 398, 366, 406], fill=(245, 210, 80, 255))

        out_path = os.path.join(SPRITES_DIR, filename)
        img.save(out_path, "PNG")
        print(f"Generated {out_path}")

# -------------------------------------------------------------------------
# 6. FULL-BODY PEOPLE SPRITES (256x384 -> 128x192 crisp full characters)
# -------------------------------------------------------------------------
def draw_full_person(
    filename,
    skin_color,
    hair_color,
    hair_style,
    hat_type,
    hat_color,
    shirt_color,
    apron_color,
    pants_color,
    shoe_color,
    accessory=None,
    glasses=False,
):
    img = Image.new("RGBA", (256, 384), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Ground shadow
    draw.ellipse([58, 338, 198, 372], fill=(0, 0, 0, 85))

    outline_col = (46, 22, 12, 255)

    # Legs / Pants / Skirt
    if hair_style == "grandma_bun":
        # Long cozy skirt
        draw.polygon([(82, 225), (174, 225), (188, 325), (68, 325)], fill=pants_color, outline=outline_col)
        # Shoes
        draw.rounded_rectangle([78, 322, 118, 352], radius=10, fill=shoe_color, outline=outline_col, width=3)
        draw.rounded_rectangle([138, 322, 178, 352], radius=10, fill=shoe_color, outline=outline_col, width=3)
    else:
        # Left & Right legs
        draw.rounded_rectangle([86, 235, 122, 332], radius=8, fill=pants_color, outline=outline_col, width=3)
        draw.rounded_rectangle([134, 235, 170, 332], radius=8, fill=pants_color, outline=outline_col, width=3)
        # Shoes
        draw.rounded_rectangle([78, 322, 124, 354], radius=10, fill=shoe_color, outline=outline_col, width=3)
        draw.rounded_rectangle([132, 322, 178, 354], radius=10, fill=shoe_color, outline=outline_col, width=3)
        # Shoe highlights
        draw.ellipse([86, 328, 104, 338], fill=(255, 255, 255, 70))
        draw.ellipse([140, 328, 158, 338], fill=(255, 255, 255, 70))

    # Torso / Shirt
    draw.rounded_rectangle([74, 148, 182, 252], radius=18, fill=shirt_color, outline=outline_col, width=3)

    # Arms & Hands
    draw.rounded_rectangle([48, 154, 78, 236], radius=14, fill=shirt_color, outline=outline_col, width=3)
    draw.rounded_rectangle([178, 154, 208, 236], radius=14, fill=shirt_color, outline=outline_col, width=3)
    # Hands
    draw.ellipse([48, 222, 76, 250], fill=skin_color, outline=outline_col, width=3)
    draw.ellipse([180, 222, 208, 250], fill=skin_color, outline=outline_col, width=3)

    # Apron or Overalls
    if apron_color:
        draw.rounded_rectangle([84, 162, 172, 292], radius=10, fill=apron_color, outline=outline_col, width=3)
        # Apron straps
        draw.line([(96, 150), (96, 170)], fill=apron_color, width=8)
        draw.line([(160, 150), (160, 170)], fill=apron_color, width=8)
        # Apron pocket
        draw.rounded_rectangle([102, 225, 154, 258], radius=6, fill=(max(0, apron_color[0]-22), max(0, apron_color[1]-22), max(0, apron_color[2]-22), 255), outline=outline_col, width=2)

    # Collar / Neckerchief
    if accessory == "neckerchief":
        draw.polygon([(105, 148), (151, 148), (128, 178)], fill=(220, 45, 45, 255), outline=outline_col)
    elif accessory == "shawl":
        draw.arc([68, 138, 188, 215], 0, 180, fill=(245, 232, 210, 255), width=16)

    # Neck
    draw.rectangle([114, 130, 142, 156], fill=skin_color, outline=outline_col, width=2)

    # Back Hair
    if hair_style == "ponytail":
        draw.ellipse([155, 75, 198, 130], fill=hair_color, outline=outline_col, width=3)
    elif hair_style == "grandma_bun":
        draw.ellipse([98, 24, 158, 72], fill=hair_color, outline=outline_col, width=3)

    # Head
    draw.ellipse([82, 58, 174, 146], fill=skin_color, outline=outline_col, width=3)
    # Rosy cheeks
    draw.ellipse([92, 106, 108, 118], fill=(245, 130, 130, 140))
    draw.ellipse([148, 106, 164, 118], fill=(245, 130, 130, 140))

    # Eyes
    draw.ellipse([104, 92, 116, 106], fill=(35, 25, 20, 255))
    draw.ellipse([140, 92, 152, 106], fill=(35, 25, 20, 255))
    draw.ellipse([106, 94, 111, 99], fill=(255, 255, 255, 255))
    draw.ellipse([142, 94, 147, 99], fill=(255, 255, 255, 255))

    # Glasses
    if glasses:
        draw.ellipse([98, 86, 122, 110], outline=(215, 175, 65, 255), width=4)
        draw.ellipse([134, 86, 158, 110], outline=(215, 175, 65, 255), width=4)
        draw.line([(122, 98), (134, 98)], fill=(215, 175, 65, 255), width=4)

    # Smile / Mustache
    if accessory == "neckerchief":
        # Cute French baker mustache
        draw.arc([108, 110, 128, 124], 180, 360, fill=hair_color, width=5)
        draw.arc([128, 110, 148, 124], 180, 360, fill=hair_color, width=5)
    draw.arc([114, 112, 142, 130], 0, 180, fill=(145, 60, 50, 255), width=4)

    # Front Hair
    draw.arc([80, 54, 176, 116], 180, 360, fill=hair_color, width=16)

    # Hats
    if hat_type == "toque":
        # Baker's white chef hat
        draw.ellipse([82, 10, 174, 62], fill=(255, 255, 255, 255), outline=outline_col, width=3)
        draw.rectangle([90, 42, 166, 68], fill=(245, 245, 250, 255), outline=outline_col, width=3)
        draw.line([(90, 66), (166, 66)], fill=(210, 210, 220, 255), width=3)
    elif hat_type == "cap":
        draw.pieslice([82, 42, 174, 92], 180, 360, fill=hat_color, outline=outline_col, width=3)
        draw.ellipse([76, 62, 180, 74], fill=hat_color, outline=outline_col, width=3)
    elif hat_type == "diner_cap":
        draw.polygon([(95, 42), (161, 42), (152, 62), (104, 62)], fill=(255, 255, 255, 255), outline=outline_col)
        draw.line([(98, 52), (158, 52)], fill=(220, 45, 55, 255), width=4)

    # Held Item in Hand
    if accessory == "rolling_pin":
        draw.line([(194, 190), (218, 255)], fill=(210, 155, 95, 255), width=10)
    elif accessory == "coffee_mug":
        draw.rounded_rectangle([186, 206, 216, 240], radius=5, fill=(245, 240, 230, 255))
        draw.ellipse([190, 208, 212, 216], fill=(90, 45, 20, 255))
    elif accessory == "spatula":
        draw.line([(194, 185), (194, 235)], fill=(80, 80, 90, 255), width=5)
        draw.rectangle([184, 162, 204, 185], fill=(210, 215, 220, 255))

    img = img.resize((128, 192), Image.Resampling.LANCZOS)
    out_path = os.path.join(SPRITES_DIR, filename)
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_all_people():
    # 1. Grandma Evelyn
    draw_full_person(
        "person_grandma.png",
        skin_color=(248, 214, 188, 255),
        hair_color=(225, 225, 235, 255),
        hair_style="grandma_bun",
        hat_type=None,
        hat_color=None,
        shirt_color=(168, 115, 158, 255),
        apron_color=(250, 245, 238, 255),
        pants_color=(142, 92, 134, 255),
        shoe_color=(95, 55, 40, 255),
        accessory="shawl",
        glasses=True,
    )
    # 2. Baker Pierre
    draw_full_person(
        "person_baker.png",
        skin_color=(250, 212, 182, 255),
        hair_color=(95, 55, 35, 255),
        hair_style="short",
        hat_type="toque",
        hat_color=(255, 255, 255, 255),
        shirt_color=(250, 250, 252, 255),
        apron_color=(240, 232, 215, 255),
        pants_color=(65, 70, 85, 255),
        shoe_color=(55, 35, 25, 255),
        accessory="neckerchief",
    )
    # 3. Barista Maya
    draw_full_person(
        "person_barista.png",
        skin_color=(228, 178, 142, 255),
        hair_color=(55, 32, 22, 255),
        hair_style="ponytail",
        hat_type=None,
        hat_color=None,
        shirt_color=(245, 235, 220, 255),
        apron_color=(85, 48, 28, 255),
        pants_color=(48, 68, 98, 255),
        shoe_color=(145, 75, 45, 255),
        accessory="coffee_mug",
    )
    # 4. Grocer Arthur
    draw_full_person(
        "person_grocer.png",
        skin_color=(242, 198, 165, 255),
        hair_color=(135, 82, 42, 255),
        hair_style="short",
        hat_type="cap",
        hat_color=(115, 85, 55, 255),
        shirt_color=(235, 215, 175, 255),
        apron_color=(34, 138, 68, 255),
        pants_color=(88, 72, 55, 255),
        shoe_color=(72, 45, 28, 255),
    )
    # 5. Diner Chef Rosie
    draw_full_person(
        "person_diner.png",
        skin_color=(248, 208, 182, 255),
        hair_color=(195, 75, 45, 255),
        hair_style="ponytail",
        hat_type="diner_cap",
        hat_color=(255, 255, 255, 255),
        shirt_color=(72, 192, 202, 255),
        apron_color=(245, 245, 250, 255),
        pants_color=(72, 192, 202, 255),
        shoe_color=(215, 45, 55, 255),
        accessory="spatula",
    )
    # 6. Farm Supply Shopkeeper Hank
    draw_full_person(
        "person_supply.png",
        skin_color=(236, 188, 152, 255),
        hair_color=(75, 52, 35, 255),
        hair_style="short",
        hat_type="cap",
        hat_color=(215, 165, 75, 255),
        shirt_color=(195, 58, 48, 255),
        apron_color=(52, 92, 148, 255),
        pants_color=(52, 92, 148, 255),
        shoe_color=(85, 50, 28, 255),
    )
    # 7. Friendly Townsperson / Customer
    draw_full_person(
        "person_customer.png",
        skin_color=(245, 205, 175, 255),
        hair_color=(65, 48, 35, 255),
        hair_style="short",
        hat_type=None,
        hat_color=None,
        shirt_color=(95, 165, 225, 255),
        apron_color=None,
        pants_color=(70, 82, 105, 255),
        shoe_color=(65, 45, 35, 255),
    )

# -------------------------------------------------------------------------
# 7. DECORATIONS: FOUNTAIN & STREET LAMP
# -------------------------------------------------------------------------
def create_town_fountain():
    img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([20, 210, 236, 245], fill=(0, 0, 0, 70))
    draw.ellipse([30, 160, 226, 225], fill=(165, 160, 155, 255))
    draw.ellipse([38, 165, 218, 218], fill=(55, 140, 205, 255))
    draw.ellipse([45, 170, 211, 212], fill=(100, 190, 245, 200))
    draw.rectangle([115, 110, 141, 175], fill=(185, 180, 175, 255))
    draw.ellipse([70, 95, 186, 135], fill=(165, 160, 155, 255))
    draw.ellipse([75, 98, 181, 130], fill=(70, 160, 225, 255))
    draw.polygon([(120, 98), (136, 98), (128, 65)], fill=(195, 190, 185, 255))
    for (x1, y1, x2, y2) in [(128, 65, 105, 98), (128, 65, 151, 98), (128, 65, 128, 98)]:
        draw.line([(x1, y1), (x2, y2)], fill=(225, 245, 255, 220), width=3)

    out_path = os.path.join(SPRITES_DIR, "town_fountain.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

def create_street_lamp():
    img = Image.new("RGBA", (128, 256), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([40, 230, 88, 250], fill=(45, 45, 50, 255))
    draw.polygon([(48, 235), (80, 235), (68, 190), (60, 190)], fill=(55, 55, 60, 255))
    draw.rectangle([61, 55, 67, 190], fill=(60, 60, 65, 255))
    draw.arc([35, 75, 65, 105], 180, 360, fill=(45, 45, 50, 255), width=3)
    draw.arc([63, 75, 93, 105], 180, 360, fill=(45, 45, 50, 255), width=3)
    draw.polygon([(36, 95), (50, 95), (46, 108), (40, 108)], fill=(140, 75, 40, 255))
    draw.ellipse([34, 88, 52, 98], fill=(230, 60, 110, 255))
    draw.polygon([(78, 95), (92, 95), (88, 108), (82, 108)], fill=(140, 75, 40, 255))
    draw.ellipse([76, 88, 94, 98], fill=(180, 70, 220, 255))
    draw.polygon([(48, 25), (80, 25), (74, 55), (54, 55)], fill=(255, 220, 80, 255))
    draw.polygon([(45, 20), (83, 20), (76, 26), (52, 26)], fill=(45, 45, 50, 255))
    draw.polygon([(47, 54), (81, 54), (73, 58), (55, 58)], fill=(45, 45, 50, 255))
    draw.line([(64, 25), (64, 55)], fill=(45, 45, 50, 255), width=2)

    out_path = os.path.join(SPRITES_DIR, "street_lamp.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path}")

if __name__ == "__main__":
    create_produce_coffee()
    create_produce_bread()
    create_produce_coffee_cup()
    create_town_path()
    create_town_ground()
    create_bakery_sprite()
    create_grandma_porch_sprite()
    create_grocer_sprite()
    create_diner_sprite()
    create_coffee_shop_sprite()
    create_farm_supply_sprite()
    create_npc_buildings()
    create_all_people()
    create_town_fountain()
    create_street_lamp()
    print("All town assets and full-body people successfully generated!")
