"""Render the robot sprite into app icons (PNG) — same pixel data as src/gfx/robot.js."""
from PIL import Image
import sys, os

BODY = [
    '.......kk.......', '......krrk......', '.......kk.......', '........k.......',
    '...kkkkkkkkkk...', '..kYYYYYYYYYYk..', '..kYkkkkkkkkyk..', '..kYkvvvvvvkyk..',
    '..kykvvvvvvkyk..', '..kykvvvvvvkok..', '..kykkkkkkkkok..', '..kyyyyyyyyyok..',
    '...kooooooook...', '..kttttttttttk..', '..ktTttTttTttk..', '...kkkkkkkkkk...']
C = {'k': '#1c1a2c', 'Y': '#ffe08a', 'y': '#f7b538', 'o': '#c06a2a', 'v': '#1b2440', 't': '#3b3f54', 'T': '#8a90b4', 'r': '#ff4f6d'}
EYES = [(6, 8), (7, 7), (8, 8), (9, 8), (10, 7)]


def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def make(size, out):
    grid = 20
    img = Image.new('RGBA', (grid, grid), hexc('#2a2450'))
    # ground strip
    for x in range(grid):
        for y in range(16, grid):
            img.putpixel((x, y), hexc('#7a4f31') if y > 16 else hexc('#4fb83f'))
    for y, row in enumerate(BODY):
        for x, ch in enumerate(row):
            if ch in C:
                img.putpixel((x + 2, y), hexc(C[ch]))
    for (x, y) in EYES:
        img.putpixel((x + 2, y), hexc('#7dffb0'))
    # gem sparkle
    for (x, y, c) in [(17, 3, '#3fe08a'), (18, 3, '#b8ffd8'), (17, 4, '#14a85a'), (18, 4, '#3fe08a')]:
        img.putpixel((x, y), hexc(c))
    img = img.resize((size, size), Image.NEAREST)
    img.save(out)


if __name__ == '__main__':
    d = sys.argv[1]
    make(192, os.path.join(d, 'icon-192.png'))
    make(512, os.path.join(d, 'icon-512.png'))
    print('icons ok')
