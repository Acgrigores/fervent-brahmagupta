import os
import colorsys
from PIL import Image

SRC_HOUSE = os.path.join("public", "assets", "sprites", "npc_bldg_1.png")
SRC_FLORIST = os.path.join("public", "assets", "sprites", "florist.png")
OUT_DIR = os.path.join("public", "assets", "sprites")

# Target accent hues (0-360 degrees) for roofs, doors, awnings, and flower boxes.
# Base template (npc_bldg_1.png) has purple/pink accents around H=265..335 deg.
VARIANTS = {
    # 5 Residential houses (south side of town)
    "npc_bldg_1": {"src": SRC_HOUSE, "hue": 8, "sat_scale": 1.15, "val_scale": 0.95},    # Terracotta Red
    "npc_bldg_2": {"src": SRC_HOUSE, "hue": 212, "sat_scale": 1.15, "val_scale": 0.95},  # Cobalt Blue
    "npc_bldg_3": {"src": SRC_HOUSE, "hue": 145, "sat_scale": 1.05, "val_scale": 0.90},  # Forest Sage Green
    "npc_bldg_4": {"src": SRC_HOUSE, "hue": 34, "sat_scale": 1.25, "val_scale": 1.05},   # Warm Ochre / Gold
    "npc_bldg_5": {"src": SRC_HOUSE, "hue": 182, "sat_scale": 1.10, "val_scale": 0.92},  # Teal

    # Commercial shops (north side of town)
    "shop_bakery": {"src": SRC_HOUSE, "hue": 20, "sat_scale": 1.20, "val_scale": 1.00},       # Cinnamon Orange
    "shop_coffee_shop": {"src": SRC_HOUSE, "hue": 340, "sat_scale": 1.05, "val_scale": 0.85}, # Burgundy
    "shop_grocer": {"src": SRC_HOUSE, "hue": 132, "sat_scale": 1.15, "val_scale": 0.95},      # Market Green
    "shop_diner": {"src": SRC_HOUSE, "hue": 356, "sat_scale": 1.30, "val_scale": 1.00},       # Diner Cherry Red
    "shop_florist": {"src": SRC_FLORIST, "hue": None, "sat_scale": 1.0, "val_scale": 1.0},    # Keep original florist.png purple
    "shop_farm_supply": {"src": SRC_HOUSE, "hue": 225, "sat_scale": 1.10, "val_scale": 0.90}, # Supply Navy Blue
}


def transform_house(src_path, target_hue_deg, sat_scale=1.0, val_scale=1.0, lights_off=False):
    img = Image.open(src_path).convert("RGBA")
    w, h = img.size
    src_px = img.load()
    out = Image.new("RGBA", (w, h))
    out_px = out.load()

    for y in range(h):
        for x in range(w):
            r, g, b, a = src_px[x, y]
            if a == 0:
                out_px[x, y] = (0, 0, 0, 0)
                continue

            hh, ss, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            h_deg = hh * 360.0

            # 1. Lights off: turn bright yellow/amber window & doorway glow pixels to dark black/charcoal
            # Window light pixels in the artwork have H in [32, 56], S >= 0.40, V >= 0.68
            # (Wood trim has V <= 0.60, so this cleanly preserves window frames!)
            if lights_off and (32.0 <= h_deg <= 56.0) and ss >= 0.40 and vv >= 0.68:
                # Keep subtle shading so panes aren't completely flat, but clearly dark/off
                dark_v = int(12 + (vv - 0.68) * 28)
                out_px[x, y] = (dark_v, dark_v, dark_v + 4, a)
                continue

            # 2. Recolor purple/magenta/pink accent pixels (roof, door, awning, flower boxes)
            if target_hue_deg is not None and (265.0 <= h_deg <= 335.0) and ss >= 0.18:
                new_h = (target_hue_deg % 360.0) / 360.0
                new_s = min(1.0, ss * sat_scale)
                new_v = min(1.0, vv * val_scale)
                nr, ng, nb = colorsys.hsv_to_rgb(new_h, new_s, new_v)
                out_px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
                continue

            out_px[x, y] = (r, g, b, a)

    return out


def main():
    # Load original npc_bldg_1 before overwriting it so all variants derive from the purple original
    # Save a backup of the original purple template if not already saved? No, we read SRC_HOUSE once into memory
    # by writing to temp or reading bytes first; actually let's copy SRC_HOUSE to a temp file or keep in memory.
    orig_bytes = open(SRC_HOUSE, "rb").read()
    tmp_src = os.path.join(OUT_DIR, "_tmp_base_house.png")
    with open(tmp_src, "wb") as f:
        f.write(orig_bytes)

    try:
        for name, cfg in VARIANTS.items():
            src = tmp_src if cfg["src"] == SRC_HOUSE else cfg["src"]
            lit_img = transform_house(
                src,
                cfg["hue"],
                cfg["sat_scale"],
                cfg["val_scale"],
                lights_off=False,
            )
            lit_path = os.path.join(OUT_DIR, f"{name}.png")
            lit_img.save(lit_path, "PNG", optimize=True)

            dark_img = transform_house(
                src,
                cfg["hue"],
                cfg["sat_scale"],
                cfg["val_scale"],
                lights_off=True,
            )
            dark_path = os.path.join(OUT_DIR, f"{name}_dark.png")
            dark_img.save(dark_path, "PNG", optimize=True)
            print(f"Generated {name}.png and {name}_dark.png")
    finally:
        if os.path.exists(tmp_src):
            os.remove(tmp_src)


if __name__ == "__main__":
    main()
