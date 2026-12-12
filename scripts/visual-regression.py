"""Compare shared dashboard emblem and button states pixel-for-pixel.

Run with: python3 scripts/visual-regression.py
Optional: SMOKE_BASE_URL=http://localhost:8080
"""

import asyncio
import os
import sys
from io import BytesIO

from PIL import Image
from playwright.async_api import async_playwright


BASE_URL = os.environ.get("SMOKE_BASE_URL", "http://localhost:8080").rstrip("/")
ROLES = [
    "author",
    "vendor",
    "reseller",
    "affiliate",
    "influencer",
    "franchise",
    "seo",
    "admin",
    "developer",
    "dev-manager",
    "promise-tracker",
]
VIEWPORT = {"width": 1280, "height": 900}
STATES = {
    "emblem_rest": ("aside .logo-3d", "rest"),
    "emblem_hover": ("aside .logo-3d", "hover"),
    "dashboard_button_rest": ('aside nav button[aria-current="page"]', "rest"),
    "dashboard_button_hover": ('aside nav button[aria-current="page"]', "hover"),
    "dashboard_button_pressed": ('aside nav button[aria-current="page"]', "pressed"),
}


async def capture_state(page, selector, interaction):
    element = page.locator(selector).first
    await element.wait_for(state="visible")
    if interaction in ("hover", "pressed"):
        await element.hover()
        await page.wait_for_timeout(900)
    if interaction == "pressed":
        await page.mouse.down()
        await page.wait_for_timeout(180)

    box = await element.bounding_box()
    if box is None:
        raise RuntimeError(f"Could not measure visible element: {selector}")
    # Include the emblem's outer trademark ring and drop shadow in the crop.
    inset = 4 if selector.endswith(".logo-3d") else 0
    image_bytes = await page.screenshot(
        clip={
            "x": max(0, box["x"] - inset),
            "y": max(0, box["y"] - inset),
            "width": box["width"] + inset * 2,
            "height": box["height"] + inset * 2,
        },
        animations="disabled",
    )
    if interaction == "pressed":
        await page.mouse.up()
    return Image.open(BytesIO(image_bytes)).convert("RGB")


def compare_images(reference, candidate):
    if reference.size != candidate.size:
        return reference.size, candidate.size, -1
    reference_bytes = reference.tobytes()
    candidate_bytes = candidate.tobytes()
    mismatches = sum(
        reference_bytes[offset : offset + 3] != candidate_bytes[offset : offset + 3]
        for offset in range(0, len(reference_bytes), 3)
    )
    return reference.size, candidate.size, mismatches


async def main():
    errors = []
    references = {}
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport=VIEWPORT,
            device_scale_factor=1,
        )
        try:
            for role in ROLES:
                page = await context.new_page()
                try:
                    response = await page.goto(
                        f"{BASE_URL}/dashboard/{role}?kpiTone=all&kpiSort=default",
                        wait_until="domcontentloaded",
                        timeout=30000,
                    )
                    if response is None or response.status != 200:
                        status = response.status if response else "no response"
                        raise RuntimeError(f"route returned {status}")
                    await page.add_style_tag(
                        content=".logo-3d::before { animation: none !important; }"
                    )
                    await page.locator('aside nav button[aria-current="page"]').wait_for(
                        state="visible", timeout=15000
                    )
                    await page.locator("aside .logo-3d img").evaluate(
                        "img => img.decode()"
                    )
                    await page.evaluate("document.fonts.ready")

                    for name, (selector, interaction) in STATES.items():
                        image = await capture_state(page, selector, interaction)
                        if role == ROLES[0]:
                            references[name] = image
                            continue
                        ref_size, image_size, mismatch_count = compare_images(
                            references[name], image
                        )
                        if mismatch_count != 0:
                            errors.append(
                                f"{role} {name}: {mismatch_count} differing pixels "
                                f"(reference {ref_size}, current {image_size})"
                            )
                except Exception as error:
                    errors.append(f"{role}: {error}")
                finally:
                    await page.close()
        finally:
            await context.close()
            await browser.close()

    if errors:
        print("FAIL — dashboard visual regression differences detected")
        for error in errors:
            print(f"  - {error}")
        print(f"Checked {len(ROLES)} roles and {len(STATES)} shared visual states.")
        sys.exit(1)

    print("PASS — shared dashboard visuals match pixel-for-pixel")
    print(f"Checked {len(ROLES)} roles: {', '.join(ROLES)}")
    print("Compared emblem rest/hover and dashboard button rest/hover/pressed states.")
    print("Pixel differences: 0")


if __name__ == "__main__":
    asyncio.run(main())